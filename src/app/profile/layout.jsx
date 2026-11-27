"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import LogoutButton from "@/Components/LogoutButton";
import Dashboard from "@/Components/Dashboard";
import LanguageMenu from "@/Components/LanguageMenu";
import { useLanguage } from "@/hooks/use-language";

export default function ProfileLayout({ children }) {
  const router = useRouter();
  const selectedModule = useSelector((state) => state.module.selectedModule);
  const [hasModule, setHasModule] = useState(null);
  const { t } = useLanguage();

  useEffect(() => {
    if (selectedModule?.type) {
      setHasModule(true);
      return;
    }
    try {
      const saved = localStorage.getItem("selectedModule");
      setHasModule(Boolean(saved && JSON.parse(saved)?.type));
    } catch (e) {
      setHasModule(false);
    }
  }, [selectedModule]);

  // Deciding which chrome to show — avoid a flash of the wrong layout
  if (hasModule === null) return null;

  // A module is selected → show the profile inside the full dashboard (with sidebar)
  if (hasModule) {
    return <Dashboard>{children}</Dashboard>;
  }

  // No module selected (opened straight from /modules) → standalone, no sidebar
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white/90 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 sm:gap-5">
            <img
              src="/images/adminlogo.png"
              alt="Navio"
              className="h-12 w-auto object-contain sm:h-14"
            />
            <button
              onClick={() => router.push("/modules")}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{t("Back to Modules")}</span>
            </button>
          </div>
          <div className="flex items-center gap-3">
            <LanguageMenu />
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
