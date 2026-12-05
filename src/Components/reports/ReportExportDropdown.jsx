"use client";

import React, { useState, useRef, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  Download,
  FileSpreadsheet,
  FileText,
  FileDown,
  ChevronDown,
  Loader2,
  Car,
  Utensils,
  Percent,
  Wallet,
  Bike,
  Check,
  ShieldCheck,
} from "lucide-react";
import { toast } from "react-toastify";
import axiosInstance from "@/lib/axiosInstance";
import { useLanguage } from "@/hooks/use-language";
import { hasAdminPermission } from "@/lib/adminPermissions";

const I18N = {
  fr: {
    title: "Export Rapports NAVIO SARL",
    subtitle: "Normes OHADA & Flux HTTP sécurisé",
    officialBadge: "Officiel",
    dataDomainLabel: "Domaine de Données :",
    analysisPeriodLabel: "Période d'Analyse :",
    startDate: "Date Début :",
    endDate: "Date Fin :",
    selectFormatTitle: "Sélectionnez un Format de Téléchargement :",
    excelTitle: "Format Excel (.xlsx)",
    excelSub: "Formules, KPI & totaux OHADA",
    pdfTitle: "Rapport Officiel PDF",
    pdfSub: "En-tête NAVIO SARL & Grille KPI",
    csvTitle: "Export CSV (UTF-8 BOM)",
    csvSub: "Léger & compatible Excel",
    defaultBtnLabel: "Exporter Rapports",
    exportRides: "Exporter Courses",
    exportOrders: "Exporter Commandes",
    exportEarnings: "Exporter Revenus",
    exportCommission: "Exporter Commissions",
    dateWarning: "Veuillez sélectionner une date de début et de fin.",
    preparing: "Préparation de l'export",
    downloadSuccess: "téléchargé avec succès !",
    downloadError: "Erreur lors du téléchargement du rapport.",
    presets: {
      month: "Ce Mois",
      week: "Cette Semaine",
      today: "Aujourd'hui",
      custom: "Personnalisé",
    },
    domains: {
      earnings: {
        label: "Revenus Chauffeurs (80%)",
        desc: "Revenus, GMV et pourboires des chauffeurs",
      },
      commission: {
        label: "Commissions Plateforme (20%)",
        desc: "Prélèvements 20% & frais de service",
      },
      rides: {
        label: "Courses & Trajets VTC",
        desc: "Trajets VTC & Taxi, distances et annulations",
      },
      deliveries: {
        label: "Livraisons de Repas",
        desc: "Commandes repas, restaurants et livreurs",
      },
      moto_fees: {
        label: "Cotisations Moto (2 000 FCFA)",
        desc: "Cotisations hebdomadaires et état des accès",
      },
    },
  },
  en: {
    title: "NAVIO SARL Reports Export",
    subtitle: "OHADA Standards & Secure HTTP Stream",
    officialBadge: "Official",
    dataDomainLabel: "Data Domain:",
    analysisPeriodLabel: "Analysis Period:",
    startDate: "Start Date:",
    endDate: "End Date:",
    selectFormatTitle: "Select Download Format:",
    excelTitle: "Excel Format (.xlsx)",
    excelSub: "Formulas, KPIs & OHADA totals",
    pdfTitle: "Official PDF Report",
    pdfSub: "NAVIO SARL letterhead & KPI grid",
    csvTitle: "CSV Export (UTF-8 BOM)",
    csvSub: "Lightweight & Excel-compatible",
    defaultBtnLabel: "Export Reports",
    exportRides: "Export Rides",
    exportOrders: "Export Orders",
    exportEarnings: "Export Earnings",
    exportCommission: "Export Commissions",
    dateWarning: "Please select both a start date and an end date.",
    preparing: "Preparing export",
    downloadSuccess: "downloaded successfully!",
    downloadError: "Error while downloading the report.",
    presets: {
      month: "This Month",
      week: "This Week",
      today: "Today",
      custom: "Custom",
    },
    domains: {
      earnings: {
        label: "Driver Earnings (80%)",
        desc: "Driver revenue, GMV, and tips",
      },
      commission: {
        label: "Platform 20% Commission",
        desc: "20% platform cut & service fees",
      },
      rides: {
        label: "Ride Trips & Bookings",
        desc: "Ride & taxi trips, distance and cancellations",
      },
      deliveries: {
        label: "Food Deliveries",
        desc: "Food orders, restaurants and couriers",
      },
      moto_fees: {
        label: "Weekly Moto Fee (2,000 FCFA)",
        desc: "Weekly platform access fee collections",
      },
    },
  },
};

