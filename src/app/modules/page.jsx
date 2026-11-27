"use client";

import { setSelectedModule } from "@/redux/slices/moduleSlice";
import {
  ArrowRight,
  Car,
  UtensilsCrossed,
  Clock,
  CheckCircle2,
  Users,
  ShoppingBag,
  Sparkles,
  Compass,
  MapPin,
  Wallet,
  Bike,
  Store,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import LogoutButton from "@/Components/LogoutButton";
import LanguageMenu from "@/Components/LanguageMenu";
import { useLanguage } from "@/hooks/use-language";
import { apiCall } from "@/lib/apiCall";

const fmtCount = (n) => Number(n || 0).toLocaleString();

const MODULES = [
  {
    title: "Rides Booking",
    subtitle: "Mobility & Fleet Dispatch",
    href: "/dashboard",
    type: "ride",
    icon: Car,
    accentBorder: "bg-[#0BBF5C]",
    iconWrapper: "bg-emerald-50 text-[#0BBF5C] border-emerald-100",
    badge: {
      label: "Live Dispatch",
      dotClass: "bg-[#0BBF5C]",
      bgClass: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
    },
    description:
      "Track live driver fleet, incoming passenger requests, trip tariffs, vehicle tiers, driver payouts, and automated smart dispatch.",
    getMetrics: (d) => [
      {
        label: "Total Rides",
        value: d?.totalOrders ?? "—",
        icon: Car,
      },
      {
        label: "Pending",
        value: d?.pendingRides ?? "—",
        icon: Clock,
      },
      {
        label: "Completed",
        value: d?.completedRides ?? "—",
        icon: CheckCircle2,
      },
    ],
    features: [
      { label: "Fleet Telemetry", icon: Compass },
      { label: "Dispatch Map", icon: MapPin },
      { label: "Driver Settlements", icon: Wallet },
      { label: "Fares & Tariffs", icon: ShieldCheck },
    ],
    cta: "Open Rides Console",
  },
  {
    title: "Food Delivery",
    subtitle: "Restaurants & Courier Logistics",
    href: "/dashboard/food",
    type: "food",
    icon: UtensilsCrossed,
    accentBorder: "bg-amber-500",
    iconWrapper: "bg-amber-50 text-amber-600 border-amber-100",
    badge: {
      label: "Live Operations",
      dotClass: "bg-amber-500",
      bgClass: "bg-amber-50 text-amber-800 border-amber-200/80",
    },
    description:
      "Manage partner restaurants, live food orders, delivery couriers, dynamic delivery zones, menus, and customer promotions.",
    getMetrics: (d) => [
      {
        label: "Total Orders",
        value: d?.totalOrders ?? "—",
        icon: ShoppingBag,
      },
      {
        label: "Customers",
        value: d?.totalUsers ?? "—",
        icon: Users,
      },
      {
        label: "Restaurants",
        value: "Active",
        icon: Store,
      },
    ],
    features: [
      { label: "Kitchen Queue", icon: ShoppingBag },
      { label: "Courier Dispatch", icon: Bike },
      { label: "Menu & Categories", icon: Store },
      { label: "Coupons & Offers", icon: Sparkles },
    ],
    cta: "Open Food Console",
  },
];

function NavioLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/images/adminlogo.png"
        alt="Navio"
        className="h-10 w-auto object-contain"
      />
      <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-[11px] font-semibold text-gray-700 uppercase tracking-wider">
        Admin
      </span>
    </div>
  );
}

