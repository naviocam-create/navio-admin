"use client";

import React, { useEffect, useState } from "react";
import {
  Percent,
  Wallet,
  CarFront,
  Bike,
  Sparkles,
  RefreshCw,
  Edit3,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Receipt,
  Plus,
  Store,
  ShieldCheck,
  Building,
  UserCheck,
  Trash2,
  Filter,
} from "lucide-react";
import { toast } from "react-toastify";
import { apiCall } from "@/lib/apiCall";
import { useLanguage } from "@/hooks/use-language";
import { customSwal as Swal } from "@/Components/ConfirmModal";
import ReportExportDropdown from "@/Components/reports/ReportExportDropdown";
import {
  PageHeader,
  Button,
  StatusBadge,
  TablePagination,
  SelectInput,
  SearchInput,
  DataTable,
} from "@/Components/ui";

const fmtFCFA = (val) => {
  const n = Number(val || 0);
  return `${n.toLocaleString()} FCFA`;
};

export default function CommissionPage() {
  const { t, lang } = useLanguage();
  const [activeTab, setActiveTab] = useState("rules");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [rules, setRules] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [totalTx, setTotalTx] = useState(0);
  const [txPage, setTxPage] = useState(0);
  const [txLimit, setTxLimit] = useState(15);
  const [searchTx, setSearchTx] = useState("");
  const [selectedTxType, setSelectedTxType] = useState("ALL");

  // Settlements Tab State
  const [settlements, setSettlements] = useState([]);
  const [totalSettlements, setTotalSettlements] = useState(0);
  const [totalDisbursedAmount, setTotalDisbursedAmount] = useState(0);
  const [settlementPage, setSettlementPage] = useState(0);
  const [selectedSettlementType, setSelectedSettlementType] = useState("ALL");
  const [selectedSettlementStatus, setSelectedSettlementStatus] = useState("ALL");
  const [searchSettlement, setSearchSettlement] = useState("");

  // Edit Modal State
  const [editingRule, setEditingRule] = useState(null);
  const [editForm, setEditForm] = useState({
    percentage: 0,
    serviceFee: 0,
    fixedAmount: 0,
  });
  const [savingRule, setSavingRule] = useState(false);

  // Create Override Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    serviceType: "food_restaurant",
    scope: "provider",
    providerId: "",
    percentage: 10,
    serviceFee: 0,
    fixedAmount: 0,
  });
  const [creatingRule, setCreatingRule] = useState(false);
  const [providerList, setProviderList] = useState([]);
  const [searchingProviders, setSearchingProviders] = useState(false);
  const [providerSearchQuery, setProviderSearchQuery] = useState("");
  const [selectedProviderName, setSelectedProviderName] = useState("");
  const [isManualIdMode, setIsManualIdMode] = useState(false);
  const [momoBalance, setMomoBalance] = useState(null);
  const [loadingMomoBalance, setLoadingMomoBalance] = useState(false);

  const fetchMomoBalance = async () => {
    setLoadingMomoBalance(true);
    try {
      const res = await apiCall({ url: "/momo/balance", method: "GET" });
      if (res && res.data !== undefined) {
        const bal =
          typeof res.data === "object" && res.data !== null
            ? res.data.balance ?? res.data.amount ?? 0
            : res.data;
        setMomoBalance(bal);
      }
    } catch (err) {
      console.warn("Failed to fetch MoMo balance:", err);
    } finally {
      setLoadingMomoBalance(false);
    }
  };

  // Helper to ensure robust array extraction from API responses
  const toArray = (val) => {
    if (Array.isArray(val)) return val;
    if (Array.isArray(val?.data)) return val.data;
    if (Array.isArray(val?.data?.data)) return val.data.data;
    if (Array.isArray(val?.list)) return val.list;
    if (Array.isArray(val?.data?.list)) return val.data.list;
    return [];
  };

  // Fetch summary metrics
  const fetchSummary = async () => {
    try {
      const res = await apiCall({ method: "GET", url: "/admin/commission-summary" });
      const data =
        res?.data?.data && typeof res.data.data === "object"
          ? res.data.data
          : res?.data && typeof res.data === "object"
          ? res.data
          : res;
      setSummary(data || null);
    } catch (err) {
      console.error("Failed to load commission summary", err);
    }
  };

  // Fetch active commission rules
  const fetchRules = async () => {
    try {
      const res = await apiCall({ method: "GET", url: "/admin/commission-rules" });
      setRules(toArray(res?.data || res));
    } catch (err) {
      console.error("Failed to load commission rules", err);
      setRules([]);
    }
  };

  // Fetch commission transactions log
  const fetchTransactions = async (page = txPage, limit = txLimit) => {
    try {
      setLoading(true);
      const params = { page, limit };
      if (selectedTxType !== "ALL") params.transactionType = selectedTxType;
      if (searchTx.trim()) params.search = searchTx.trim();

      const res = await apiCall({
        method: "GET",
        url: "/admin/commission-transactions",
        params,
      });

      const list = toArray(res?.data || res);
      const total = res?.data?.pagination?.total ?? res?.pagination?.total ?? list.length;
      setTransactions(list);
      setTotalTx(total);
    } catch (err) {
      console.error("Failed to load transactions", err);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Settlements
  const fetchSettlements = async (
    page = settlementPage,
    providerType = selectedSettlementType,
    status = selectedSettlementStatus,
    search = searchSettlement
  ) => {
    try {
      setLoading(true);
      const params = { page, limit: 15 };
      if (providerType !== "ALL") params.providerType = providerType;
      if (status !== "ALL") params.status = status;
      if (search && search.trim()) params.search = search.trim();

      const res = await apiCall({
        method: "GET",
        url: "/admin/settlements",
        params,
      });

      const list = toArray(res?.data || res);
      const total = res?.data?.pagination?.total ?? res?.pagination?.total ?? list.length;
      const disbursed = res?.data?.totalDisbursedAmount ?? res?.totalDisbursedAmount ?? 0;
      setSettlements(list);
      setTotalSettlements(total);
      setTotalDisbursedAmount(disbursed);
    } catch (err) {
      console.error("Failed to load settlements", err);
      setSettlements([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Providers for Autocomplete
  const fetchProviders = async (serviceType = createForm.serviceType, query = "") => {
    try {
      setSearchingProviders(true);
      const res = await apiCall({
        method: "GET",
        url: "/admin/commission-providers",
        params: { serviceType, q: query },
      });
      setProviderList(toArray(res?.data || res));
    } catch (err) {
      console.error("Failed to fetch providers", err);
      setProviderList([]);
    } finally {
      setSearchingProviders(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    fetchRules();
    fetchTransactions(0, txLimit);
    fetchSettlements(0);
    fetchMomoBalance();
  }, []);

  const refreshAll = () => {
    fetchSummary();
    fetchRules();
    fetchTransactions(txPage, txLimit);
    fetchSettlements(settlementPage);
    fetchMomoBalance();
    toast.info(t("Refreshed commission data"));
  };

  // Delete Custom Override Rule
  const handleDeleteRule = async (ruleId) => {
    const res = await Swal.fire({
      title: t("Delete Override?"),
      text: t("Are you sure you want to delete this custom commission override?"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("Yes, delete"),
      cancelButtonText: t("Cancel"),
    });

    if (!res?.isConfirmed) {
      return;
    }

    try {
      await apiCall({
        method: "DELETE",
        url: `/admin/commission-rules/${ruleId}`,
      });
      toast.success(t("Custom commission override deleted successfully"));
      fetchRules();
    } catch (err) {
      toast.error(err.message || t("Failed to delete commission override"));
    }
  };

  // Open Edit Rule Modal
  const openEditModal = (rule) => {
    setEditingRule(rule);
    setEditForm({
      percentage: rule.percentage || 0,
      serviceFee: rule.serviceFee || 0,
      fixedAmount: rule.fixedAmount || 0,
      minWalletBalance: rule.minWalletBalance || 0,
    });
  };

  // Save Rule
  const handleSaveRule = async (e) => {
    e.preventDefault();
    if (!editingRule) return;

    const pct = Number(editForm.percentage);
    if (isNaN(pct) || pct < 0 || pct > 100) {
      toast.error(t("Percentage must be between 0% and 100%."));
      return;
    }

    const sf = Number(editForm.serviceFee || 0);
    if (isNaN(sf) || sf < 0) {
      toast.error(t("Service fee cannot be negative."));
      return;
    }

    const mwb = Number(editForm.minWalletBalance || 0);
    if (isNaN(mwb) || mwb < 0) {
      toast.error(t("Minimum wallet balance cannot be negative."));
      return;
    }

    setSavingRule(true);
    try {
      const payload = {
        serviceType: editingRule.serviceType,
        percentage: pct,
        serviceFee: editingRule.serviceType === "food_delivery" ? sf : 0,
        fixedAmount: Number(editForm.fixedAmount || 0),
        minWalletBalance: mwb,
      };

      if (editingRule._id) {
        await apiCall({
          method: "PUT",
          url: `/admin/commission-rules/${editingRule._id}`,
          data: payload,
        });
      } else {
        await apiCall({
          method: "POST",
          url: "/admin/commission-rules",
          data: {
            ...payload,
            scope: "global",
            commissionType: "percentage",
          },
        });
      }

      toast.success(t("Commission rule updated successfully"));
      setEditingRule(null);
      await Promise.all([fetchRules(), fetchSummary()]);
    } catch (err) {
      toast.error(err.message || t("Failed to update commission rule"));
    } finally {
      setSavingRule(false);
    }
  };

  // Create Custom Override Rule
  const handleCreateOverride = async (e) => {
    e.preventDefault();

    const trimmedId = (createForm.providerId || "").trim();
    if (!/^[0-9a-fA-F]{24}$/.test(trimmedId)) {
      toast.error(t("Provider Profile ID must be a valid 24-character hexadecimal MongoDB ID."));
      return;
    }

    const pct = Number(createForm.percentage);
    if (isNaN(pct) || pct < 0 || pct > 100) {
      toast.error(t("Percentage must be between 0% and 100%."));
      return;
    }

    setCreatingRule(true);
    try {
      await apiCall({
        method: "POST",
        url: "/admin/commission-rules",
        data: {
          serviceType: createForm.serviceType,
          scope: "provider",
          providerId: trimmedId,
          percentage: pct,
          serviceFee: Number(createForm.serviceFee || 0),
          currency: "FCFA",
        },
      });

      toast.success(t("Custom provider commission rule created"));
      setIsCreateModalOpen(false);
      setCreateForm({
        serviceType: "food_restaurant",
        scope: "provider",
        providerId: "",
        percentage: 10,
        serviceFee: 0,
        fixedAmount: 0,
      });
      fetchRules();
    } catch (err) {
      toast.error(err.message || t("Failed to create custom rule"));
    } finally {
      setCreatingRule(false);
    }
  };

  // Toggle active/inactive
  const handleToggleRule = async (ruleId) => {
    try {
      await apiCall({
        method: "PATCH",
        url: `/admin/commission-rules/${ruleId}/status`,
      });
      toast.success(t("Rule status updated"));
      fetchRules();
    } catch (err) {
      toast.error(err.message || t("Could not toggle rule status"));
    }
  };

  const safeRules = toArray(rules);
  const rideRule = safeRules.find((r) => r.serviceType === "ride" && r.scope === "global");
  const foodDeliveryRule = safeRules.find((r) => r.serviceType === "food_delivery" && r.scope === "global");
  const restaurantRule = safeRules.find((r) => r.serviceType === "food_restaurant" && r.scope === "global");
  const providerOverrides = safeRules.filter((r) => r.scope === "provider");
  const safeTransactions = toArray(transactions);
  const safeSettlements = toArray(settlements);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title={t("Commission & Revenue Management")}
        subtitle={t("Manage platform commission rates, per-order service fees, driver share, and revenue settlement")}
        badge={t("Live Financial Engine")}
        actions={
          <div className="flex items-center gap-2">
            <ReportExportDropdown domain="commission" />
            <button
              onClick={refreshAll}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 shadow-2xs hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> {t("Refresh Data")}
            </button>
          </div>
        }
      />

      {/* KPI Revenue Summary Row - Strictly Green & Black Theme */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Platform Revenue */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs flex items-center gap-4 hover:border-gray-300 transition-all">
          <div className="size-12 rounded-2xl bg-emerald-50 text-[#0BBF5C] flex items-center justify-center shrink-0 border border-emerald-200">
            <TrendingUp className="size-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t("Platform Net Revenue")}
            </p>
            <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-0.5">
              {fmtFCFA(summary?.totalPlatformRevenue)}
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">{t("Platform Commission")}</p>
          </div>
        </div>

        {/* Ride Commission */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs flex items-center gap-4 hover:border-gray-300 transition-all">
          <div className="size-12 rounded-2xl bg-gray-900 text-white flex items-center justify-center shrink-0 shadow-xs">
            <CarFront className="size-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t("Ride Commissions")}{rideRule?.percentage != null ? ` (${rideRule.percentage}%)` : ""}
            </p>
            <p className="text-xl sm:text-2xl font-black text-gray-900 mt-0.5">
              {fmtFCFA(summary?.rideCommission)}
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {rideRule?.percentage != null ? `${100 - rideRule.percentage}% ` : ""}{t("Paid to Ride Drivers")}
            </p>
          </div>
        </div>

        {/* Food Delivery Commission */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs flex items-center gap-4 hover:border-gray-300 transition-all">
          <div className="size-12 rounded-2xl bg-gray-100 text-gray-900 flex items-center justify-center shrink-0 border border-gray-200">
            <Bike className="size-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t("Food Delivery Cut")} ({foodDeliveryRule?.percentage ?? 50}%)
            </p>
            <p className="text-xl sm:text-2xl font-black text-gray-900 mt-0.5">
              {fmtFCFA(summary?.foodDeliveryCommission)}
            </p>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {100 - (foodDeliveryRule?.percentage ?? 50)}% {t("Paid to Delivery Drivers")}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-gray-200 gap-6">
        <button
          onClick={() => setActiveTab("rules")}
          className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "rules"
              ? "border-[#0BBF5C] text-[#0BBF5C]"
              : "border-transparent text-gray-500 hover:text-gray-900"
          }`}
        >
          <Percent className="size-4" /> {t("Commission Rules & Policies")}
        </button>
        <button
          onClick={() => setActiveTab("transactions")}
          className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "transactions"
              ? "border-[#0BBF5C] text-[#0BBF5C]"
              : "border-transparent text-gray-500 hover:text-gray-900"
          }`}
        >
          <Receipt className="size-4" /> {t("Commission Transactions Audit")} ({totalTx})
        </button>
        <button
          onClick={() => setActiveTab("settlements")}
          className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeTab === "settlements"
              ? "border-[#0BBF5C] text-[#0BBF5C]"
              : "border-transparent text-gray-500 hover:text-gray-900"
          }`}
        >
          <Wallet className="size-4" /> {t("Payout Settlements")} ({totalSettlements})
        </button>
      </div>

      {/* TAB 1: RULES CONFIGURATION */}
      {activeTab === "rules" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Rule 1: Ride Services */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-gray-900 text-white border border-gray-900 shadow-xs">
                    <CarFront className="size-5" />
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                    {rideRule?.status?.toUpperCase() || "ACTIVE"}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900">{t("Ride Services / VTC")}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {t("Passenger ride-hailing trips, cab bookings, and private transfers.")}
                </p>

                <div className="mt-5 space-y-3 bg-gray-50/70 p-4 rounded-xl border border-gray-100 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Navio Platform Commission:")}</span>
                    <span className="text-sm font-extrabold text-gray-900">
                      {rideRule?.percentage != null ? `${rideRule.percentage}%` : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Driver Share:")}</span>
                    <span className="text-sm font-extrabold text-[#0BBF5C]">
                      {rideRule?.percentage != null ? `${100 - rideRule.percentage}%` : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Driver Tips:")}</span>
                    <span className="font-bold text-gray-800">{t("100% to Driver")}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Min Wallet Balance:")}</span>
                    <span className="font-bold text-gray-800">
                      {rideRule?.minWalletBalance
                        ? `${Number(rideRule.minWalletBalance).toLocaleString()} FCFA`
                        : t("None (0 FCFA)")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Applies To:")}</span>
                    <span className="font-mono text-gray-700">{t("Base Fare + Distance")}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[11px] text-gray-400">{t("Global Baseline Rule")}</span>
                <button
                  onClick={() => openEditModal(rideRule || { serviceType: "ride", percentage: 0 })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-50 hover:text-black transition-colors cursor-pointer shadow-2xs"
                >
                  <Edit3 className="size-3.5" /> {t("Edit Rule")}
                </button>
              </div>
            </div>

            {/* Rule 2: Food Delivery */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0BBF5C] border border-emerald-200">
                    <Bike className="size-5" />
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                    {foodDeliveryRule?.status?.toUpperCase() || "ACTIVE"}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900">{t("Food Delivery Partners")}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {t("Restaurant food delivery riders fulfill delivery orders.")}
                </p>

                <div className="mt-5 space-y-3 bg-gray-50/70 p-4 rounded-xl border border-gray-100 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Navio Platform Commission:")}</span>
                    <span className="text-sm font-extrabold text-gray-900">
                      {foodDeliveryRule?.percentage ?? 50}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Driver Share:")}</span>
                    <span className="text-sm font-extrabold text-[#0BBF5C]">
                      {100 - (foodDeliveryRule?.percentage ?? 50)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Delivery Fee Split:")}</span>
                    <span className="text-sm font-extrabold text-gray-900">
                      {100 - (foodDeliveryRule?.percentage ?? 50)}% {t("Driver")} / {foodDeliveryRule?.percentage ?? 50}% {t("Navio")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Customer Tips:")}</span>
                    <span className="font-bold text-gray-800">{t("100% to Driver")}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Applies To:")}</span>
                    <span className="font-mono text-gray-700">{t("Delivery Distance Price")}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Navio Service Fee")}:</span>
                    <span className="text-sm font-extrabold text-gray-900">
                      {foodDeliveryRule?.serviceFee ?? 0} FCFA
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[11px] text-gray-400">{t("Global Baseline Rule")}</span>
                <button
                  onClick={() => openEditModal(foodDeliveryRule || { serviceType: "food_delivery", percentage: 50, serviceFee: 0 })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-50 hover:text-black transition-colors cursor-pointer shadow-2xs"
                >
                  <Edit3 className="size-3.5" /> {t("Edit Rule")}
                </button>
              </div>
            </div>

            {/* Rule 3: Food Restaurant */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-[#0BBF5C] border border-emerald-100">
                    <Store className="size-5" />
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                    {restaurantRule?.status?.toUpperCase() || "ACTIVE"}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900">{t("Food Restaurants & Sellers")}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {t("Commission charged on restaurant food items and menu pricing.")}
                </p>

                <div className="mt-5 space-y-3 bg-gray-50/70 p-4 rounded-xl border border-gray-100 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Platform Commission:")}</span>
                    <span className="text-sm font-extrabold text-emerald-700">
                      {restaurantRule?.percentage ?? 0}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Restaurant Share:")}</span>
                    <span className="text-sm font-extrabold text-gray-900">
                      {100 - (restaurantRule?.percentage ?? 0)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Discounts Funded By:")}</span>
                    <span className="font-bold text-gray-800">{t("Platform / Coupon")}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">{t("Applies To:")}</span>
                    <span className="font-mono text-gray-700">{t("Food Subtotal")}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
                <span className="text-[11px] text-gray-400">{t("Global Baseline Rule")}</span>
                <button
                  onClick={() => openEditModal(restaurantRule || { serviceType: "food_restaurant", percentage: 0 })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-50 hover:text-black transition-colors cursor-pointer shadow-2xs"
                >
                  <Edit3 className="size-3.5" /> {t("Edit Rule")}
                </button>
              </div>
            </div>
          </div>

          {/* Provider Specific Overrides Section */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">{t("Provider-Specific Commission Overrides")}</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {t("Custom commission rates configured for specific restaurant partners or driver fleets.")}
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => {
                  setIsCreateModalOpen(true);
                  fetchProviders(createForm.serviceType);
                }}
              >
                {t("Add Provider Override")}
              </Button>
            </div>

            <DataTable
              columns={[
                { key: "provider", label: t("Provider") },
                { key: "service", label: t("Service") },
                { key: "percentage", label: t("Commission %") },
                { key: "status", label: t("Status") },
                { key: "actions", label: t("Actions"), align: "right" },
              ]}
              data={providerOverrides}
              empty={providerOverrides.length === 0}
              emptyMessage={t("No provider-specific overrides configured.")}
              emptyDescription={t("All drivers and restaurants follow the global baseline rules above.")}
              renderRow={(ov) => (
                <tr key={ov._id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="py-3 px-5">
                    <div className="font-bold text-gray-900">
                      {ov.providerId?.store_name || ov.providerId?.username || ov.providerId?.name || "Provider"}
                    </div>
                    {ov.providerId?.phone && (
                      <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                        {ov.providerId.phone}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-5">
                    <span className="font-semibold text-[10px] px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 uppercase">
                      {ov.serviceType}
                    </span>
                  </td>
                  <td className="py-3 px-5 font-bold text-emerald-700">{ov.percentage}%</td>
                  <td className="py-3 px-5">
                    <StatusBadge status={ov.status?.toUpperCase() || "ACTIVE"} />
                  </td>
                  <td className="py-3 px-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEditModal(ov)}
                        className="p-1 rounded-md text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
                        title={t("Edit override rate")}
                      >
                        <Edit3 className="size-3.5" />
                      </button>
                      <button
                        onClick={() => handleToggleRule(ov._id)}
                        className="text-xs font-semibold text-gray-700 hover:text-[#0BBF5C] hover:underline cursor-pointer px-1.5 py-0.5"
                      >
                        {ov.status === "active" ? t("Deactivate") : t("Activate")}
                      </button>
                      <button
                        onClick={() => handleDeleteRule(ov._id)}
                        className="p-1 rounded-md text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        title={t("Delete override")}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            />
          </div>
        </div>
      )}

      {/* TAB 2: TRANSACTIONS AUDIT */}
      {activeTab === "transactions" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
            <div className="w-full sm:w-72">
              <SearchInput
                value={searchTx}
                onChange={(e) => setSearchTx(e.target.value)}
                onClear={() => {
                  setSearchTx("");
                  fetchTransactions(0, txLimit);
                }}
                placeholder={t("Search order # or reference...")}
                onKeyDown={(e) => e.key === "Enter" && fetchTransactions(0, txLimit)}
              />
            </div>

            <div className="w-full sm:w-64">
              <SelectInput
                value={selectedTxType}
                onChange={(e) => {
                  setSelectedTxType(e.target.value);
                  fetchTransactions(0, txLimit);
                }}
                options={[
                  { value: "ALL", label: t("All Services") },
                  {
                    value: "ride",
                    label: `${t("Ride Services")}${rideRule?.percentage != null ? ` (${rideRule.percentage}%)` : ""}`,
                  },
                  {
                    value: "food_delivery",
                    label: `${t("Food Delivery")} (${foodDeliveryRule?.percentage ?? 50}%)`,
                  },
                ]}
              />
            </div>
          </div>

          {/* Transactions Table Card using reusable DataTable */}
          <DataTable
            columns={[
              { key: "order", label: t("Order / Trip") },
              { key: "service", label: t("Service Type") },
              { key: "paid", label: t("Customer Paid") },
              { key: "commission", label: t("Platform Cut") },
              { key: "net", label: t("Provider Net") },
              { key: "tips", label: t("Tips") },
              { key: "date", label: t("Date") },
            ]}
            data={safeTransactions}
            loading={loading}
            loadingMessage={t("Loading audit records...")}
            empty={safeTransactions.length === 0}
            emptyMessage={t("No commission transactions found yet.")}
            renderRow={(tx) => {
              const b = tx.breakdown || {};
              const isRide = tx.transactionType === "ride";
              return (
                <tr key={tx._id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-gray-900 font-mono">
                    {tx.orderNumber}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-bold text-[10px] ${
                        isRide
                          ? "bg-gray-100 text-gray-900 border border-gray-200"
                          : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      {isRide ? <CarFront className="size-3" /> : <Bike className="size-3" />}
                      {isRide
                        ? (tx.commissionSnapshot?.percentage ? `${t("Ride")} (${tx.commissionSnapshot.percentage}%)` : t("Ride"))
                        : (tx.commissionSnapshot?.percentage ? `${t("Delivery")} (${tx.commissionSnapshot.percentage}%)` : t("Delivery"))}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-bold text-gray-900">
                    {fmtFCFA(b.grossCustomerPaid)}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-emerald-700">
                    {fmtFCFA(b.platformCommission)}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-gray-800">
                    {fmtFCFA(b.providerBaseEarning)}
                  </td>
                  <td className="px-5 py-3.5 text-emerald-600 font-semibold">
                    {b.tipAmount ? `+${fmtFCFA(b.tipAmount)}` : "—"}
                  </td>
                  <td className="px-5 py-3.5 text-gray-400 text-[11px]">
                    {tx.finalizedAt ? new Date(tx.finalizedAt).toLocaleDateString() : "—"}
                  </td>
                </tr>
              );
            }}
            pagination={
              totalTx > 0
                ? {
                    currentPage: txPage + 1,
                    totalPages: Math.ceil(totalTx / txLimit) || 1,
                    totalItems: totalTx,
                    pageSize: txLimit,
                    onPageChange: (page) => {
                      const p = page - 1;
                      setTxPage(p);
                      fetchTransactions(p, txLimit);
                    },
                  }
                : null
            }
          />
        </div>
      )}

      {/* TAB 3: SETTLEMENTS & PAYOUTS */}
      {activeTab === "settlements" && (
        <div className="space-y-5">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-gray-500">{t("Total Payout Volume")}</span>
              <p className="text-xl font-extrabold text-emerald-700 mt-1">
                {fmtFCFA(totalDisbursedAmount)}
              </p>
              <span className="text-[11px] text-gray-400">{t("Successfully disbursed to date")}</span>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-gray-500">{t("Total Disbursements")}</span>
              <p className="text-xl font-extrabold text-gray-900 mt-1">
                {totalSettlements}
              </p>
              <span className="text-[11px] text-gray-400">{t("Processed payout records")}</span>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
              <span className="text-xs font-semibold text-gray-500">{t("Payment Rails")}</span>
              <p className="text-xl font-extrabold text-gray-900 mt-1">
                Orange Money / MTN MoMo
              </p>
              <span className="text-[11px] text-gray-400">{t("Cameroon Mobile Rails")}</span>
            </div>
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/60 to-white p-5 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-amber-900">{t("MTN MoMo Live Float")}</span>
                </div>
                <button
                  type="button"
                  onClick={fetchMomoBalance}
                  disabled={loadingMomoBalance}
                  title={t("Refresh MoMo Balance")}
                  className="p-1 rounded-lg text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`size-3.5 ${loadingMomoBalance ? "animate-spin" : ""}`} />
                </button>
              </div>
              <p className="text-xl font-extrabold text-amber-950 mt-1 font-mono">
                {momoBalance !== null ? `${Number(momoBalance).toLocaleString("fr-FR")} FCFA` : "— FCFA"}
              </p>
              <span className="text-[11px] font-medium text-amber-700/90">
                {t("Moala Merchant Account")}
              </span>
            </div>
          </div>

          {/* Filters Bar with Reusable Inputs */}
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-xs">
            <div className="w-full md:w-72">
              <SearchInput
                value={searchSettlement}
                onChange={(e) => setSearchSettlement(e.target.value)}
                onClear={() => {
                  setSearchSettlement("");
                  setSettlementPage(0);
                  fetchSettlements(0, selectedSettlementType, selectedSettlementStatus, "");
                }}
                placeholder={t("Search settlement #, provider...")}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setSettlementPage(0);
                    fetchSettlements(0, selectedSettlementType, selectedSettlementStatus, e.target.value);
                  }
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="w-full sm:w-56">
                <SelectInput
                  value={selectedSettlementType}
                  onChange={(e) => {
                    setSelectedSettlementType(e.target.value);
                    setSettlementPage(0);
                    fetchSettlements(0, e.target.value, selectedSettlementStatus, searchSettlement);
                  }}
                  options={[
                    { value: "ALL", label: t("All Provider Types") },
                    { value: "RIDEDRIVER", label: t("Ride Drivers (RIDEDRIVER)") },
                    { value: "DELIVERYRIDER", label: t("Food Drivers (DELIVERYRIDER)") },
                    { value: "FOOD_SELLER", label: t("Restaurants (FOOD_SELLER)") },
                  ]}
                />
              </div>

              <div className="w-full sm:w-44">
                <SelectInput
                  value={selectedSettlementStatus}
                  onChange={(e) => {
                    setSelectedSettlementStatus(e.target.value);
                    setSettlementPage(0);
                    fetchSettlements(0, selectedSettlementType, e.target.value, searchSettlement);
                  }}
                  options={[
                    { value: "ALL", label: t("All Statuses") },
                    { value: "paid", label: t("Paid") },
                    { value: "pending", label: t("Pending") },
                    { value: "failed", label: t("Failed") },
                  ]}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setSettlementPage(0);
                  fetchSettlements(0, selectedSettlementType, selectedSettlementStatus, searchSettlement);
                }}
                className="p-2 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer shadow-2xs"
                title={t("Refresh settlements")}
              >
                <RefreshCw className="size-4" />
              </button>
            </div>
          </div>

          <DataTable
            columns={[
              { key: "settlementNumber", label: t("Settlement ID") },
              { key: "provider", label: t("Provider") },
              { key: "role", label: t("Role") },
              { key: "amount", label: t("Disbursed Amount") },
              { key: "rail", label: t("Payment Rail") },
              { key: "status", label: t("Status") },
              { key: "date", label: t("Date Paid") },
            ]}
            data={safeSettlements}
            empty={safeSettlements.length === 0}
            emptyMessage={t("No payout settlements recorded yet.")}
            emptyDescription={t("Approved driver withdrawals will appear here.")}
            renderRow={(st) => (
              <tr key={st._id} className="hover:bg-gray-50/60 transition-colors">
                <td className="px-5 py-3.5 font-bold font-mono text-gray-900">
                  {st.settlementNumber}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-gray-900">
                    {st.providerId?.store_name || st.providerId?.username || st.providerId?.name || t("Provider")}
                  </div>
                  {st.providerId?.phone && (
                    <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                      {st.providerId.phone}
                    </div>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <span className="font-bold text-[10px] px-2 py-0.5 rounded-md bg-gray-100 text-gray-800">
                    {st.providerType}
                  </span>
                </td>
                <td className="px-5 py-3.5 font-bold text-emerald-700 text-sm">
                  {fmtFCFA(st.amount)}
                </td>
                <td className="px-5 py-3.5 font-medium text-gray-700">
                  {st.paymentMethod || "ORANGE_MONEY"}
                </td>
                <td className="px-5 py-3.5">
                  <StatusBadge status={st.status?.toUpperCase() || "PAID"} />
                </td>
                <td className="px-5 py-3.5 text-gray-400 text-[11px]">
                  {st.paidAt ? new Date(st.paidAt).toLocaleDateString() : "—"}
                </td>
              </tr>
            )}
            pagination={
              totalSettlements > 0
                ? {
                    currentPage: settlementPage + 1,
                    totalPages: Math.ceil(totalSettlements / 15) || 1,
                    totalItems: totalSettlements,
                    pageSize: 15,
                    onPageChange: (page) => {
                      const p = page - 1;
                      setSettlementPage(p);
                      fetchSettlements(p);
                    },
                  }
                : null
            }
          />
        </div>
      )}

      {/* EDIT COMMISSION RULE MODAL */}
      {editingRule && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  {t("Edit Commission Rule")} ({editingRule.serviceType?.toUpperCase()})
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {t("Adjust the commission percentage for this service vertical.")}
                </p>
              </div>
              <button
                onClick={() => setEditingRule(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRule} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  {t("Platform Commission (%)")}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={editForm.percentage}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, percentage: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#0BBF5C]"
                    required
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                    %
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">
                  {editingRule.serviceType === "food_delivery"
                    ? t("Default baseline: 50% for Food Delivery riders.")
                    : editingRule.serviceType === "food_restaurant"
                    ? t("Default baseline: 0% for Restaurants.")
                    : t("Default baseline: 13% for Ride drivers.")}
                </p>
              </div>

              {editingRule.serviceType === "food_delivery" && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    {t("Navio Service Fee (FCFA)")}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={editForm.serviceFee}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, serviceFee: e.target.value }))
                      }
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#0BBF5C]"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                      FCFA
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    {t("Platform service fee charged per food order (set 0 to disable).")}
                  </p>
                </div>
              )}

              {editingRule.serviceType === "ride" && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    {t("Minimum Wallet Balance to Accept Rides (FCFA)")}
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={editForm.minWalletBalance}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, minWalletBalance: e.target.value }))
                      }
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#0BBF5C]"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                      FCFA
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">
                    {t("Drivers must have at least this balance (plus 13% ride commission) to accept rides.")}
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-4 border-t border-gray-100">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setEditingRule(null)}
                >
                  {t("Cancel")}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  loading={savingRule}
                >
                  {t("Save Commission Rule")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE PROVIDER OVERRIDE MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-2xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  {t("New Provider Commission Override")}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  {t("Set a tailored commission rate for a specific restaurant partner or driver fleet.")}
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateOverride} className="space-y-4">
              <div>
                <SelectInput
                  label={t("Service Vertical")}
                  value={createForm.serviceType}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setCreateForm((p) => ({ ...p, serviceType: nextVal, providerId: "" }));
                    setSelectedProviderName("");
                    fetchProviders(nextVal);
                  }}
                  options={[
                    { value: "food_restaurant", label: t("Food Restaurant (FOOD_SELLER)") },
                    { value: "food_delivery", label: t("Food Delivery (DELIVERYRIDER)") },
                    { value: "ride", label: t("Ride Services (RIDEDRIVER)") },
                  ]}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                    {t("Target Provider Partner")}
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsManualIdMode((m) => !m)}
                    className="text-[11px] font-semibold text-[#0BBF5C] hover:underline cursor-pointer"
                  >
                    {isManualIdMode ? t("← Select from List") : t("Enter Raw ID Manually →")}
                  </button>
                </div>

                {isManualIdMode ? (
                  <input
                    type="text"
                    value={createForm.providerId}
                    onChange={(e) => setCreateForm((p) => ({ ...p, providerId: e.target.value }))}
                    placeholder="e.g. 64f1a2b3c4d5e6f7a8b9c0d1"
                    className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-gray-200 focus:outline-none focus:border-[#0BBF5C]"
                    required
                  />
                ) : (
                  <div className="space-y-2">
                    <SelectInput
                      value={createForm.providerId}
                      onChange={(e) => {
                        const selId = e.target.value;
                        const match = providerList.find((p) => String(p._id) === String(selId));
                        setCreateForm((p) => ({ ...p, providerId: selId }));
                        setSelectedProviderName(
                          match ? match.store_name || match.username || match.name : ""
                        );
                      }}
                      placeholder={searchingProviders ? t("Loading providers...") : t("— Choose Provider Partner —")}
                      options={providerList.map((prov) => {
                        const label = prov.store_name || prov.username || prov.name || t("Provider");
                        const sub = prov.phone ? `(${prov.phone})` : "";
                        return {
                          value: prov._id,
                          label: `${label} ${sub}`.trim(),
                        };
                      })}
                    />

                    {createForm.providerId && (
                      <p className="text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        {t("Selected ID:")} <span className="font-mono">{createForm.providerId}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  {t("Platform Commission (%)")}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={createForm.percentage}
                    onChange={(e) => setCreateForm((p) => ({ ...p, percentage: e.target.value }))}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:border-[#0BBF5C]"
                    required
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xs">
                    %
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-gray-100">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  {t("Cancel")}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  loading={creatingRule}
                >
                  {t("Create Override")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
