"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/hooks/use-language";
import {
  Compass,
  ArrowLeft,
  LayoutDashboard,
  Store,
  Receipt,
  Settings,
  Home,
  Radio,
  Sparkles,
} from "lucide-react";

export default function Custom404() {
  const router = useRouter();
  const { t } = useLanguage();

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  };

  const quickLinks = [
    {
      title: "Dashboard Home",
      desc: "Live analytics & summary",
      icon: LayoutDashboard,
      path: "/dashboard",
      color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20 group-hover:border-emerald-500/50",
      glow: "group-hover:shadow-[0_0_20px_rgba(11,191,92,0.15)]",
    },
    {
      title: "Orders & Deliveries",
      desc: "Live orders & dispatches",
      icon: Receipt,
      path: "/dashboard/orders",
      color: "text-sky-400 bg-sky-500/10 border-sky-500/20 group-hover:border-sky-500/50",
      glow: "group-hover:shadow-[0_0_20px_rgba(56,189,248,0.15)]",
    },
    {
      title: "Restaurants",
      desc: "Partner restaurants directory",
      icon: Store,
      path: "/dashboard/seller",
      color: "text-amber-400 bg-amber-500/10 border-amber-500/20 group-hover:border-amber-500/50",
      glow: "group-hover:shadow-[0_0_20px_rgba(251,191,36,0.15)]",
    },
    {
      title: "Settings & Pricing",
      desc: "Tax rates & delivery fee rules",
      icon: Settings,
      path: "/dashboard/Tax",
      color: "text-purple-400 bg-purple-500/10 border-purple-500/20 group-hover:border-purple-500/50",
      glow: "group-hover:shadow-[0_0_20px_rgba(192,132,252,0.15)]",
    },
  ];

  return (
    <div translate="no" className="relative min-h-screen bg-[#070D10] text-white flex flex-col justify-between overflow-hidden selection:bg-[#0BBF5C]/30 selection:text-[#0BBF5C]">
      {/* Background Radial Glow & Futuristic Tech Grid */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(11,191,92,0.18)_0%,rgba(7,13,16,0)_65%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#16382a_1px,transparent_1px)] [background-size:28px_28px] opacity-40 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_35%,#000_60%,transparent_100%)]" />

      {/* Ambient decorative glowing spots */}
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-96 w-[600px] rounded-full bg-[#0BBF5C]/12 blur-[140px]" />
      <div className="pointer-events-none absolute bottom-10 right-10 h-72 w-72 rounded-full bg-teal-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-10 left-10 h-72 w-72 rounded-full bg-emerald-600/8 blur-[120px]" />

      {/* Top Navigation Bar */}
      <header className="relative z-20 border-b border-white/[0.08] bg-[#070D10]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3 group">
            {/* Navio Logo */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/adminlogo.png"
              alt="Navio"
              className="h-8 w-auto object-contain transition-transform group-hover:scale-105"
            />
            <div className="hidden sm:flex items-center gap-2 border-l border-white/10 pl-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0BBF5C] animate-ping" />
                {t("Operations Console")}
              </span>
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-gray-200 backdrop-blur-md transition-all hover:bg-white/[0.08] hover:border-emerald-500/40 hover:text-white shadow-sm"
          >
            <Home className="h-3.5 w-3.5 text-[#0BBF5C]" />
            {t("Dashboard")}
          </Link>
        </div>
      </header>

      {/* Main Content Hero */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="w-full max-w-2xl text-center space-y-8">

          {/* Holographic Radar / Beacon Pin Illustration */}
          <div className="relative inline-flex items-center justify-center">
            {/* Outer Rotating Radar Ring */}
            <div className="absolute -inset-6 rounded-full border border-dashed border-emerald-500/20 animate-[spin_24s_linear_infinite]" />

            {/* Outer Pulse Wave */}
            <div className="absolute -inset-3 rounded-full bg-[#0BBF5C]/15 blur-lg animate-pulse" />

            {/* Glowing Beacon Core */}
            <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-emerald-500/30 bg-gradient-to-b from-[#0F261E] to-[#081813] shadow-[0_0_35px_rgba(11,191,92,0.35)]">
              <div className="absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_50%_0%,rgba(11,191,92,0.4),transparent_70%)]" />
              <Compass className="h-12 w-12 text-[#00D26A] drop-shadow-[0_0_15px_rgba(0,210,106,0.8)] animate-[spin_30s_linear_infinite]" />
            </div>

            {/* Signal Indicator Dot */}
            <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#070D10] border border-emerald-500/40">
              <span className="h-2.5 w-2.5 rounded-full bg-[#00D26A] animate-ping" />
            </span>
          </div>

          {/* Heading & Dimensional 404 */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-950/50 px-3.5 py-1 text-xs font-bold text-emerald-300 shadow-sm">
              <Radio className="h-3 w-3 text-[#00D26A] animate-pulse" />
              <span>{t("OUT OF BOUNDS • ROUTE NOT FOUND")}</span>
            </div>

            <div className="relative">
              <h1 className="text-8xl sm:text-9xl font-black tracking-tighter bg-gradient-to-b from-white via-emerald-100 to-[#0BBF5C]/80 bg-clip-text text-transparent select-none drop-shadow-[0_15px_35px_rgba(11,191,92,0.25)]">
                404
              </h1>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {t("You've Gone Off the Grid")}
            </h2>

            <p className="max-w-md mx-auto text-sm sm:text-base text-gray-400 leading-relaxed">
              {t("The page you are looking for does not exist, was moved, or the URL endpoint is invalid in the Navio portal.")}
            </p>
          </div>

          {/* Action CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={handleGoBack}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-gray-200 backdrop-blur-md transition-all hover:bg-white/[0.09] hover:border-white/25 hover:text-white active:scale-95 shadow-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("Go Back")}
            </button>

            <Link
              href="/dashboard"
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#0BBF5C] to-[#00D26A] px-6 py-3 text-sm font-bold text-[#061811] shadow-[0_0_25px_rgba(11,191,92,0.45)] transition-all hover:shadow-[0_0_35px_rgba(11,191,92,0.65)] hover:scale-[1.02] active:scale-95"
            >
              <LayoutDashboard className="h-4 w-4 text-[#061811]" />
              {t("Return to Dashboard")}
            </Link>
          </div>

          {/* Direct Navigation Glass Cards */}
          <div className="pt-8 border-t border-white/[0.08]">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center justify-center gap-2">
              <Sparkles className="h-3 w-3 text-[#0BBF5C]" />
              {t("Direct Quick Navigation")}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-left">
              {quickLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`group rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 backdrop-blur-sm transition-all duration-300 hover:bg-white/[0.06] hover:border-emerald-500/40 hover:-translate-y-1 ${item.glow}`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border ${item.color} mb-3 transition-transform group-hover:scale-110`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="text-xs font-bold text-white group-hover:text-[#00D26A] transition-colors">
                      {t(item.title)}
                    </div>
                    <div className="text-[11px] text-gray-400 line-clamp-1 mt-1 font-normal">
                      {t(item.desc)}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#070D10]/90 backdrop-blur-md py-4 text-center text-xs text-gray-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#00D26A]" />
            <span>{t("NAVIO Operations Platform • System Status: All Systems Operational")}</span>
          </div>
          <span>{t("HTTP 404 • Not Found")}</span>
        </div>
      </footer>
    </div>
  );
}

