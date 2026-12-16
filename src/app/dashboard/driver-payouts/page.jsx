"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Banknote, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { useLanguage } from "@/hooks/use-language";
import { Tabs } from "@/Components/ui/common/Tabs";

const ENDPOINT = "/admin/driver-payouts";
const PAGE_SIZE = 15;
const METHODS = { ORANGE_MONEY: "Orange Money", MTN_MOMO: "MTN MoMo" };
const STATUS_LABELS = { pending: "Pending", processing: "Processing", paid: "Paid", failed: "Failed" };
const REQUEST_STATUSES = {
  pending: { label: "Pending", colors: "bg-[#FEF3C7] text-[#92400E]" },
  processing: { label: "Approved", colors: "bg-[#DBEAFE] text-[#1E40AF]" },
  cancelled: { label: "Rejected", colors: "bg-[#FEE2E2] text-[#991B1B]" },
  failed: { label: "Failed", colors: "bg-[#FEE2E2] text-[#991B1B]" },
  paid: { label: "Paid", colors: "bg-[#D1FAE5] text-[#065F46]" },
};
const EDITABLE_REQUEST_STATUSES = ["pending", "processing", "paid", "cancelled"];
const button = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
const primary = "rounded-lg bg-[#087a43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#076a3b] disabled:opacity-50";
const input = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900";
const cell = "px-4 py-3";

function formatMoney(amount, lang) {
  return `${Number(amount).toLocaleString(lang, { maximumFractionDigits: 2 })} FCFA`;
}

function localizeError(message, fallback, lang, t) {
  const minimum = message?.match(/^Select a driver, verify the recipient and enter a whole amount of at least (\d+) FCFA\.$/)?.[1];
  if (minimum) {
    return t("Select a driver, verify the recipient and enter a whole amount of at least {minimum}.", {
      minimum: formatMoney(minimum, lang),
    });
  }
  const translated = t(message);
  return !translated || (lang === "fr" && translated === message) ? t(fallback) : translated;
}

function useAdminList(path, params, revision) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const query = JSON.stringify(params);
  useEffect(() => {
    let current = true;
    async function load() {
      setState((previous) => ({ ...previous, loading: true, error: "" }));
      try {
        const result = await apiCall({ method: "GET", url: path, params: JSON.parse(query) });
        if (current) setState({ data: result.data, loading: false, error: "" });
      } catch (error) {
        if (current) setState({ data: null, loading: false, error: error.message });
      }
    }
    load();
    return () => { current = false; };
  }, [path, query, revision]);
  return state;
}

function Pagination({ page, total, onChange, loading }) {
  const { lang, t } = useLanguage();
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (lastPage <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
      <button className={button} disabled={loading || page === 1} onClick={() => onChange(page - 1)}>{t("Previous")}</button>
      <span>{t("Page {page} of {total}", { page: page.toLocaleString(lang), total: lastPage.toLocaleString(lang) })}</span>
      <button className={button} disabled={loading || page >= lastPage} onClick={() => onChange(page + 1)}>{t("Next")}</button>
    </div>
  );
}

function ListMessage({ state, empty, columnCount }) {
  const { lang, t } = useLanguage();
  const message = state.error
    ? localizeError(state.error, "Unable to load driver payout data.", lang, t)
    : t(state.loading ? "Loading…" : empty);
  return (
    <tr><td className="px-4 py-9 text-center text-gray-600" colSpan={columnCount}>
      <span role={state.error ? "alert" : "status"}>{message}</span>
    </td></tr>
  );
}

