"use client";

import { useLanguage } from "@/hooks/use-language";
import { ProviderPayoutWorkspace } from "../withdrawal-payouts/UserPayout";

export default function RestaurantPayoutPage() {
  const { t } = useLanguage();

  return (
    <div translate="no" className="mx-auto max-w-[1440px] space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">{t("Restaurant Payout")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t("Manage MTN Mobile Money and Orange Money withdrawals.")}</p>
      </header>
      <ProviderPayoutWorkspace role="FOODSELLER" />
    </div>
  );
}
