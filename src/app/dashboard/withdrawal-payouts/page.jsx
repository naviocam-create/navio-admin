"use client";

import { useRef, useState } from "react";
import { useLanguage } from "@/hooks/use-language";
import AdminPayout from "./AdminPayout";
import UserPayout from "./UserPayout";

const tabs = [
  { id: "user-payout", label: "User Payout", description: "Manage MTN Mobile Money and Orange Money withdrawals." },
  { id: "admin-payout", label: "Admin Payout", description: "Review earnings and withdraw admin commissions to Mobile Money." },
];

export default function WithdrawalsPayoutsPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState(0);
  const tabRefs = useRef([]);

  function handleTabKey(event) {
    const target = { ArrowLeft: 1 - activeTab, ArrowRight: 1 - activeTab, Home: 0, End: tabs.length - 1 }[event.key];
    if (target === undefined) return;

    event.preventDefault();
    setActiveTab(target);
    tabRefs.current[target]?.focus();
  }

  return (
    <div translate="no" className="mx-auto max-w-[1440px] space-y-4">
      <header>
        <h1 id="withdrawals-payouts-title" className="text-2xl font-bold tracking-tight text-slate-950">{t("Withdrawals & payouts")}</h1>
        <p className="mt-1 text-sm text-slate-600">{t(tabs[activeTab].description)}</p>
      </header>

      <div role="tablist" aria-labelledby="withdrawals-payouts-title" className="flex gap-4 border-b border-slate-200">
        {tabs.map(({ id, label }, index) => (
          <button key={id} id={id + "-tab"} type="button" role="tab" aria-selected={activeTab === index}
            aria-controls={id + "-panel"} tabIndex={activeTab === index ? 0 : -1}
            ref={(element) => { tabRefs.current[index] = element; }}
            onKeyDown={handleTabKey} onClick={() => setActiveTab(index)}
            className="-mb-px border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold text-slate-600 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-emerald-700 aria-selected:border-emerald-700 aria-selected:text-emerald-800">
            {t(label)}
          </button>
        ))}
      </div>

      <div id="user-payout-panel" role="tabpanel" aria-labelledby="user-payout-tab" tabIndex={0} hidden={activeTab !== 0}>
        <UserPayout />
      </div>
      <div id="admin-payout-panel" role="tabpanel" aria-labelledby="admin-payout-tab" tabIndex={0}
        hidden={activeTab !== 1} className="space-y-5">
        <AdminPayout active={activeTab === 1} />
      </div>
    </div>
  );
}
