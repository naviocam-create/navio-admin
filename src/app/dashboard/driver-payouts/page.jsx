"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, CircleCheck, Clock3, Download, RefreshCw, TriangleAlert, Wallet } from "lucide-react";
import Link from "next/link";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { useLanguage } from "@/hooks/use-language";

const ENDPOINT = "/admin/driver-payouts";
const PAGE_SIZE = 15;
const METHODS = { ORANGE_MONEY: "Orange Money", MTN_MOMO: "MTN Mobile Money" };
const REQUEST_STATUSES = {
  pending: { label: "Pending", colors: "bg-[#FEF3C7] text-[#92400E]" },
  processing: { label: "Approved", colors: "bg-[#DBEAFE] text-[#1E40AF]" },
  cancelled: { label: "Failed", colors: "bg-[#FEE2E2] text-[#991B1B]" },
  failed: { label: "Failed", colors: "bg-[#FEE2E2] text-[#991B1B]" },
  paid: { label: "Paid", colors: "bg-[#D1FAE5] text-[#065F46]" },
};
const button = "rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50";
const primary = "rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50";
const input = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 disabled:opacity-50";
const cell = "px-3 py-3.5";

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
        if (result?.status === false) throw new Error(result.message);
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

const FILTERS = [
  { value: "all", label: "All" }, { value: "pending", label: "Pending" },
  { value: "successful", label: "Successful" }, { value: "failed", label: "Failed" },
];
const panel = "rounded-xl border border-slate-200/80 bg-white shadow-sm";
const phoneLabel = (phone) => phone ? "+237 " + phone.replace(/^(\d{3})(\d{3})(\d{3})$/, "$1 $2 $3") : "";

