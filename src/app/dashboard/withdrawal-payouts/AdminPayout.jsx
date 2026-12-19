import { useRef, useState } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import { apiCall } from "@/lib/apiCall";
import AdminEarningsSummary from "./AdminEarningsSummary";
import { METHODS, button, cell, formatMoney, input, panel, phoneLabel, primary } from "./payout-ui";
import { usePayoutData } from "./usePayoutData";

const ENDPOINT = "/admin/admin-payouts";
const STATUS = {
  pending: { label: "Pending", tone: "bg-amber-100 text-amber-800", action: "Resume withdrawal" },
  processing: { label: "Processing", tone: "bg-blue-100 text-blue-800", action: "Check status" },
  paid: { label: "Successful", tone: "bg-emerald-100 text-emerald-800" },
  failed: { label: "Failed", tone: "bg-rose-100 text-rose-800" },
};
const MESSAGES = {
  pending: "Withdrawal saved. Resume it from payout history.",
  processing: "Withdrawal is awaiting confirmation. Check its status in payout history.",
  paid: "Admin withdrawal confirmed.",
  failed: "Withdrawal failed. The amount is available for withdrawal again.",
};

async function sendWithdrawal(url, data) {
  const result = await apiCall({ method: "POST", url, data });
  if (result?.status === false || !result?.data) throw new Error(result?.message);
  return result.data;
}

function WithdrawalPanel({ headingRef, earningsAvailable, transferLimit, minimum, loading, configured, onResult, onError }) {
  const { lang, t } = useLanguage();
  const attempt = useRef(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState("");
  const limitKnown = Number.isFinite(transferLimit);
  const canWithdraw = !loading && configured && limitKnown && transferLimit >= minimum;
  const balanceMessage = configured === false ? t("Moala payout and status credentials are required.")
    : !limitKnown ? t("Unable to load the Moala transfer limit.")
      : transferLimit < minimum ? t("Minimum withdrawal is {amount}.", { amount: formatMoney(minimum, lang) })
        : "";

  function displayAmount(amount) {
    return Number.isFinite(amount) ? formatMoney(amount, lang) : t(loading ? "Loading…" : "Unavailable");
  }

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current || (!canWithdraw && !locked)) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    attempt.current ??= {
      requestId: crypto.randomUUID(),
      paymentMethod: fields.get("paymentMethod"),
      phone: fields.get("phone").trim(),
      amount: Number(fields.get("amount")),
    };
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const payout = await sendWithdrawal(ENDPOINT, attempt.current);
      attempt.current = null;
      form.reset();
      setLocked(false);
      onResult(payout);
    } catch (failure) {
      if (failure.status === 400) {
        attempt.current = null;
        setLocked(false);
        setError(t(failure.message));
      } else {
        setLocked(true);
        setError(t(failure.response ? failure.message : "Withdrawal status is unknown. Check payout history or retry this request."));
        onError();
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <section id="admin-withdrawal-panel" aria-labelledby="admin-withdrawal-title" className={panel + " min-w-0 p-5"}>
      <h2 ref={headingRef} id="admin-withdrawal-title" tabIndex={-1}
        className="font-bold text-slate-950 focus:outline-none">{t("Withdraw admin earnings")}</h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{t("Confirm the recipient number and amount before sending.")}</p>
      <dl className="my-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-wide text-emerald-800">{t("Available to withdraw")}</dt>
          <dd className="mt-1 text-lg font-bold tabular-nums text-slate-950">{displayAmount(earningsAvailable)}</dd>
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-2 border-t border-emerald-100 pt-2 text-xs text-emerald-900">
          <dt>{t("Moala transfer limit")}</dt>
          <dd className="font-semibold tabular-nums">{displayAmount(transferLimit)}</dd>
        </div>
      </dl>
      <form onSubmit={submit} className="space-y-4">
        <fieldset disabled={busy || locked || !canWithdraw} className="space-y-4">
          <label className="block text-xs font-semibold text-slate-800">
            {t("Amount ({currency})", { currency: "FCFA" })}
            <input name="amount" type="number" className={input + " mt-1.5 block"}
              min={minimum} max={limitKnown ? transferLimit : undefined} step={1} required />
          </label>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-xs font-semibold text-slate-800">{t("Mobile money provider")}</legend>
            {Object.entries(METHODS).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50/70">
                <input type="radio" name="paymentMethod" value={value} className="accent-emerald-700" required />
                <span className="flex-1 text-xs font-semibold text-slate-900">{t(label)}</span>
                <span className={"rounded-full px-2 py-1 text-[10px] font-bold " +
                  (value === "MTN_MOMO" ? "bg-amber-300 text-amber-950" : "bg-orange-100 text-orange-900")}>
                  {value === "MTN_MOMO" ? "MTN" : "OM"}
                </span>
              </label>
            ))}
          </fieldset>
          <label className="block text-xs font-semibold text-slate-800">
            {t("Recipient phone number")}
            <input name="phone" type="tel" className={input + " mt-1.5 block bg-slate-50"} placeholder="+237 6XX XXX XXX"
              maxLength={30} required />
          </label>
        </fieldset>
        {!loading && balanceMessage && <p className="text-xs text-slate-600" role="status">{balanceMessage}</p>}
        {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
        <button type="submit" className={primary + " flex w-full items-center justify-center gap-2"} disabled={busy || (!canWithdraw && !locked)}>
          {t(busy ? "Sending…" : locked ? "Retry request" : "Withdraw amount")}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}