export default function Modules() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { t } = useLanguage();

  const { isAuthenticated } = useSelector((state) => state.user);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({});
  const [loadingModule, setLoadingModule] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/");
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    apiCall({ method: "GET", url: "/admin/profile" })
      .then((res) => setProfile(res?.data || res))
      .catch(() => {});
    MODULES.forEach((m) => {
      apiCall({ method: "GET", url: `/admin/dashboard/stats?module=${m.type}` })
        .then((res) => setStats((prev) => ({ ...prev, [m.type]: res?.data || {} })))
        .catch(() => {});
    });
  }, [isAuthenticated]);

  const handleModuleClick = (module) => {
    setLoadingModule(module.type);
    const selected = { title: module.title, href: module.href, type: module.type };
    dispatch(setSelectedModule(selected));
    if (typeof window !== "undefined") {
      localStorage.setItem("selectedModule", JSON.stringify(selected));
    }
    router.push(module.href);
  };

  if (!isAuthenticated) return null;

  const displayName = profile?.username || "Admin";
  const initials = displayName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-gray-900 selection:bg-emerald-100 selection:text-emerald-900 flex flex-col">
      {/* CLEAN TOP HEADER */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <NavioLogo />

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Admin Profile */}
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0BBF5C] text-sm font-bold text-white shadow-xs">
                {initials}
              </span>
              <div className="hidden text-left sm:block">
                <div className="text-sm font-semibold text-gray-900 leading-tight">
                  {displayName}
                </div>
                <div className="text-xs text-gray-500">
                  {profile?.email || t("Administrator")}
                </div>
              </div>
            </div>

            <span className="h-6 w-px bg-gray-200" />

            <LanguageMenu />
            <LogoutButton
              className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
              labelClassName="inline"
            />
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
        {/* HERO TITLE SECTION */}
        <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-700 border border-gray-200 shadow-2xs mb-4">
            <span className="flex h-2 w-2 rounded-full bg-[#0BBF5C]" />
            <span>{t("Workspace Switcher")}</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
            {t("Select a Module")}
          </h1>

          <p className="mt-3 text-sm sm:text-base leading-relaxed text-gray-500">
            {t(
              "Each module is its own workspace — drivers, orders, dispatch, commissions, and settings all in one place. Choose a vertical to open its dashboard."
            )}
          </p>
        </div>

        {/* WORKSPACE SELECTION CARDS */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-7 items-stretch">
          {MODULES.map((module) => {
            const s = stats[module.type] || {};
            const metrics = module.getMetrics(s);
            const Icon = module.icon;
            const isLaunching = loadingModule === module.type;

            return (
              <div
                key={module.type}
                onClick={() => handleModuleClick(module)}
                className="group relative flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-xs hover:border-gray-300 hover:shadow-md transition-all duration-200 cursor-pointer overflow-hidden"
              >
                {/* Subtle Clean Top Color Accent Bar */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 ${module.accentBorder}`}
                />

                <div>
                  {/* CARD HEADER: ICON & STATUS */}
                  <div className="flex items-center justify-between gap-4">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl border ${module.iconWrapper} transition-transform duration-200 group-hover:scale-105`}
                    >
                      <Icon className="h-6 w-6 stroke-[2.2]" />
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${module.badge.bgClass}`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${module.badge.dotClass}`}
                      />
                      {t(module.badge.label)}
                    </span>
                  </div>

                  {/* TITLE & DESCRIPTION */}
                  <div className="mt-5">
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 group-hover:text-[#0BBF5C] transition-colors">
                      {t(module.title)}
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                      {t(module.subtitle)}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-gray-600">
                      {t(module.description)}
                    </p>
                  </div>

                  {/* METRICS ROW */}
                  <div className="mt-6 grid grid-cols-3 gap-2.5 rounded-xl border border-gray-100 bg-[#F8FAFC] p-3 text-center">
                    {metrics.map((metric, idx) => (
                      <div key={idx} className="flex flex-col">
                        <span className="text-lg sm:text-xl font-bold text-gray-900 tracking-tight">
                          {metric.value === "Active"
                            ? t("Active")
                            : typeof metric.value === "number"
                            ? fmtCount(metric.value)
                            : metric.value}
                        </span>
                        <span className="text-[11px] font-medium text-gray-500 mt-0.5 truncate">
                          {t(metric.label)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* FEATURE PILLS */}
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {module.features.map((feat, idx) => {
                      const FeatIcon = feat.icon;
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-md bg-gray-50 border border-gray-200/80 px-2 py-0.5 text-xs font-medium text-gray-600"
                        >
                          <FeatIcon className="h-3 w-3 text-gray-400" />
                          <span>{t(feat.label)}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* SOLID BRAND BUTTON */}
                <div className="mt-7 pt-2">
                  <button
                    type="button"
                    disabled={isLaunching}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0BBF5C] hover:bg-[#09A650] py-3 px-4 text-sm font-semibold text-white shadow-xs transition-colors active:scale-[0.99]"
                  >
                    {isLaunching ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        <span>{t("Opening Console...")}</span>
                      </>
                    ) : (
                      <>
                        <span>{t(module.cta)}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* BOTTOM HELPER NOTE */}
        <div className="mt-10 rounded-xl border border-gray-200 bg-white p-3.5 sm:p-4 text-xs text-gray-500 flex items-center justify-center gap-2 text-center">
          <ShieldCheck className="h-4 w-4 text-[#0BBF5C] shrink-0" />
          <span>
            {t(
              "You can seamlessly switch between Rides and Food consoles anytime from the top navigation bar."
            )}
          </span>
        </div>
      </main>
    </div>
  );
}