const DOMAIN_ICONS = {
  earnings: Wallet,
  commission: Percent,
  rides: Car,
  deliveries: Utensils,
  moto_fees: Bike,
};

const PRESET_KEYS = ["month", "week", "today", "custom"];
const DOMAIN_KEYS = ["earnings", "commission", "rides", "deliveries", "moto_fees"];

export default function ReportExportDropdown({
  domain = "all",
  label,
  className = "",
  size = "md",
}) {
  const { lang, t } = useLanguage();
  const profile = useSelector((state) => state.user?.profile);
  const canExport = hasAdminPermission(profile, "reports:export");
  const isFr = String(lang).toLowerCase().startsWith("fr") || String(lang).toLowerCase() === "fn";
  const txt = isFr ? I18N.fr : I18N.en;

  const [isOpen, setIsOpen] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState(
    domain === "all" ? "rides" : domain
  );
  const [preset, setPreset] = useState("month");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [downloadingFormat, setDownloadingFormat] = useState(null);

  const dropdownRef = useRef(null);

  // Sync prop changes
  useEffect(() => {
    if (domain !== "all") {
      setSelectedDomain(domain);
    }
  }, [domain]);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleDownload = async (format) => {
    if (!canExport || downloadingFormat) return;

    if (preset === "custom" && (!startDate || !endDate)) {
      toast.warning(txt.dateWarning);
      return;
    }

    try {
      setDownloadingFormat(format);
      toast.info(`${txt.preparing} ${format.toUpperCase()}...`);

      const params = {
        domain: selectedDomain,
        format,
        preset,
        lang: isFr ? "fr" : "en",
      };

      if (preset === "custom") {
        params.startDate = startDate;
        params.endDate = endDate;
      }

      const response = await axiosInstance.get("/admin/reports/export", {
        params,
        responseType: "blob",
      });

      // Extract filename from header or build a fallback
      let filename = `NAVIO_${selectedDomain}_${new Date().toISOString().substring(0, 10)}.${format}`;
      const disposition = response.headers["content-disposition"];
      if (disposition && disposition.indexOf("filename=") !== -1) {
        const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(disposition);
        if (matches != null && matches[1]) {
          filename = matches[1].replace(/['"]/g, "");
        }
      }

      // Trigger browser download via Blob
      const blob = new Blob([response.data], {
        type: response.headers["content-type"] || "application/octet-stream",
      });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);

      toast.success(`${format.toUpperCase()} ${txt.downloadSuccess}`);
      setIsOpen(false);
    } catch (err) {
      console.error("Export error:", err);
      toast.error(
        err.response?.data?.message || err.message || txt.downloadError
      );
    } finally {
      setDownloadingFormat(null);
    }
  };

  // Resolve trigger button label dynamically
  const resolvedLabel = label
    ? t(label)
    : domain === "rides"
    ? txt.exportRides
    : domain === "deliveries"
    ? txt.exportOrders
    : domain === "earnings"
    ? txt.exportEarnings
    : domain === "commission"
    ? txt.exportCommission
    : txt.defaultBtnLabel;

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={!canExport || !!downloadingFormat}
        title={!canExport ? (isFr ? "Export non autorisé" : "Export not allowed") : undefined}
        className={`inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white font-semibold text-gray-800 shadow-xs transition-all hover:bg-gray-50 hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/30 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
          size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"
        }`}
      >
        {downloadingFormat ? (
          <Loader2 className="h-4 w-4 animate-spin text-[#0BBF5C]" />
        ) : (
          <FileDown className="h-4 w-4 text-[#0BBF5C]" />
        )}
        <span>{resolvedLabel}</span>
        <ChevronDown
          className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && canExport && (
        <div className="absolute right-0 mt-2 w-84 sm:w-96 rounded-2xl border border-gray-200 bg-white p-4 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h4 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4 text-[#0BBF5C]" />
                {txt.title}
              </h4>
              <p className="text-xs text-gray-500">
                {txt.subtitle}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="h-3 w-3" /> {txt.officialBadge}
            </span>
          </div>

          {/* Domain Selection (if all domains accessible) */}
          {domain === "all" && (
            <div className="mt-3">
              <label className="text-xs font-semibold text-gray-700 block mb-1.5">
                {txt.dataDomainLabel}
              </label>
              <div className="grid grid-cols-1 gap-1 max-h-36 overflow-y-auto pr-1">
                {DOMAIN_KEYS.map((key) => {
                  const Icon = DOMAIN_ICONS[key] || Wallet;
                  const item = txt.domains[key] || {};
                  const isSelected = selectedDomain === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedDomain(key)}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-emerald-50 text-emerald-900 font-semibold border border-emerald-200"
                          : "text-gray-700 hover:bg-gray-50 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon
                          className={`h-3.5 w-3.5 ${
                            isSelected ? "text-[#0BBF5C]" : "text-gray-400"
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                      {isSelected && <Check className="h-3 w-3 text-[#0BBF5C]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Preset Buttons */}
          <div className="mt-3">
            <label className="text-xs font-semibold text-gray-700 block mb-1.5">
              {txt.analysisPeriodLabel}
            </label>
            <div className="grid grid-cols-4 gap-1">
              {PRESET_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPreset(key)}
                  className={`py-1.5 px-2 text-xs font-medium rounded-lg text-center transition-all cursor-pointer ${
                    preset === key
                      ? "bg-gray-900 text-white shadow-xs font-semibold"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {txt.presets[key]}
                </button>
              ))}
            </div>

            {/* Custom Date Pickers */}
            {preset === "custom" && (
              <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-gray-100">
                <div>
                  <label className="text-[11px] font-medium text-gray-500 block mb-0.5">
                    {txt.startDate}
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-xs px-2 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0BBF5C]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-gray-500 block mb-0.5">
                    {txt.endDate}
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-xs px-2 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0BBF5C]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Formats Action Buttons */}
          <div className="mt-4 pt-3 border-t border-gray-100 space-y-2">
            <span className="text-xs font-semibold text-gray-700 block">
              {txt.selectFormatTitle}
            </span>

            {/* 1. Excel Button */}
            <button
              type="button"
              onClick={() => handleDownload("xlsx")}
              disabled={!!downloadingFormat}
              className="w-full flex items-center justify-between p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/70 text-left transition-colors group cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-600 text-white shadow-xs">
                  {downloadingFormat === "xlsx" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-950">
                    {txt.excelTitle}
                  </div>
                  <div className="text-[11px] text-emerald-700">
                    {txt.excelSub}
                  </div>
                </div>
              </div>
              <Download className="h-4 w-4 text-emerald-600 group-hover:translate-y-0.5 transition-transform" />
            </button>

            {/* 2. PDF Button */}
            <button
              type="button"
              onClick={() => handleDownload("pdf")}
              disabled={!!downloadingFormat}
              className="w-full flex items-center justify-between p-2.5 rounded-xl border border-rose-200 bg-rose-50/50 hover:bg-rose-100/70 text-left transition-colors group cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-rose-600 text-white shadow-xs">
                  {downloadingFormat === "pdf" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-rose-950">
                    {txt.pdfTitle}
                  </div>
                  <div className="text-[11px] text-rose-700">
                    {txt.pdfSub}
                  </div>
                </div>
              </div>
              <Download className="h-4 w-4 text-rose-600 group-hover:translate-y-0.5 transition-transform" />
            </button>

            {/* 3. CSV Button */}
            <button
              type="button"
              onClick={() => handleDownload("csv")}
              disabled={!!downloadingFormat}
              className="w-full flex items-center justify-between p-2.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-left transition-colors group cursor-pointer disabled:opacity-50"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-gray-700 text-white shadow-xs">
                  {downloadingFormat === "csv" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-gray-900">
                    {txt.csvTitle}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    {txt.csvSub}
                  </div>
                </div>
              </div>
              <Download className="h-4 w-4 text-gray-600 group-hover:translate-y-0.5 transition-transform" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
