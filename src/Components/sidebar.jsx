// components/Sidebar.jsx
"use client";

import { useState } from "react";
import { BarChart3, Users, Truck, User, Bike, ShieldCheck, History } from "lucide-react";
import { useRouter } from "next/navigation";

export default function Sidebar({ activeModule }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const router = useRouter();

  const handleNavigation = (path) => {
    router.push(path);
    setIsMenuOpen(false);
  };

  const menuItems = [
    {
      label: "Dashboard",
      path: "/dashboard/food",
      icon: <BarChart3 className="w-5 h-5 text-[#0BBF5C]" />,
    },
    {
      label: "User Management",
      path: "/dashboard/user-management",
      icon: <Users className="w-5 h-5 text-[#0BBF5C]" />,
    },
    {
      label: "Ride Drivers",
      path: "/dashboard/transporter",
      icon: <Truck className="w-5 h-5 text-[#0BBF5C]" />,
    },
    {
      label: "Moto Weekly Subscriptions",
      path: "/dashboard/moto-subscriptions",
      icon: <Bike className="w-5 h-5 text-[#0BBF5C]" />,
    },
    {
      label: "Vehicle",
      path: "/dashboard/vehicle",
      icon: <Truck className="w-5 h-5 text-[#0BBF5C]" />,
    },
    {
      label: "Load Type",
      path: "/load-type",
      icon: <Truck className="w-5 h-5 text-[#0BBF5C]" />,
    },
    { label: "Unit", path: "/unit", icon: <Truck className="w-5 h-5 text-[#0BBF5C]" /> },
    {
      label: "Staff & Roles",
      path: "/dashboard/staff",
      icon: <ShieldCheck className="w-5 h-5 text-[#0BBF5C]" />,
    },
    {
      label: "Activity Audit Logs",
      path: "/dashboard/audit-logs",
      icon: <History className="w-5 h-5 text-[#0BBF5C]" />,
    },
  ];

  return (
    <aside
      className={`${
        isMenuOpen ? "translate-x-0" : "-translate-x-full"
      } fixed top-0 left-0 z-40 w-64 h-screen transition-transform md:translate-x-0 bg-[#071317] shadow-xl`}
    >
      <div className="p-4 border-b border-gray-800">
        <div className="h-12 flex items-center justify-center">
          <img src="/images/sidebarimg.png" alt="NAVIO" className="h-full object-contain" />
        </div>
      </div>
      <nav className="p-4 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.label}
            onClick={() => handleNavigation(item.path)}
            className={`w-full text-left flex items-center p-3 rounded-lg transition-colors duration-200 ${
              item.label === activeModule
                ? "bg-[#0BBF5C] text-white font-medium [&_svg]:!text-white"
                : "text-gray-300 hover:bg-white/5 hover:text-white [&_svg]:text-[#0BBF5C]"
            }`}
          >
            <span className={item.label === activeModule ? "!text-white" : "text-[#0BBF5C]"}>
              {item.icon}
            </span>
            <span className="ml-3 font-medium">{item.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
