// app/dashboard/layout.js
"use client";

import Dashboard from "@/Components/Dashboard";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Cookies from "js-cookie";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  // middleware.js already blocks an unauthenticated request from ever
  // reaching this page on a real navigation/refresh — this check is a
  // client-side backstop (e.g. a token that gets cleared while the SPA is
  // already mounted). It must not render the real dashboard before the
  // check resolves, or a request that middleware somehow let through would
  // flash the protected UI before bouncing back to login, which was the
  // original bug: the dashboard rendered immediately and only checked for
  // a token afterwards, in a useEffect.
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('accessToken') || Cookies.get('accesstoken');
    if (!token) {
      router.replace('/');
      return;
    }
    // Sync tokens if one is missing
    try {
      if (!localStorage.getItem('accessToken')) {
        localStorage.setItem('accessToken', token);
      }
      if (!Cookies.get('accesstoken')) {
        Cookies.set('accesstoken', token, {
          expires: 7,
          secure: true,
          sameSite: 'Strict',
        });
      }
    } catch (e) {
      console.error("Error syncing auth tokens in layout:", e);
    }
    setAuthChecked(true);
  }, [router]);

  if (!authChecked) return null;
  return <Dashboard>{children}</Dashboard>;
}
