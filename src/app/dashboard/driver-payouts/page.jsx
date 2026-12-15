"use client";

import { useEffect, useRef, useState } from "react";
import { Banknote, RefreshCw } from "lucide-react";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";

const ENDPOINT = "/admin/driver-payouts";
const PAGE_SIZE = 15;
const METHODS = { ORANGE_MONEY: "Orange Money", MTN_MOMO: "MTN MoMo" };
const money = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const button = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50";
const primary = "rounded-lg bg-[#087a43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#076a3b] disabled:opacity-50";
const input = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-900";
const cell = "px-4 py-3";

function formatMoney(amount) {
  return `${money.format(amount)} FCFA`;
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
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (lastPage <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
      <button className={button} disabled={loading || page === 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {lastPage}</span>
      <button className={button} disabled={loading || page >= lastPage} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}

function ListMessage({ state, empty, columnCount }) {
  const message = state.error || (state.loading ? "Loading…" : empty);
  return (
    <tr><td className="px-4 py-9 text-center text-gray-600" colSpan={columnCount}>
      <span role={state.error ? "alert" : "status"}>{message}</span>
    </td></tr>
  );
}

function PayoutDialog({ driver, minAmount, onClose, onComplete, onAttempt }) {
  const dialog = useRef(null);
  const requestId = useRef("");
  const [phone, setPhone] = useState(driver.phone);
  const [amount, setAmount] = useState(String(driver.available));
  const [recipient, setRecipient] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function verifyPhone() {
    setBusy("verify");
    setError("");
    try {
      const result = await apiCall({ method: "GET", url: `${ENDPOINT}/recipient`, params: { phone } });
      setRecipient(result.data);
    } catch (failure) {
      setError(failure.message);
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
    setError("");
    try {
      const result = await apiCall({
        method: "POST", url: ENDPOINT,
        data: { driverId: driver.id, amount: value, phone: recipient.phone, userId: recipient.userId, requestId: requestId.current },
      });
      onComplete(result.data);
    } catch (failure) {
      if ([400, 404, 409, 503].includes(failure.status)) {
        setSubmitted(false);
        setError(failure.message);
      } else {
        setError("The submission could not be confirmed. Retry this request or check Payout history before sending again.");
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
          <h2 id="send-payout" className="text-lg font-semibold text-gray-900">Pay {driver.name}</h2>
          <p className="mt-1 text-sm text-gray-600">{formatMoney(driver.available)} available</p>
        </div>
        <fieldset disabled={Boolean(busy) || submitted} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="payout-phone">Registered mobile-money number</label>
            <div className="flex gap-2">
              <input id="payout-phone" className={input} type="tel" value={phone} maxLength={30} onChange={(event) => {
                setPhone(event.target.value);
                setRecipient(null);
                setError("");
              }} />
              <button type="button" className={button} disabled={!phone.trim()} onClick={verifyPhone}>
                {busy === "verify" ? "Checking…" : "Verify"}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="payout-amount">Amount (FCFA)</label>
            <input id="payout-amount" className={input} type="number" min={minAmount} max={driver.available} step={1} required
              value={amount} onChange={(event) => setAmount(event.target.value)} />
            <p className="text-xs text-gray-600">Minimum {formatMoney(minAmount)}</p>
          </div>
        </fieldset>
        {recipient && validAmount && (
          <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900" role="status">
            Send {formatMoney(value)} to <strong>{recipient.name}</strong> at <strong>+237 {recipient.phone}</strong> via {METHODS[recipient.paymentMethod]}.
          </p>
        )}
        {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={button} onClick={onClose} disabled={Boolean(busy)}>Close</button>
          <button type="submit" className={primary} disabled={Boolean(busy) || !recipient || !validAmount}>
            {busy === "send" ? "Sending…" : submitted ? "Retry same payout" : "Send payout"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function DriverPayoutsPage() {
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [role, setRole] = useState("");
  const [driverPage, setDriverPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState(null);
  const [checking, setChecking] = useState("");
  const drivers = useAdminList(`${ENDPOINT}/drivers`, { page: driverPage, limit: PAGE_SIZE, search: submittedSearch, role }, revision);
  const history = useAdminList(ENDPOINT, { page: historyPage, limit: PAGE_SIZE }, revision);

  function reload() {
    setRevision((current) => current + 1);
  }

  function notify(payout) {
    if (payout.status === "paid") toast.success("Mobile-money payout confirmed.");
    else if (payout.status === "failed") toast.error("Payout failed. The amount was returned to the driver.");
    else toast.info("Payout is awaiting confirmation. Check its status in Payout history.");
  }

  async function refresh(id) {
    setChecking(id);
    try {
      const result = await apiCall({ method: "POST", url: `${ENDPOINT}/${id}/refresh` });
      notify(result.data);
      reload();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setChecking("");
    }
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900"><Banknote aria-hidden="true" className="text-[#087a43]" /> Driver Payouts</h1>
          <p className="mt-1 text-sm text-gray-600">Send ride and delivery earnings to registered Orange Money and MTN MoMo numbers.</p>
        </div>
        <button className={`${button} flex items-center gap-2`} onClick={reload}><RefreshCw size={15} aria-hidden="true" /> Refresh</button>
      </header>
      {drivers.data?.configured === false && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status">
          Payouts require Moala withdrawal and status credentials on the server.
        </p>
      )}
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white" aria-labelledby="driver-list">
        <div className="space-y-3 border-b border-gray-100 p-4">
          <h2 id="driver-list" className="font-semibold text-gray-900">Drivers</h2>
          <form className="flex flex-wrap gap-2" onSubmit={(event) => {
            event.preventDefault();
            setDriverPage(1);
            setSubmittedSearch(search.trim());
          }}>
            <input aria-label="Search drivers" placeholder="Driver name or phone" className={`${input} max-w-xs`}
              value={search} onChange={(event) => setSearch(event.target.value)} maxLength={80} />
            <select aria-label="Driver type" className={`${input} max-w-44`} value={role} onChange={(event) => {
              setRole(event.target.value);
              setDriverPage(1);
            }}>
              <option value="">All driver types</option>
              <option value="RIDEDRIVER">Ride drivers</option>
              <option value="DELIVERYRIDER">Delivery riders</option>
            </select>
            <button type="submit" className={button}>Search</button>
          </form>
          <p className="text-xs text-gray-600">Available amounts reflect earnings credited by Navio after wallet deductions and payouts.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600"><tr>
              {["Driver", "Registered phone", "Total earned", "Available for payout", "Action"].map((label) => <th key={label} scope="col" className={cell}>{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {drivers.loading || !drivers.data?.drivers.length ? <ListMessage state={drivers} empty="No matching drivers." columnCount={5} /> :
                drivers.data.drivers.map((driver) => (
                  <tr key={driver.id}>
                    <th scope="row" className={`${cell} font-medium text-gray-900`}>
                      {driver.name}<span className="block text-xs font-normal text-gray-600">{driver.role === "RIDEDRIVER" ? "Ride driver" : "Delivery rider"}</span>
                    </th>
                    <td className={cell}>{driver.phone || "Unavailable"}</td>
                    <td className={cell}>{formatMoney(driver.earned)}</td>
                    <td className={`${cell} font-medium`}>{formatMoney(driver.available)}</td>
                    <td className={cell}>
                      {driver.processing ? <span className="text-amber-800">Payout processing</span> :
                        <button className={button} disabled={!drivers.data.configured || driver.available < drivers.data.minAmount}
                          onClick={() => setSelected({ driver, minAmount: drivers.data.minAmount })}>Pay out</button>}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <Pagination page={driverPage} total={drivers.data?.total || 0} onChange={setDriverPage} loading={drivers.loading} />
      </section>
      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white" aria-labelledby="payout-history">
        <h2 id="payout-history" className="p-4 font-semibold text-gray-900">Payout history</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600"><tr>
              {["Driver / Reference", "Recipient", "Amount", "Requested", "Status", "Action"].map((label) => <th key={label} scope="col" className={cell}>{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-gray-100">
              {history.loading || !history.data?.payouts.length ? <ListMessage state={history} empty="No payouts have been initiated." columnCount={6} /> :
                history.data.payouts.map((payout) => (
                  <tr key={payout._id}>
                    <th scope="row" className={`${cell} font-medium`}>
                      {payout.providerId?.username || "Driver"}
                      <span className="block break-all text-xs font-normal text-gray-600">{payout.gatewayReference}</span>
                    </th>
                    <td className={cell}>+237 {payout.payoutRecipientDetails.phone}<span className="block text-xs text-gray-600">{METHODS[payout.paymentMethod]}</span></td>
                    <td className={cell}>{formatMoney(payout.amount)}</td>
                    <td className={cell}>{new Date(payout.createdAt).toLocaleString()}</td>
                    <td className={`${cell} capitalize`}>{payout.status}</td>
                    <td className={cell}>
                      {["pending", "processing"].includes(payout.status) && (
                        <button className={button} disabled={Boolean(checking)} onClick={() => refresh(payout._id)}>
                          {checking === payout._id ? "Checking…" : payout.status === "pending" ? "Resume payout" : "Check status"}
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
