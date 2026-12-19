"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Menu,
  X,
  Bell,
  User,
  ChevronDown,
  Component,
  Banknote,
  Image,
  ChartBarStacked,
  Store,
  Car,
  CarFront,
  Mail,
  Newspaper,
  LayoutGrid,
  UserRound,
  Receipt,
  CreditCard,
  Wallet,
  Search,
  LogOut,
  MapPin,
  SlidersHorizontal,
  TicketPercent,
  Gift,
  Settings,
  FileText,
  Star,
  Percent,
  ShieldAlert,
  Users,
  ShieldCheck,
  Send,
  History,
  Bike,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { clearMessages } from "@/redux/slices/userSlice";
import { setSelectedModule } from "@/redux/slices/moduleSlice";
import { toast } from "react-toastify";
import Link from "next/link";
import { logoutUser, setAdminProfile } from "@/redux/userActions";
import Cookies from "js-cookie";
import { apiCall } from "@/lib/apiCall";
import LanguageMenu from "@/Components/LanguageMenu";
import { useLanguage } from "@/hooks/use-language";

export default function Dashboard({ children }) {
  const { t, lang } = useLanguage();
  const isFr = lang === "fr";
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLogoutConfirming, setIsLogoutConfirming] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const reduxProfile = useSelector((state) => state.user?.profile);
  const [profile, setProfile] = useState(() => {
    if (reduxProfile) return reduxProfile;
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("adminProfile");
        if (cached) return JSON.parse(cached);
      } catch (e) {
        // ignore
      }
    }
    return null;
  });

  const [isProfileLoading, setIsProfileLoading] = useState(() => {
    if (reduxProfile) return false;
    if (typeof window !== "undefined") {
      try {
        return !localStorage.getItem("adminProfile");
      } catch (e) {
        return true;
      }
    }
    return true;
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const notificationRef = useRef(null);
  const profileMenuRef = useRef(null);
  const searchContainerRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated, loading } = useSelector((state) => state.user);
  const selectedModule = useSelector((state) => state.module.selectedModule);

  useEffect(() => {
    if (reduxProfile && !profile) {
      setProfile(reduxProfile);
      setIsProfileLoading(false);
    }
  }, [reduxProfile, profile]);

  useEffect(() => {
    apiCall({ method: "GET", url: "/admin/profile" })
      .then((res) => {
        const data = res?.data || res;
        if (data) {
          setProfile(data);
          dispatch(setAdminProfile(data));
        }
      })
      .catch((err) => {
        console.error("Failed to load admin profile", err);
      })
      .finally(() => {
        setIsProfileLoading(false);
      });
  }, [dispatch]);

  useEffect(() => {
    // Hydrate auth from token to avoid redirect on refresh
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("accessToken") || Cookies.get("accesstoken");
      if (!token) {
        router.replace("/");
      } else {
        // Sync tokens if one is missing
        try {
          if (!localStorage.getItem("accessToken")) {
            localStorage.setItem("accessToken", token);
          }
          if (!Cookies.get("accesstoken")) {
            Cookies.set("accesstoken", token, {
              expires: 7,
              secure: true,
              sameSite: "Strict",
            });
          }
        } catch (e) {
          console.error("Error syncing auth tokens in Dashboard component:", e);
        }
      }
    }
  }, [router]);

  useEffect(() => {
    // Hydrate selected module from localStorage on first mount
    if (!selectedModule && typeof window !== "undefined") {
      const saved = localStorage.getItem("selectedModule");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.type) {
            dispatch(setSelectedModule(parsed));
          }
        } catch (e) {
          // ignore
        }
      }
    }
  }, [selectedModule, dispatch]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setShowProfileMenu(false);
      }
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target) &&
        (!mobileSearchRef.current || !mobileSearchRef.current.contains(event.target))
      ) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    setIsLogoutConfirming(true);
  };

  const confirmLogout = () => {
    setIsLogoutConfirming(false);
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("token");
      localStorage.removeItem("selectedModule");
      localStorage.removeItem("adminProfile");
      sessionStorage.clear();
      Cookies.remove("accesstoken", { path: "/" });
      Cookies.remove("accesstoken");
      Cookies.remove("token", { path: "/" });
      Cookies.remove("token");
      document.cookie = "accesstoken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    }
    dispatch(logoutUser());
    if (typeof window !== "undefined") {
      window.location.href = "/";
    } else {
      router.push("/");
    }
  };

  const handleNavigation = (path) => {
    router.push(path);
    setIsMenuOpen(false);
  };

  const pathname = usePathname();

  const isRideModule = selectedModule?.type === "ride";

  const isSuperAdmin =
    Boolean(profile?.is_super_admin) ||
    profile?.admin_role?.slug === "superadmin" ||
    profile?.admin_role?.permissions?.includes("*");

  const hasAccess = useCallback(
    (item) => {
      // While profile is not loaded, do not leak restricted menu items
      if (!profile) return false;
      if (isSuperAdmin) return true;
      if (!item.requiredPermission) return true;
      const perms = Array.isArray(profile.admin_role?.permissions)
        ? profile.admin_role.permissions
        : [];
      if (perms.includes("*")) return true;
      if (perms.includes(item.requiredPermission)) return true;
      const [mod] = item.requiredPermission.split(":");
      if (mod && perms.includes(`${mod}:*`)) return true;
      return false;
    },
    [profile, isSuperAdmin]
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("search") || "";
      setSearchQuery(q);
    }
  }, [pathname]);

  const menuItems = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: <LayoutGrid className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
    },
    {
      label: isRideModule ? "Rides" : "Orders",
      path: "/dashboard/orders",
      icon: <Car className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "rides:read",
    },
    {
      label: "Live Fleet Map",
      path: "/dashboard/fleet-map",
      icon: <MapPin className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "fleet:live",
    },
    {
      label: "Customers",
      path: "/dashboard/customers",
      icon: <Users className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "customers:read",
    },
    {
      label: "Ride Drivers",
      path: "/dashboard/transporter",
      icon: <CarFront className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["ride"],
      requiredPermission: "drivers:read",
    },
    {
      label: "Food Delivery Drivers",
      path: "/dashboard/driver",
      icon: <UserRound className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food"],
      requiredPermission: "drivers:read",
    },
    {
      label: "Restaurants",
      path: "/dashboard/seller",
      icon: <Store className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food"],
      requiredPermission: "restaurants:read",
    },
    {
      label: "Food Category",
      path: "/dashboard/food-category",
      icon: <ChartBarStacked className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food"],
      requiredPermission: "food:categories",
    },
    {
      label: "Menus & Pricing",
      path: "/dashboard/menus-pricing",
      icon: <SlidersHorizontal className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food"],
      requiredPermission: "food:menus",
    },
    {
      label: "Coupon",
      path: "/dashboard/coupon",
      icon: <TicketPercent className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "promotions:coupon",
    },
    {
      label: "Referrals & Rewards",
      path: "/dashboard/referrals",
      icon: <Gift className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "promotions:referrals",
    },
    {
      label: "Restaurant Requests",
      path: "/dashboard/FoodSellerReq",
      icon: <Banknote className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food"],
      requiredPermission: "restaurants:verify",
    },
    // {
    //   label: "Delivery Driver Requests",
    //   path: "/dashboard/deliveryRiderReq",
    //   icon: <Banknote className="w-5 h-5 text-[#0BBF5C]" />,
    //   moduleName: ["food"],
    //   requiredPermission: "drivers:verify",
    // },
    {
      label: "Vehicle Type",
      path: "/dashboard/vehicle",
      icon: <CarFront className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "fleet:vehicles",
    },
    {
      label: "Ride Payment Options",
      path: "/dashboard/ride-payment-options",
      icon: <CreditCard className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["ride"],
      requiredPermission: "finance:payments",
    },
    {
      label: "Rides Carousel",
      path: "/dashboard/ride-carousel",
      icon: <Image className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["ride"],
      requiredPermission: "content:carousel",
    },
    // {
    //   label: "Ride Driver Requests",
    //   path: "/dashboard/rideDriverReq",
    //   icon: <Wallet className="w-5 h-5 text-[#0BBF5C]" />,
    //   moduleName: ["ride"],
    //   requiredPermission: "drivers:verify",
    // },
    {
      label: "Cancellation & Restrictions",
      path: "/dashboard/cancellations",
      icon: <ShieldAlert className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["ride"],
      requiredPermission: "rides:cancellations",
    },
    {
      label: "Pricing & Service Zones",
      path: "/dashboard/pricing-zones",
      icon: <MapPin className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["ride"],
      requiredPermission: "pricing:zones",
    },
    {
      label: "Moto Weekly Subscriptions",
      path: "/dashboard/moto-subscriptions",
      icon: <Bike className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["ride"],
      requiredPermission: "finance:subscriptions",
    },
    {
      label: "Commission & Revenue",
      path: "/dashboard/commission",
      icon: <Percent className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "finance:commission",
    },
    {
      label: "Withdrawals & payouts",
      path: "/dashboard/withdrawal-payouts",
      icon: <Banknote className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "finance:write",
    },
    {
      label: "Staff & Roles",
      path: "/dashboard/staff",
      icon: <ShieldCheck className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "staff:manage",
    },
    {
      label: "Activity Audit Logs",
      path: "/dashboard/audit-logs",
      icon: <History className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "audit:read",
    },
    {
      label: "Payment Logs",
      path: "/dashboard/payment-logs",
      icon: <CreditCard className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "finance:payments",
    },
    {
      label: "Settings",
      path: "/dashboard/Tax",
      icon: <Settings className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "settings:manage",
    },
    {
      label: "Contact Queries",
      path: "/dashboard/contact-queries",
      icon: <Mail className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "support:tickets",
    },
    {
      label: "Announcements",
      path: "/dashboard/announcements",
      icon: <Newspaper className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "content:announcements",
    },
    {
      label: "Policies",
      path: "/dashboard/policies",
      icon: <FileText className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "content:policies",
    },
    {
      label: "Customer Reviews",
      path: "/dashboard/reviews",
      icon: <Star className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "content:reviews",
    },
    {
      label: "Newsletter & Subscribers",
      path: "/dashboard/newsletter",
      icon: <Send className="w-5 h-5 text-[#0BBF5C]" />,
      moduleName: ["food", "ride"],
      requiredPermission: "marketing:newsletter",
    },
  ];

  const displayName = profile?.username || "Admin";
  const initials = displayName
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const currentRouteItem = useMemo(() => {
    if (!pathname || pathname === "/dashboard" || pathname === "/dashboard/food") {
      return null;
    }
    return menuItems.find((item) => {
      if (item.path === pathname) return true;
      if (item.path !== "/dashboard" && pathname.startsWith(item.path + "/")) return true;
      return false;
    });
  }, [pathname, menuItems]);

  const isCurrentRouteAllowed = useMemo(() => {
    if (isSuperAdmin) return true;
    if (!currentRouteItem?.requiredPermission) return true;
    if (isProfileLoading && !profile) return true;
    return hasAccess(currentRouteItem);
  }, [isSuperAdmin, currentRouteItem, isProfileLoading, profile, hasAccess]);

  const matchedMenuItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return menuItems.filter(
      (item) =>
        selectedModule &&
        item.moduleName?.includes(selectedModule.type) &&
        hasAccess(item) &&
        item.label.toLowerCase().includes(q)
    );
  }, [searchQuery, menuItems, selectedModule, hasAccess]);

  const entitySearchOptions = useMemo(() => {
    const q = searchQuery.trim();
    if (isRideModule) {
      return [
        {
          label: "Search Rides / Bookings",
          path: "/dashboard/orders",
          icon: <Car className="h-4 w-4 text-emerald-600" />,
          desc: `Search rides for "${q}"`,
        },
        {
          label: "Search Ride Drivers",
          path: "/dashboard/transporter",
          icon: <CarFront className="h-4 w-4 text-blue-600" />,
          desc: `Search ride drivers (RIDEDRIVER) for "${q}"`,
        },
        {
          label: "Search Vehicles",
          path: "/dashboard/vehicle",
          icon: <CarFront className="h-4 w-4 text-amber-600" />,
          desc: `Search vehicle models for "${q}"`,
        },
      ];
    }
    return [
      {
        label: "Search Orders",
        path: "/dashboard/orders",
        icon: <Car className="h-4 w-4 text-emerald-600" />,
        desc: `Search orders for "${q}"`,
      },
      {
        label: "Search Food Delivery Drivers",
        path: "/dashboard/driver",
        icon: <UserRound className="h-4 w-4 text-emerald-600" />,
        desc: `Search food delivery drivers (DELIVERYRIDER) for "${q}"`,
      },
      {
        label: "Search Menus & Pricing",
        path: "/dashboard/menus-pricing",
        icon: <SlidersHorizontal className="h-4 w-4 text-indigo-600" />,
        desc: `Search menu items for "${q}"`,
      },
      {
        label: "Search Food Categories",
        path: "/dashboard/food-category",
        icon: <ChartBarStacked className="h-4 w-4 text-amber-600" />,
        desc: `Search food categories for "${q}"`,
      },
      {
        label: "Search Restaurants",
        path: "/dashboard/seller",
        icon: <Store className="h-4 w-4 text-purple-600" />,
        desc: `Search restaurants for "${q}"`,
      },
    ];
  }, [searchQuery, isRideModule]);

  const handleSearchSubmit = (targetPath) => {
    const q = searchQuery.trim();
    setShowSearchDropdown(false);
    setIsMobileSearchOpen(false);
    if (!q) return;

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("navio-global-search", { detail: { query: q } })
      );
    }

    const dest =
      targetPath ||
      ([
        "/dashboard/orders",
        "/dashboard/fleet-map",
        "/dashboard/customers",
        "/dashboard/transporter",
        "/dashboard/vehicle",
        "/dashboard/food-category",
        "/dashboard/menus-pricing",
        "/dashboard/seller",
        "/dashboard/driver",
        "/dashboard/coupon",
        "/dashboard/referrals",
        "/dashboard/contact-queries",
      ].includes(pathname)
        ? pathname
        : "/dashboard/orders");

    router.push(`${dest}?search=${encodeURIComponent(q)}`);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (matchedMenuItems.length > 0 && !searchQuery.includes(" ")) {
        handleNavigation(matchedMenuItems[0].path);
        setShowSearchDropdown(false);
        setIsMobileSearchOpen(false);
      } else {
        handleSearchSubmit();
      }
    } else if (e.key === "Escape") {
      setShowSearchDropdown(false);
      setIsMobileSearchOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {isMenuOpen && (
        <div
          className="fixed inset-0 bg-[rgba(0,0,0,0.50)] z-30 lg:hidden"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      {isLogoutConfirming && (
        <div
          className="fixed inset-0 bg-[rgba(0,0,0,0.5)] z-50 flex items-center justify-center"
          onClick={() => setIsLogoutConfirming(false)}
        >
          <div
            className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              {t("Confirm Logout")}
            </h2>
            <p className="text-gray-600 mb-6">
              {t("Are you sure you want to log out?")}
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setIsLogoutConfirming(false)}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                {t("No")}
              </button>
              <button
                onClick={confirmLogout}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                {t("Yes")}
              </button>
            </div>
          </div>
        </div>
      )}

      <aside
        className={`${isMenuOpen ? "translate-x-0" : "-translate-x-full"
          } fixed top-0 left-0 z-40 flex h-full w-64 flex-col bg-[#0B1714] transition-transform lg:translate-x-0`}
      >
        <Link href="/modules" className="flex items-center justify-center px-6 py-6">
          <img
            src="/images/sidebarimg.png"
            alt="NAVIO"
            className="h-14 w-auto object-contain"
          />
        </Link>

        <nav className="flex-1 space-y-1 overflow-y-auto px-4 pb-4 [scrollbar-width:thin] [scrollbar-color:#65837a_transparent]">
          {isProfileLoading && !profile ? (
            <div className="space-y-2 py-2 animate-pulse">
              {[...Array(7)].map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/5"
                >
                  <div className="h-5 w-5 rounded-md bg-white/10 shrink-0" />
                  <div
                    className="h-4 rounded-md bg-white/10"
                    style={{ width: `${55 + (i % 3) * 18}%` }}
                  />
                </div>
              ))}
            </div>
          ) : (
            menuItems.map((item, index) => {
              if (
                !selectedModule ||
                !item.moduleName?.includes(selectedModule.type) ||
                !hasAccess(item)
              ) {
                return null;
              }
              const isActive =
                pathname === item.path ||
                (item.path === "/dashboard" &&
                  ["/dashboard", "/dashboard/food"].includes(pathname));
              return (
                <button
                  key={index}
                  onClick={() => handleNavigation(item.path)}
                  className={`cursor-pointer w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl text-[15px] transition-colors duration-200 ${isActive
                    ? "bg-[#0BBF5C] text-white font-semibold shadow-sm [&_svg]:!text-white"
                    : "text-gray-300 hover:bg-white/5 hover:text-white [&_svg]:text-[#0BBF5C]"
                    }`}
                >
                  <span className={`shrink-0 ${isActive ? "!text-white" : "text-[#0BBF5C]"}`}>
                    {item.icon}
                  </span>
                  <span>{t(item.label)}</span>
                </button>
              );
            })
          )}
        </nav>

        <div className="px-4 pb-2">
          <div className="flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-xs font-semibold text-gray-400">{t("Language")}</span>
            <LanguageMenu variant="pill" dark />
          </div>
        </div>

        <div className="p-4">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/5 to-[#0BBF5C]/10 p-4">
            <MapPin className="absolute right-4 top-4 h-5 w-5 text-[#0BBF5C]" />
            <div className="text-sm font-bold text-white">
              {isRideModule ? t("Smarter Rides.") : t("Faster Food.")}
            </div>
            <div className="text-sm font-bold text-[#0BBF5C]">
              {isRideModule ? t("Better Cities.") : t("Happier Customers.")}
            </div>
            <p className="mt-2 text-[11px] leading-snug text-gray-400">
              {isRideModule ? t("Manage your ride operations") : t("Manage your food operations")}
              <br />
              {t("with NAVIO.")}
            </p>
            <svg viewBox="0 0 144 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="-mb-2 -mr-1 ml-auto mt-2 block h-auto w-28" aria-hidden="true">
              <path d="M18 52.6001C19.8 44.5001 28.8 38.2001 43.2 35.5001L67.5 31.0001C85.5 25.6001 108 29.2001 121.5 38.2001L135 47.2001C140.4 50.8001 142.2 55.3001 140.4 60.7001L136.8 63.4001H16.2C13.5 63.4001 16.2 56.2001 18 52.6001V52.6001" fill="#00D26A" />
              <path opacity="0.6" d="M43.2 35.5001L67.5 31.0001C85.5 25.6001 108 29.2001 121.5 38.2001H108L72 34.6001L43.2 35.5001V35.5001" fill="#46FFA0" />
              <path d="M54 36.3999L70.2 32.7999C82.8 29.1999 97.2 30.9999 106.2 36.3999L104.4 45.3999H52.2L54 36.3999V36.3999" fill="#041F1A" />
              <path d="M123.3 46.3H134.1C135.093 46.3 135.9 47.1066 135.9 48.1V49C135.9 49.9935 135.093 50.8 134.1 50.8H123.3C122.307 50.8 121.5 49.9935 121.5 49V48.1C121.5 47.1066 122.307 46.3 123.3 46.3V46.3" fill="#8CF718" />
              <path d="M25.2 61.6C25.2 68.5541 30.8459 74.2 37.8 74.2C44.7541 74.2 50.4 68.5541 50.4 61.6C50.4 54.6459 44.7541 49 37.8 49C30.8459 49 25.2 54.6459 25.2 61.6V61.6" fill="#061214" strokeWidth="2.7" stroke="#1D3E3A" />
              <path d="M31.5 61.6C31.5 65.0771 34.3229 67.9 37.8 67.9C41.2771 67.9 44.1 65.0771 44.1 61.6C44.1 58.123 41.2771 55.3 37.8 55.3C34.3229 55.3 31.5 58.123 31.5 61.6V61.6" fill="#00D26A" />
              <path d="M102.6 61.6C102.6 68.5541 108.246 74.2 115.2 74.2C122.154 74.2 127.8 68.5541 127.8 61.6C127.8 54.6459 122.154 49 115.2 49C108.246 49 102.6 54.6459 102.6 61.6V61.6" fill="#061214" strokeWidth="2.7" stroke="#1D3E3A" />
              <path d="M108.9 61.6C108.9 65.0771 111.723 67.9 115.2 67.9C118.677 67.9 121.5 65.0771 121.5 61.6C121.5 58.123 118.677 55.3 115.2 55.3C111.723 55.3 108.9 58.123 108.9 61.6V61.6" fill="#00D26A" />
            </svg>

          </div>
        </div>
      </aside>

      <div className="lg:ml-64 min-h-screen flex flex-col">
        <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
          <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 rounded-lg lg:hidden hover:bg-gray-100"
              >
                {isMenuOpen ? (
                  <X className="w-6 h-6 text-gray-700" />
                ) : (
                  <Menu className="w-6 h-6 text-gray-700" />
                )}
              </button>
              <div className="relative hidden w-full max-w-md sm:block" ref={searchContainerRef}>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSearchDropdown(true);
                  }}
                  onFocus={() => {
                    if (searchQuery.trim()) setShowSearchDropdown(true);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={
                    isRideModule
                      ? t("Search rides, users, drivers...")
                      : t("Search orders, users, sellers...")
                  }
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-9 text-sm text-gray-700 placeholder-gray-400 shadow-sm transition focus:border-[#0BBF5C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setShowSearchDropdown(false);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}

                {showSearchDropdown && searchQuery.trim() && (
                  <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl z-50">
                    {matchedMenuItems.length > 0 && (
                      <div className="p-2 border-b border-gray-100">
                        <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                          {t("Pages & Sections")}
                        </div>
                        {matchedMenuItems.map((item, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              handleNavigation(item.path);
                              setShowSearchDropdown(false);
                            }}
                            className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-gray-700 transition hover:bg-emerald-50 hover:text-emerald-800"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="text-[#0BBF5C]">{item.icon}</span>
                              <span className="font-medium">{t(item.label)}</span>
                            </span>
                            <span className="text-xs text-gray-400">{t("Jump to page")}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="p-2">
                      <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                        {t("Search in Data")}
                      </div>
                      {entitySearchOptions.map((opt, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSearchSubmit(opt.path)}
                          className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-gray-700 transition hover:bg-emerald-50 hover:text-emerald-800"
                        >
                          <span className="flex items-center gap-2.5">
                            {opt.icon}
                            <span>
                              <span className="block font-medium text-gray-900">{t(opt.label)}</span>
                              <span className="block text-xs text-gray-400">{opt.desc}</span>
                            </span>
                          </span>
                          <span className="rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] text-gray-500">
                            Enter
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="border-t border-gray-100 bg-gray-50 px-4 py-2 text-[11px] text-gray-400 flex items-center justify-between">
                      <span>{t("Press")} <strong>Enter</strong> {t("to search")}</span>
                      <span><strong>Esc</strong> {t("to close")}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 sm:hidden" ref={mobileSearchRef}>
              <button
                onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 sm:gap-5">
              <LanguageMenu />
              <div className="relative" ref={notificationRef}>
                <button
                  onClick={() => setShowNotifications((prev) => !prev)}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-100"
                >
                  <Bell className="h-5 w-5" />
                </button>
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 z-50">
                    <div className="px-4 py-3 border-b border-gray-200">
                      <h3 className="text-sm font-semibold text-gray-900">
                        {t("Notifications")}
                      </h3>
                    </div>
                    <div className="px-4 py-8 text-center">
                      <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm font-medium text-gray-700">
                        {t("No new notifications")}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {t("Your notification list is currently empty.")}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative" ref={profileMenuRef}>
                <button
                  onClick={() => setShowProfileMenu((prev) => !prev)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl px-1 py-1 hover:bg-gray-50"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0B3D2E] text-sm font-bold text-white">
                    {initials}
                  </span>
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block text-sm font-semibold text-gray-900">{displayName}</span>
                    <span className="block text-xs text-gray-400">{t("Administrator")}</span>
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-gray-400 sm:block" />
                </button>
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg z-50">
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        handleNavigation("/profile");
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <User className="h-4 w-4" /> {t("View Profile")}
                    </button>
                    <button
                      onClick={() => {
                        setShowProfileMenu(false);
                        handleLogout();
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" /> {t("Sign Out")}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {isMobileSearchOpen && (
          <div className="border-b border-gray-200 bg-white p-3 sm:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={
                  isRideModule
                    ? t("Search rides, users, drivers...")
                    : t("Search orders, users, sellers...")
                }
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-9 text-sm text-gray-700 placeholder-gray-400 focus:border-[#0BBF5C] focus:bg-white focus:outline-none"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <main className="flex-1 p-4 md:px-8 md:py-6">
          {!isCurrentRouteAllowed ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white rounded-2xl shadow-sm border border-gray-100 max-w-lg mx-auto mt-12 animate-in fade-in duration-200">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-4 text-rose-600 shadow-sm">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                {isFr ? "Accès Non Autorisé" : "Access Restricted"}
              </h2>
              <p className="text-sm text-gray-600 mb-6 max-w-md leading-relaxed">
                {isFr
                  ? `Vous n'avez pas accès à cette section (${currentRouteItem?.label || "cette page"}). Votre rôle administrateur ne dispose pas des privilèges requis.`
                  : `You do not have access to do it. Your administrative role lacks the required privilege for "${currentRouteItem?.label || "this section"}".`}
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard")}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0BBF5C] hover:bg-[#0aa851] rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
                >
                  {isFr ? "Retour au Tableau de Bord" : "Back to Dashboard"}
                </button>
                <button
                  type="button"
                  onClick={confirmLogout}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all active:scale-95 cursor-pointer"
                >
                  {isFr ? "Se Déconnecter" : "Logout"}
                </button>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