function PayoutRequestStatus({ status }) {
  const { t } = useLanguage();
  const badge = REQUEST_STATUSES[status];
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badge?.colors ?? "bg-gray-100 text-gray-700"}`}>
      {t(badge?.label ?? status)}
    </span>
  );
}

function PayoutRequestDetails({ request, onClose, onUpdate }) {
  const { lang, t } = useLanguage();
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const nextStatus = selectedStatus || request.status;
  const details = [
    ["Driver name", request.providerId?.username || request.requestedBy?.username || t("Unknown driver")],
    ["Registered phone", request.requestedBy?.phone || t("Unavailable")],
    ["Requested from", t(request.providerType === "RIDEDRIVER" ? "Ride driver" : "Delivery rider")],
    ["Amount", formatMoney(request.amount, lang)],
    ["Requested", new Date(request.createdAt).toLocaleString(lang)],
    ["Status", <PayoutRequestStatus status={request.status} />],
  ];

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function update() {
    if (busy || nextStatus === request.status) return;
    const data = { status: nextStatus, expectedVersion: request.requestStatusVersion ?? 0 };
    if (nextStatus === "paid") {
      if (!window.confirm(t("Confirm that the driver has already been paid."))) return;
      data.paymentConfirmed = true;
    }
    if (request.status === "paid") {
      if (!window.confirm(t("Confirm that the payout was never sent or the payment was returned."))) return;
      data.paymentReversalConfirmed = true;
    }
    setBusy(true);
    setErrorMessage("");
    try {
      await apiCall({ method: "PATCH", url: `${ENDPOINT}/requests/${request._id}`, data });
      toast.success(t("Payout request updated."));
      onClose();
      onUpdate();
    } catch (error) {
      setErrorMessage(localizeError(error.message, "Unable to update the payout request.", lang, t));
      if (error.status === 409) onUpdate();
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="payout-request-detail-title" onCancel={(event) => {
      event.preventDefault();
      if (!busy) onClose();
    }} className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-gray-900/50">
      <h2 id="payout-request-detail-title" className="text-lg font-semibold text-gray-900">{t("Payout request details")}</h2>
      <dl className="mt-4 grid gap-x-6 gap-y-3 rounded-xl bg-gray-50 p-4 text-sm sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-gray-600">{t(label)}</dt>
            <dd className="mt-1 break-words font-medium text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 space-y-2">
        <label htmlFor="payout-request-new-status" className="block text-sm font-medium text-gray-900">{t("Change status")}</label>
        <select id="payout-request-new-status" className={input} value={nextStatus} disabled={busy}
          onChange={(event) => setSelectedStatus(event.target.value)}>
          {EDITABLE_REQUEST_STATUSES.map((status) => (
            <option key={status} value={status}>{t(REQUEST_STATUSES[status].label)}</option>
          ))}
        </select>
      </div>
      {errorMessage && <p role="alert" className="mt-4 text-sm text-red-700">{errorMessage}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2" aria-busy={busy}>
        <button type="button" className={button} disabled={busy} onClick={onClose}>{t("Close")}</button>
        <button type="button" className={primary} disabled={busy || nextStatus === request.status} onClick={update}>{t("Save status")}</button>
      </div>
    </dialog>
  );
}

function PayoutRequests({ role, revision, onUpdate }) {
  const { lang, t } = useLanguage();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const state = useAdminList(`${ENDPOINT}/requests`, { page, limit: PAGE_SIZE, role }, revision);
  const requestDetails = selected && (state.data?.requests.find((request) => request._id === selected._id) ?? selected);

  return (
    <>
      <h2 id="payout-requests" className="px-4 pt-4 font-semibold text-gray-900">{t("Payout requests")}</h2>
      <p className="px-4 pb-4 pt-1 text-sm text-gray-600">{t("Set requests to Paid after sending the payment.")}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-gray-50 text-gray-600"><tr>
            {["Driver name", "Registered phone", "Requested from", "Amount", "Requested", "Status", "Action"].map((label) =>
              <th key={label} scope="col" className={cell}>{t(label)}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-100">
            {state.loading || !state.data?.requests.length
              ? <ListMessage state={state} empty="No payout requests." columnCount={7} />
              : state.data.requests.map((request) => (
                <tr key={request._id}>
                  <th scope="row" className={`${cell} font-medium`}>{request.providerId?.username || request.requestedBy?.username || t("Unknown driver")}</th>
                  <td className={cell}>{request.requestedBy?.phone || t("Unavailable")}</td>
                  <td className={cell}>{t(request.providerType === "RIDEDRIVER" ? "Ride driver" : "Delivery rider")}</td>
                  <td className={cell}>{formatMoney(request.amount, lang)}</td>
                  <td className={cell}>{new Date(request.createdAt).toLocaleString(lang)}</td>
                  <td className={cell}><PayoutRequestStatus status={request.status} /></td>
                  <td className={cell}>
                    <button type="button" className={primary} aria-haspopup="dialog" onClick={() => setSelected(request)}>
                      {t("View details")}
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} total={state.data?.total || 0} onChange={setPage} loading={state.loading} />
      {requestDetails && <PayoutRequestDetails request={requestDetails} onClose={() => setSelected(null)} onUpdate={onUpdate} />}
    </>
  );
}

function PayoutDialog({ driver, minAmount, onClose, onComplete, onAttempt }) {
  const { lang, t } = useLanguage();
  const dialog = useRef(null);
  const requestId = useRef("");
  const [phone, setPhone] = useState(driver.phone);
  const [amount, setAmount] = useState(String(driver.available));
  const [recipient, setRecipient] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function verifyPhone() {
    setBusy("verify");
    setError(null);
    try {
      const result = await apiCall({ method: "GET", url: `${ENDPOINT}/recipient`, params: { phone } });
      setRecipient(result.data);
    } catch (failure) {
      setError({ message: failure.message, fallback: "Unable to verify the mobile-money number." });
    } finally {
      setBusy("");
    }
  }

  const value = Number(amount);
  const validAmount = Number.isSafeInteger(value) && value >= minAmount && value <= driver.available;

  async function send(event) {
    event.preventDefault();
    if (!validAmount || !recipient || busy) return;
    requestId.current ||= globalThis.crypto.randomUUID();
    setBusy("send");
    setSubmitted(true);
    setError(null);
    try {
      const result = await apiCall({
        method: "POST", url: ENDPOINT,
        data: { driverId: driver.id, amount: value, phone: recipient.phone, userId: recipient.userId, requestId: requestId.current },
      });
      onComplete(result.data);
    } catch (failure) {
      if ([400, 404, 409, 503].includes(failure.status)) {
        setSubmitted(false);
        setError({ message: failure.message, fallback: "Unable to submit the payout." });
      } else {
        setError({ fallback: "The submission could not be confirmed. Retry this request or check Payout history before sending again." });
      }
      onAttempt();
    } finally {
      setBusy("");
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="send-payout" onCancel={(event) => {
      event.preventDefault();
      if (!busy) onClose();
    }} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 shadow-xl backdrop:bg-gray-900/50">
      <form className="space-y-4" onSubmit={send}>
        <div>
          <h2 id="send-payout" className="text-lg font-semibold text-gray-900">{t("Pay {driver}", { driver: driver.name })}</h2>
          <p className="mt-1 text-sm text-gray-600">{t("{amount} available", { amount: formatMoney(driver.available, lang) })}</p>
        </div>
        <fieldset disabled={Boolean(busy) || submitted} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="payout-phone">{t("Registered mobile-money number")}</label>
            <div className="flex gap-2">
              <input id="payout-phone" className={input} type="tel" value={phone} maxLength={30} onChange={(event) => {
                setPhone(event.target.value);
                setRecipient(null);
                setError(null);
              }} />
              <button type="button" className={button} disabled={!phone.trim()} onClick={verifyPhone}>
                {t(busy === "verify" ? "Checking…" : "Verify")}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="payout-amount">{t("Amount (FCFA)")}</label>
            <input id="payout-amount" className={input} type="number" min={minAmount} max={driver.available} step={1} required
              value={amount} onChange={(event) => setAmount(event.target.value)} />
            <p className="text-xs text-gray-600">{t("Minimum {amount}", { amount: formatMoney(minAmount, lang) })}</p>
          </div>
        </fieldset>
        {recipient && validAmount && (
          <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900" role="status">
            {t("Send {amount} to {recipient} at {phone} via {method}.", {
              amount: formatMoney(value, lang),
              method: t(METHODS[recipient.paymentMethod] ?? recipient.paymentMethod),
            }).split(/(\{recipient\}|\{phone\})/g).map((part, index) => (
              <Fragment key={index}>
                {part === "{recipient}" ? <strong>{recipient.name}</strong>
                  : part === "{phone}" ? <strong>+237 {recipient.phone}</strong> : part}
              </Fragment>
            ))}
          </p>
        )}
        {error && <p className="text-sm text-red-700" role="alert">{localizeError(error.message, error.fallback, lang, t)}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={button} onClick={onClose} disabled={Boolean(busy)}>{t("Close")}</button>
          <button type="submit" className={primary} disabled={Boolean(busy) || !recipient || !validAmount}>
            {t(busy === "send" ? "Sending…" : submitted ? "Retry same payout" : "Send payout")}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function DriverPayoutsPage() {
  const { t } = useLanguage();
  const moduleType = useSelector((state) => state.module.selectedModule?.type);
  const role = moduleType === "food" ? "DELIVERYRIDER" : moduleType === "ride" ? "RIDEDRIVER" : null;

  if (!role) {
    return (
      <main translate="no" className="mx-auto max-w-7xl p-4 md:p-6">
        <Link href="/modules" className={button}>{t("Select a Module")}</Link>
      </main>
    );
  }

  return <ModuleDriverPayouts key={role} role={role} />;
}

function ModuleDriverPayouts({ role }) {
  const { lang, t } = useLanguage();
  const isRide = role === "RIDEDRIVER";
  const driverLabel = t(isRide ? "Ride drivers" : "Delivery riders");
  const [activeTab, setActiveTab] = useState("drivers");
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [driverPage, setDriverPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState(null);
  const [checking, setChecking] = useState("");
  const drivers = useAdminList(`${ENDPOINT}/drivers`, { page: driverPage, limit: PAGE_SIZE, search: submittedSearch, role }, revision);
  const history = useAdminList(ENDPOINT, { page: historyPage, limit: PAGE_SIZE, role }, revision);

  function reload() {
    setRevision((current) => current + 1);
  }

  function notify(payout) {
    if (payout.status === "paid") toast.success(t("Mobile-money payout confirmed."));
    else if (payout.status === "failed") toast.error(t("Payout failed. The amount was returned to the driver."));
    else toast.info(t("Payout is awaiting confirmation. Check its status in Payout history."));
  }

  async function refresh(id) {
    setChecking(id);
    try {
      const result = await apiCall({ method: "POST", url: `${ENDPOINT}/${id}/refresh` });
      notify(result.data);
      reload();
    } catch (error) {
      toast.error(localizeError(error.message, "Unable to check the payout status.", lang, t));
    } finally {
      setChecking("");
    }
  }

  return (
    <main translate="no" className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900"><Banknote aria-hidden="true" className="text-[#087a43]" /> {t("Driver Payouts")}</h1>
          <p className="mt-1 text-sm text-gray-600">
            {t(isRide
              ? "Send ride earnings to registered Orange Money and MTN MoMo numbers."
              : "Send delivery earnings to registered Orange Money and MTN MoMo numbers.")}
          </p>
        </div>
        <button className={`${button} flex items-center gap-2`} onClick={reload}><RefreshCw size={15} aria-hidden="true" /> {t("Refresh")}</button>
      </header>
      <div role="group" aria-label={t("Driver Payouts")}>
        <Tabs
          tabs={[
            { key: "drivers", label: driverLabel, controls: "driver-payouts-drivers" },
            { key: "history", label: t("Payout history"), controls: "driver-payouts-history" },
            { key: "requests", label: t("Payout requests"), controls: "driver-payouts-requests" },
          ]}
          activeTab={activeTab}
          onChange={setActiveTab}
        />
      </div>
      {activeTab === "drivers" && drivers.data?.configured === false && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
          {t("Payouts require Moala withdrawal and status credentials on the server.")}
        </p>
      )}
      <section id="driver-payouts-drivers" hidden={activeTab !== "drivers"}
        className="overflow-hidden rounded-xl border border-gray-200 bg-white" aria-labelledby="driver-list">
        <div className="space-y-3 border-b border-gray-100 p-4">
          <h2 id="driver-list" className="font-semibold text-gray-900">{driverLabel}</h2>
          <form className="flex flex-wrap gap-2" onSubmit={(event) => {
            event.preventDefault();
            setDriverPage(1);
            setSubmittedSearch(search.trim());
          }}>
            <input aria-label={t("Search drivers")} placeholder={t("Driver name or phone")} className={`${input} max-w-xs`}
              value={search} onChange={(event) => setSearch(event.target.value)} maxLength={80} />
            <button type="submit" className={button}>{t("Search")}</button>
          </form>
          <p className="text-xs text-gray-600">{t("Available amounts reflect earnings credited by Navio after wallet deductions and payouts.")}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600"><tr>
              {["Driver name", "Registered phone", "Total earned", "Available for payout", "Action"].map((label) => <th key={label} scope="col" className={cell}>{t(label)}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {drivers.loading || !drivers.data?.drivers.length ? <ListMessage state={drivers} empty="No matching drivers." columnCount={5} /> :
                drivers.data.drivers.map((driver) => (
                  <tr key={driver.id}>
                    <th scope="row" className={`${cell} font-medium text-gray-900`}>
                      {driver.name}<span className="block text-xs font-normal text-gray-600">{t(driver.role === "RIDEDRIVER" ? "Ride driver" : "Delivery rider")}</span>
                    </th>
                    <td className={cell}>{driver.phone || t("Unavailable")}</td>
                    <td className={cell}>{formatMoney(driver.earned, lang)}</td>
                    <td className={`${cell} font-medium`}>{formatMoney(driver.available, lang)}</td>
                    <td className={cell}>
                      {driver.processing ? <span className="text-amber-800">{t("Payout processing")}</span> :
                        <button className={button} disabled={!drivers.data.configured || driver.available < drivers.data.minAmount}
                          onClick={() => setSelected({ driver, minAmount: drivers.data.minAmount })}>{t("Pay out")}</button>}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <Pagination page={driverPage} total={drivers.data?.total || 0} onChange={setDriverPage} loading={drivers.loading} />
      </section>
      <section id="driver-payouts-history" hidden={activeTab !== "history"}
        className="overflow-hidden rounded-xl border border-gray-200 bg-white" aria-labelledby="payout-history">
        <h2 id="payout-history" className="p-4 font-semibold text-gray-900">{t("Payout history")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600"><tr>
              {["Driver / Reference", "Recipient", "Amount", "Requested", "Status", "Action"].map((label) => <th key={label} scope="col" className={cell}>{t(label)}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {history.loading || !history.data?.payouts.length ? <ListMessage state={history} empty="No payouts have been initiated." columnCount={6} /> :
                history.data.payouts.map((payout) => (
                  <tr key={payout._id}>
                    <th scope="row" className={`${cell} font-medium`}>
                      {payout.providerId?.username || t("Unknown driver")}
                      <span className="block break-all text-xs font-normal text-gray-600">{payout.gatewayReference}</span>
                    </th>
                    <td className={cell}>+237 {payout.payoutRecipientDetails.phone}<span className="block text-xs text-gray-600">{t(METHODS[payout.paymentMethod] ?? payout.paymentMethod)}</span></td>
                    <td className={cell}>{formatMoney(payout.amount, lang)}</td>
                    <td className={cell}>{new Date(payout.createdAt).toLocaleString(lang)}</td>
                    <td className={`${cell} capitalize`}>{t(STATUS_LABELS[payout.status] ?? payout.status)}</td>
                    <td className={cell}>
                      {["pending", "processing"].includes(payout.status) && (
                        <button className={button} disabled={Boolean(checking)} onClick={() => refresh(payout._id)}>
                          {t(checking === payout._id ? "Checking…" : payout.status === "pending" ? "Resume payout" : "Check status")}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <Pagination page={historyPage} total={history.data?.total || 0} onChange={setHistoryPage} loading={history.loading} />
      </section>
      <section id="driver-payouts-requests" hidden={activeTab !== "requests"}
        className="overflow-hidden rounded-xl border border-gray-200 bg-white" aria-labelledby="payout-requests">
        {activeTab === "requests" && <PayoutRequests role={role} revision={revision} onUpdate={reload} />}
      </section>
      {selected && (
        <PayoutDialog driver={selected.driver} minAmount={selected.minAmount} onClose={() => setSelected(null)}
          onAttempt={reload} onComplete={(payout) => {
            notify(payout);
            setSelected(null);
            setHistoryPage(1);
            reload();
          }} />
      )}
    </main>
  );
}
