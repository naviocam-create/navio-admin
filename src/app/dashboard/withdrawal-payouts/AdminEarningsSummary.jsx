import { useState } from "react";
import { Banknote, ChartNoAxesCombined, Coins, RefreshCw, Wallet } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import SummaryCards from "./SummaryCards";
import { button, formatMoney } from "./payout-ui";
import { usePayoutData } from "./usePayoutData";

export default function AdminEarningsSummary({ active, withdrawalAction }) {
  const { lang, t } = useLanguage();
  const [revision, setRevision] = useState(0);
  const { data, loading, error } = usePayoutData(active ? "/admin/commission-summary" : null, {}, revision);
  const rideCommission = data?.rideCommission;
  const deliveryCommission = data?.foodDeliveryCommission;
  const adminEarnings = Number.isFinite(rideCommission) && Number.isFinite(deliveryCommission)
    ? rideCommission + deliveryCommission
    : undefined;
  const totalDriverEarnings = data?.driverEarningsExcludingTips;
  const combinedEarnings = Number.isFinite(adminEarnings) && Number.isFinite(totalDriverEarnings)
    ? adminEarnings + totalDriverEarnings
    : undefined;

  function displayAmount(amount) {
    if (Number.isFinite(amount)) return formatMoney(amount, lang);
    return loading ? "…" : t("Unavailable");
  }

  const items = [
    {
      label: "Platform Earnings",
      value: displayAmount(combinedEarnings),
      note: "Admin commissions and driver shares across all payments",
      Icon: ChartNoAxesCombined,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Platform Earnings (Online only)",
      value: displayAmount(data?.onlinePlatformEarningsExcludingTips),
      note: "Admin commissions and driver shares from online payments",
      Icon: Coins,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Driver Earnings",
      value: displayAmount(data?.onlineDriverEarningsExcludingTips),
      note: "Online ride and food delivery shares, excluding tips",
      Icon: Wallet,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Admin Earnings",
      value: displayAmount(adminEarnings),
      note: "Ride and food delivery commissions",
      Icon: Banknote,
      tone: "bg-slate-100 text-slate-700",
      action: withdrawalAction,
    },
  ];

  return (
    <section aria-labelledby="admin-earnings-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="admin-earnings-title" className="font-bold text-slate-950">{t("Earnings summary")}</h2>
          <p className="mt-1 text-xs text-slate-600">{t("All-time totals from finalized Ride and Food transactions.")}</p>
        </div>
        <button type="button" className={button + " inline-flex items-center gap-2"} disabled={loading}
          onClick={() => setRevision((current) => current + 1)}>
          <RefreshCw size={14} aria-hidden="true" />
          {t(loading ? "Loading…" : "Refresh earnings")}
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-rose-800">{t("Unable to load earnings totals. Try refreshing.")}</p>}
      <div aria-busy={loading}>
        <SummaryCards items={items} lang={lang} t={t} />
      </div>
    </section>
  );
}