export default function AdminPayout({ active }) {
  const { lang, t } = useLanguage();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const headingRef = useRef(null);
  const [checking, setChecking] = useState(null);
  const [notice, setNotice] = useState(null);
  const { data, loading, error } = usePayoutData(active ? ENDPOINT : null, { page }, revision);
  const rows = data?.rows ?? [];
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  function reload() {
    setRevision((current) => current + 1);
  }

  function showResult(payout) {
    const message = payout.failureReason === "INSUFFICIENT_FLOAT"
      ? "The available Moala balance is below the withdrawal amount."
      : MESSAGES[payout.status];
    setNotice({ message, error: payout.status === "failed" });
    reload();
  }

  async function checkStatus(payout) {
    if (checking) return;
    setChecking(payout._id);
    setNotice(null);
    try {
      showResult(await sendWithdrawal(ENDPOINT + "/" + encodeURIComponent(payout._id) + "/refresh"));
    } catch (failure) {
      setNotice({ message: failure.message || "Unable to process the admin withdrawal.", error: true });
      reload();
    } finally {
      setChecking(null);
    }
  }

  const withdrawalAction = (
    <button type="button" className={primary} aria-controls="admin-withdrawal-panel"
      onClick={() => {
        headingRef.current?.scrollIntoView({ block: "nearest" });
        headingRef.current?.focus({ preventScroll: true });
      }}>
      {t("Withdraw amount")}
    </button>
  );

  return (
    <div className="space-y-5">
      <AdminEarningsSummary active={active} withdrawalAction={withdrawalAction} />
      <div className="grid items-start gap-5 min-[1080px]:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <section className={panel + " min-w-0 overflow-hidden"} aria-labelledby="admin-payout-history-title" aria-busy={loading}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h2 id="admin-payout-history-title" className="font-bold text-slate-950">{t("Admin payout history")}</h2>
              {Number.isFinite(data?.paidAmount) && (
                <p className="mt-1 text-xs text-slate-600">{t("Total withdrawn")}{" · "}{formatMoney(data.paidAmount, lang)}</p>
              )}
            </div>
            <button type="button" className={button + " inline-flex items-center gap-2"} onClick={reload} disabled={loading}>
              <RefreshCw size={14} aria-hidden="true" />{t("Refresh")}
            </button>
          </div>
          {notice?.message && <p role={notice.error ? "alert" : "status"} className={"px-5 pb-4 text-sm " +
            (notice.error ? "text-rose-800" : "text-slate-700")}>{t(notice.message)}</p>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-y border-slate-100 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-600">
                <tr>{["Transaction ID", "Recipient phone number", "Provider", "Amount", "Status", "Action"].map((label) => (
                  <th key={label} scope="col" className={cell}>{t(label)}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!rows.length && (
                  <tr><td colSpan={6} className="px-4 py-9 text-center text-slate-600">
                    <span role={error ? "alert" : "status"}>{t(error ? "Unable to load admin payouts." : loading ? "Loading…" : "No admin withdrawals yet.")}</span>
                  </td></tr>
                )}
                {rows.map((payout) => {
                  const status = STATUS[payout.status];
                  return (
                    <tr key={payout._id}>
                      <th scope="row" className={cell + " max-w-52"}>
                        <span title={payout._id} className="block truncate font-mono font-semibold text-slate-900">{payout._id}</span>
                        <span className="mt-1 block font-normal text-slate-500">{new Date(payout.createdAt).toLocaleDateString(lang)}</span>
                      </th>
                      <td className={cell}>{phoneLabel(payout.phone)}</td>
                      <td className={cell}>{t(METHODS[payout.paymentMethod])}</td>
                      <td className={cell + " font-semibold tabular-nums text-slate-950"}>{formatMoney(payout.amount, lang)}</td>
                      <td className={cell}><span className={"rounded-full px-2 py-1 font-medium " + status.tone}>{t(status.label)}</span></td>
                      <td className={cell}>{status.action && (
                        <button type="button" className={button} disabled={Boolean(checking) || !data.configured} onClick={() => checkStatus(payout)}>
                          {t(checking === payout._id ? "Checking…" : status.action)}
                        </button>
                      )}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {lastPage > 1 && (
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
              <button type="button" className={button} onClick={() => setPage(page - 1)} disabled={loading || page <= 1}>{t("Previous")}</button>
              <span>{t("Page {page} of {total}", { page, total: lastPage })}</span>
              <button type="button" className={button} onClick={() => setPage(page + 1)} disabled={loading || page >= lastPage}>{t("Next")}</button>
            </div>
          )}
        </section>
        <WithdrawalPanel headingRef={headingRef} earningsAvailable={data?.earningsAvailable}
          transferLimit={data?.availableAmount} minimum={data?.minAmount}
          loading={loading} configured={data?.configured}
          onError={() => { setPage(1); reload(); }}
          onResult={(payout) => {
            setPage(1);
            showResult(payout);
          }} />
      </div>
    </div>
  );
}