function download(content, mime, filename) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SummaryCards({ stats, lang, t }) {
  const items = [
    { label: "Total withdrawn (MTD)", note: "Paid this month", value: stats && formatMoney(stats.monthlyAmount, lang), Icon: Wallet, tone: "bg-emerald-50 text-emerald-700" },
    { label: "Pending payouts", note: "Awaiting approval or payment", value: stats?.pending, Icon: Clock3, tone: "bg-amber-50 text-amber-700" },
    { label: "Successful payouts", note: "Payment recorded", value: stats?.successful, Icon: CircleCheck, tone: "bg-emerald-50 text-emerald-700" },
    { label: "Failed payouts", note: "Unsuccessful withdrawals", value: stats?.failed, Icon: TriangleAlert, tone: "bg-rose-50 text-rose-700" },
  ];

  return (
    <dl className="grid grid-cols-1 gap-3 min-[440px]:grid-cols-2 min-[1080px]:grid-cols-4">
      {items.map(({ label, note, value, Icon, tone }) => (
        <div key={label} className={panel + " min-w-0 p-4"}>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-xs font-medium text-slate-600">{t(label)}</dt>
            <span className={tone + " shrink-0 rounded-lg p-2"}><Icon size={15} aria-hidden="true" /></span>
          </div>
          <dd className="mt-2">
            <span className="block break-words text-xl font-bold tabular-nums text-slate-950">
              {typeof value === "number" ? value.toLocaleString(lang) : value ?? "—"}
            </span>
            <span className="mt-0.5 block text-xs text-slate-600">{t(note)}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function PayoutReceipt({ payout, onClose }) {
  const { lang, t } = useLanguage();
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  const details = [
    ["Transaction ID", payout.gatewayReference || payout.settlementNumber],
    ["Recipient phone number", phoneLabel(payout.payoutRecipientDetails?.phone) || t("Unavailable")],
    ["Mobile money provider", payout.paymentMethod ? t(METHODS[payout.paymentMethod] ?? payout.paymentMethod) : t("Unavailable")],
    ["Amount", formatMoney(payout.amount, lang)],
    ["Paid on", payout.paidAt ? new Date(payout.paidAt).toLocaleString(lang) : t("Unavailable")],
  ];

  return (
    <dialog ref={dialog} aria-labelledby="payout-receipt-title" onCancel={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 shadow-xl backdrop:bg-gray-900/50">
      <h2 id="payout-receipt-title" className="text-lg font-semibold text-slate-950">{t("Payout receipt")}</h2>
      <dl className="my-4 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt className="text-slate-600">{t(label)}</dt>
            <dd className="break-words font-medium text-slate-950">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap justify-end gap-2">
        <button className={button} onClick={onClose}>{t("Close")}</button>
        <button className={primary} onClick={() => {
          const content = [t("Payout receipt"), ...details.map(([label, value]) => t(label) + ": " + value)].join("\n");
          download(content, "text/plain;charset=utf-8", "navio-payout-" + payout._id + ".txt");
        }}>{t("Download receipt")}</button>
      </div>
    </dialog>
  );
}

function PaymentPanel({ payout, float, onResult, onClose, onError }) {
  const { lang, t } = useLanguage();
  const heading = useRef(null);
  const inFlight = useRef(false);
  const savedPhone = payout?.payoutRecipientDetails?.phone;
  const [method, setMethod] = useState(payout?.paymentMethod ?? "");
  const [phone, setPhone] = useState(savedPhone ? phoneLabel(savedPhone) : payout?.requestedBy?.phone ?? "");
  const [previousPaymentCleared, setPreviousPaymentCleared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const gateway = Boolean(payout?.gateway);
  const isRequest = Boolean(payout?.requestedBy);
  const isPaid = payout?.status === "paid";
  const checking = gateway && payout?.status === "processing";
  const resuming = gateway && payout?.status === "pending";
  const failed = ["failed", "cancelled"].includes(payout?.status);
  const legacyApproved = !gateway && payout?.status === "processing";
  const phoneInput = savedPhone ? phoneLabel(savedPhone) : phone;
  const paymentMethod = savedPhone ? payout.paymentMethod : method;
  const amount = payout ? formatMoney(payout.amount, lang) : "";
  const rawBalance = float.data?.balance ?? float.data?.amount ?? float.data;
  const balance = (typeof rawBalance === "number" || (typeof rawBalance === "string" && rawBalance.trim())) && Number(rawBalance);
  const knownBalance = Number.isFinite(balance) && balance >= 0;
  const ready = payout && !isPaid && !busy && (checking || (
    METHODS[paymentMethod] && /^\+?[\d\s().-]+$/.test(phoneInput) &&
    (!legacyApproved || previousPaymentCleared) && (!knownBalance || payout.amount <= balance || resuming)
  ));

  useEffect(() => {
    if (!payout?._id) return;
    heading.current?.scrollIntoView({ block: "nearest" });
    heading.current?.focus({ preventScroll: true });
  }, [payout?._id]);

  async function submit(event) {
    event.preventDefault();
    if (!ready || inFlight.current) return;
    const path = checking || resuming ? "/" + payout._id + "/refresh"
      : isRequest ? "/requests/" + payout._id + "/pay" : "/" + payout._id + "/retry";
    const data = isRequest && !checking && !resuming ? {
      expectedVersion: payout.requestStatusVersion ?? 0,
      paymentMethod,
      phone: phoneInput,
      previousPaymentCleared,
    } : undefined;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await apiCall({ method: "POST", url: ENDPOINT + path, data });
      if (!result.status || !result.data) throw new Error(result.message);
      onResult(payout._id, result.data);
    } catch (failure) {
      setError(localizeError(failure.message, "Unable to confirm the withdrawal payment.", lang, t));
      onError();
    } finally {
      setBusy(false);
      inFlight.current = false;
    }
  }

  return (
    <section className={panel + " min-w-0 p-5"} aria-labelledby="withdrawal-payment-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="withdrawal-payment-title" ref={heading} tabIndex={-1} className="font-bold text-slate-950 focus:outline-none">
            {t(failed ? "Retry withdrawal" : "Withdrawal payment")}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {t(payout ? "Review the amount and recipient before sending the payment." : "Select Approve or Retry on a withdrawal to open its payment details.")}
          </p>
        </div>
        {payout && <button type="button" className={button} onClick={onClose} disabled={busy}>{t("Close")}</button>}
      </div>
      <div className="my-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">{t("Available float balance")}</p>
          <p className="mt-1 text-lg font-bold text-slate-950">
            {knownBalance ? formatMoney(balance, lang) : float.loading ? "…" : t("Unavailable")}
          </p>
        </div>
      </div>

      {payout && (
        <form className="space-y-4" onSubmit={submit}>
          <dl className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <dt className="text-xs text-slate-600">{t("Amount to withdraw")}</dt>
            <dd className="mt-1 text-xl font-bold text-slate-950">{amount}</dd>
            <dt className="sr-only">{t("Transaction ID")}</dt>
            <dd className="mt-2 break-all font-mono text-xs text-slate-600">{payout.gatewayReference || payout.settlementNumber || payout._id}</dd>
            <dt className="sr-only">{t("Driver name")}</dt>
            <dd className="mt-1 text-xs text-slate-600">{payout.providerId?.username || payout.requestedBy?.username || t("Unknown driver")}</dd>
          </dl>

          <fieldset disabled={Boolean(savedPhone) || checking || isPaid || busy} className="space-y-2">
            <legend className="mb-2 text-xs font-semibold text-slate-800">{t("Mobile money provider")}</legend>
            {Object.entries(METHODS).map(([key, label]) => (
              <label key={key} className={"flex items-center gap-2.5 rounded-xl border px-3 py-2.5 " +
                (paymentMethod === key ? "border-emerald-500 bg-emerald-50/70" : "border-slate-200")}>
                <input name="withdrawal-provider" type="radio" checked={paymentMethod === key} className="accent-emerald-700"
                  onChange={() => { setMethod(key); setError(""); }} />
                <span className="flex-1 text-xs font-semibold text-slate-900">{t(label)}</span>
                <span className={"rounded-full px-2 py-1 text-[10px] font-bold " + (key === "MTN_MOMO" ? "bg-amber-300 text-amber-950" : "bg-orange-100 text-orange-900")}>
                  {key === "MTN_MOMO" ? "MTN" : "OM"}
                </span>
              </label>
            ))}
          </fieldset>
          <div>
            <label className="text-xs font-semibold text-slate-800" htmlFor="withdrawal-recipient">{t("Recipient phone number")}</label>
            <input id="withdrawal-recipient" className={input + " mt-1.5 bg-slate-50"} type="tel" value={phoneInput}
              placeholder="+237" maxLength={30} readOnly={Boolean(savedPhone) || checking || isPaid || busy}
              onChange={(event) => { setPhone(event.target.value); setError(""); }} />
            {!savedPhone && !checking && !isPaid && <p className="mt-1.5 text-xs text-slate-600">
              {t("This request has no saved recipient. Confirm the number with the driver before sending.")}
            </p>}
          </div>
          {legacyApproved && <label className="flex items-start gap-2 text-xs text-slate-800">
            <input type="checkbox" className="mt-0.5 accent-emerald-700" checked={previousPaymentCleared} disabled={busy}
              onChange={(event) => setPreviousPaymentCleared(event.target.checked)} />
            {t("I confirm this request was never paid.")}
          </label>}
          {checking && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900" role="status">
            {t("Moala has not confirmed the payment yet. Check its status before trying again.")}
          </p>}
          {isPaid && <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900" role="status">
            {t("Mobile-money payout confirmed.")}
          </p>}
          {!checking && !resuming && !isPaid && knownBalance && payout.amount > balance && (
            <p className="text-xs text-rose-800">{t("The available float is below the withdrawal amount.")}</p>
          )}
          {error && <p className="text-xs text-rose-800" role="alert">{error}</p>}
          {!isPaid && <button type="submit" className={primary + " flex w-full items-center justify-center gap-2"} disabled={!ready}>
            {t(checking ? busy ? "Checking…" : "Check status" : busy ? "Sending…" : "Send {amount} via Moala", { amount })}
            {!checking && !busy && <ArrowRight size={15} aria-hidden="true" />}
          </button>}
        </form>
      )}
    </section>
  );
}

export default function DriverPayoutsPage() {
  const { t } = useLanguage();
  const moduleType = useSelector((state) => state.module.selectedModule?.type);
  const role = moduleType === "food" ? "DELIVERYRIDER" : moduleType === "ride" ? "RIDEDRIVER" : null;
  if (!role) return <div className="p-4"><Link href="/modules" className={button}>{t("Select a Module")}</Link></div>;
  return <ModuleDriverPayouts key={role} role={role} />;
}

function ModuleDriverPayouts({ role }) {
  const { lang, t } = useLanguage();
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [exporting, setExporting] = useState(false);
  const workspace = useAdminList(ENDPOINT + "/workspace", { role, status: filter, page, limit: PAGE_SIZE }, revision);
  const float = useAdminList("/momo/balance", {}, revision);
  const rows = workspace.data?.rows ?? [];

  function reload() {
    setRevision((current) => current + 1);
  }

  function notify(payout) {
    if (payout.status === "paid") toast.success(t("Mobile-money payout confirmed."));
    else if (payout.status === "failed") toast.error(t("Payout failed. The amount was returned to the driver."));
    else toast.info(t("Payout is awaiting confirmation. Check its status in Payout history."));
  }

  function updatePayment(id, result) {
    setSelected((current) => current?._id === id ? {
      ...current,
      _id: result._id,
      status: result.status,
      gateway: result.gateway,
      gatewayReference: result.gatewayReference,
      paymentMethod: result.paymentMethod,
      payoutRecipientDetails: result.payoutRecipientDetails,
      requestStatusVersion: result.requestStatusVersion,
      paidAt: result.paidAt,
      failureReason: result.failureReason,
    } : current);
    notify(result);
    reload();
  }

  async function exportCsv() {
    setExporting(true);
    try {
      const csv = await apiCall({ method: "GET", url: ENDPOINT + "/workspace/export", params: { role, status: filter } });
      if (typeof csv !== "string") throw new Error("Unable to export payouts.");
      download("\uFEFF" + csv, "text/csv;charset=utf-8", "navio-payouts-" + role.toLowerCase() + "-" + filter + ".csv");
    } catch (error) {
      toast.error(localizeError(error.message, "Unable to export payouts.", lang, t));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div translate="no" className="mx-auto max-w-[1440px] space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">{t("Withdrawals & payouts")}</h1>
          <p className="mt-1 text-sm text-slate-600">{t("Manage MTN Mobile Money and Orange Money withdrawals.")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={button + " inline-flex items-center gap-2"} onClick={reload} disabled={workspace.loading}>
            <RefreshCw size={14} aria-hidden="true" />
            {workspace.data?.syncedAt ? t("Last synced: {time}", { time: new Date(workspace.data.syncedAt).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" }) }) : t("Refresh")}
          </button>
          <button className={button + " inline-flex items-center gap-2"} onClick={exportCsv} disabled={exporting || workspace.loading || Boolean(workspace.error)}>
            <Download size={15} aria-hidden="true" />{t(exporting ? "Exporting…" : "Export CSV")}
          </button>
        </div>
      </header>

      <SummaryCards stats={workspace.data?.stats} lang={lang} t={t} />

      <div className="grid items-start gap-5 min-[1080px]:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <section className={panel + " min-w-0 overflow-hidden"} aria-labelledby="payout-history-title">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h2 id="payout-history-title" className="font-bold text-slate-950">{t("Withdrawal requests & history")}</h2>
              <p className="mt-1 text-xs text-slate-600">{t("Review requests and track mobile money payouts.")}</p>
            </div>
            <div role="group" aria-label={t("Payout status filter")} className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
              {FILTERS.map(({ value, label }) => (
                <button key={value} aria-pressed={filter === value} type="button"
                  className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-950 aria-pressed:bg-white aria-pressed:text-slate-950 aria-pressed:shadow-sm"
                  onClick={() => { setFilter(value); setPage(1); }}>
                  {t(label)}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="border-y border-slate-100 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-600">
                <tr>{["Transaction ID", "Recipient", "Provider", "Amount", "Status", "Action"].map((label) => (
                  <th key={label} scope="col" className={cell}>{t(label)}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workspace.loading || !rows.length ? <ListMessage state={workspace} empty="No payouts match this filter." columnCount={6} /> :
                  rows.map((payout) => {
                    const gateway = Boolean(payout.gateway);
                    const payAction = {
                      pending: gateway ? "Resume payout" : "Approve",
                      processing: gateway ? "Check status" : "Pay withdrawal",
                      failed: payout.retried ? null : "Retry",
                      cancelled: "Retry",
                    }[payout.status];
                    const ref = payout.gatewayReference || payout.settlementNumber || payout._id;
                    const phone = phoneLabel(payout.payoutRecipientDetails?.phone);
                    const badge = REQUEST_STATUSES[payout.status];
                    const phase = payout.status === "paid" ? "Successful"
                      : gateway && payout.status === "processing" ? "Processing" : badge?.label;
                    return (
                      <tr key={payout._id} className="hover:bg-slate-50/60">
                        <th scope="row" className={cell + " max-w-[144px]"}>
                          <span title={ref} className="block truncate font-mono font-semibold text-slate-900">{ref}</span>
                          <span className="mt-1 block font-normal text-slate-500">{new Date(payout.createdAt).toLocaleDateString(lang)}</span>
                        </th>
                        <td className={cell}>
                          <span className="block font-medium text-slate-900">{phone || t("Unavailable")}</span>
                          <span className="mt-1 block text-slate-500">{payout.providerId?.username || payout.requestedBy?.username || t("Unknown driver")}</span>
                        </td>
                        <td className={cell}>{payout.paymentMethod ? (
                          <span className="inline-flex items-center gap-1.5 text-slate-800">
                            <span className={"h-2 w-2 shrink-0 rounded-full " + (payout.paymentMethod === "MTN_MOMO" ? "bg-amber-400" : "bg-orange-500")} />
                            {t(METHODS[payout.paymentMethod] ?? payout.paymentMethod)}
                          </span>
                        ) : "—"}</td>
                        <td className={cell + " font-semibold tabular-nums text-slate-950"}>{formatMoney(payout.amount, lang)}</td>
                        <td className={cell}>
                          <span className={"inline-flex rounded-full px-2 py-1 font-medium " + (badge?.colors ?? "bg-slate-100 text-slate-700")}>
                            {t(phase ?? payout.status)}
                          </span>
                        </td>
                        <td className={cell}>
                          <div className="flex flex-wrap gap-1.5">
                            {payout.status === "paid" && <button className={button} onClick={() => setReceipt(payout)}>{t("Receipt")}</button>}
                            {payAction && <button type="button"
                              className={payAction === "Approve" ? primary : payAction === "Retry"
                                ? "rounded-lg bg-rose-50 px-2.5 py-2 font-semibold text-rose-800 hover:bg-rose-100" : button}
                              aria-controls="withdrawal-payment-title"
                              onClick={() => setSelected(payout)}>{t(payAction)}</button>}
                            {payout.retried && <span className="text-slate-500">{t("Retried")}</span>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={workspace.data?.total ?? 0} onChange={setPage} loading={workspace.loading} />
        </section>

        <PaymentPanel key={selected?._id ?? "unselected"} payout={selected} float={float}
          onClose={() => setSelected(null)} onResult={updatePayment} onError={reload} />
      </div>
      {receipt && <PayoutReceipt payout={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}
