"use client";

import { LockKeyhole, ArrowRight, ArrowLeft, Mail, Loader2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { loginUser, verifyAdminLoginOtp } from "@/redux/userActions";
import { resetOtp } from "@/redux/slices/userSlice";
import Cookies from "js-cookie";
import LanguageMenu from "@/Components/LanguageMenu";
import { useLanguage } from "@/hooks/use-language";

const inputClass =
  "w-full rounded-xl border border-emerald-100 bg-white py-4 pl-14 pr-4 text-gray-900 placeholder:text-gray-400 shadow-sm transition-all focus:border-[#0BBF5C] focus:outline-none focus:ring-2 focus:ring-[#0BBF5C]/20";

const primaryButtonClass =
  "flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0BBF5C] py-4 text-lg font-medium text-white shadow-lg shadow-emerald-200/60 transition-all duration-200 hover:bg-[#09a650] disabled:cursor-not-allowed disabled:opacity-70";

export default function Login() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { t } = useLanguage();

  const { isAuthenticated, loading, otpRequired, otpUserId, otpEmail } = useSelector(
    (state) => state.user
  );
  const [userData, setUserData] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");

  const handleChange = (e) => {
    setUserData({ ...userData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(loginUser(userData));
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (!otp.trim()) return;
    dispatch(verifyAdminLoginOtp({ userId: otpUserId, otp: otp.trim() }));
  };

  const handleResendOtp = () => {
    // Re-runs step 1 with the same credentials still held in local state —
    // reuses the exact same /login flow rather than a separate endpoint.
    dispatch(loginUser(userData));
  };

  const handleBackToLogin = () => {
    setOtp("");
    dispatch(resetOtp());
  };

  useEffect(() => {
    if (isAuthenticated) {
      // If a module was previously selected, go there; else go to /modules
      const saved = typeof window !== 'undefined' ? localStorage.getItem('selectedModule') : null;
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          router.push(parsed?.href || "/modules");
          return;
        } catch (e) {}
      }
      router.push("/modules");
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
   
    const token = localStorage.getItem("accessToken") || Cookies.get("accesstoken");
    
    if (token) {
     
      dispatch({ type: "user/checkAuthStatus", payload: true });
     
    }
  }, [dispatch]);

  return (
    <div className="flex min-h-screen bg-white relative">
      <div className="absolute top-6 right-6 z-20">
        <LanguageMenu />
      </div>
      {/* Brand panel */}
      <div className="relative hidden flex-1 flex-col items-start overflow-hidden px-10 pt-16 pb-10 lg:flex xl:pl-20">
        <img src="/images/adminlogo.png" alt="Navio" className="h-auto w-44 object-contain" />
        <img
          src="/images/iPhone_15_Pro.png"
          alt="Navio rider app"
          className="mt-24 -ml-12 w-full max-w-[44rem] object-contain"
        />
      </div>

      {/* Sign-in card */}
      <div className="flex flex-1 items-start justify-center p-4 sm:p-8 lg:max-w-[46rem] lg:pt-28 lg:pr-24">
        <div className="w-full max-w-[38rem] rounded-3xl bg-gradient-to-b from-emerald-50 to-emerald-50/40 px-7 py-10 shadow-[0_10px_40px_rgba(16,185,129,0.12)] sm:px-10 sm:py-14">
          <div className="mb-10">
            <img src="/images/adminlogo.png" alt="Navio" className="h-auto w-16 object-contain" />
            <h1 className="mt-10 text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
              {otpRequired ? t("Check your email") : t("Welcome Back")}
            </h1>
            <p className="mt-4 text-lg text-gray-500 sm:text-xl">
              {otpRequired
                ? `${t("Enter the 4-digit code we sent to")} ${otpEmail || t("your email")}`
                : t("Sign in to your admin account")}
            </p>
          </div>

          {otpRequired ? (
          <form onSubmit={handleVerifyOtp} className="space-y-6">
            <div className="relative">
              <ShieldCheck className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                name="otp"
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder={t("4-digit code")}
                className={`${inputClass} text-center text-lg tracking-[0.3em]`}
                required
                autoFocus
              />
            </div>

            <div className="flex items-center justify-between text-base">
              <button
                type="button"
                onClick={handleBackToLogin}
                className="flex cursor-pointer items-center gap-1 font-medium text-gray-700 transition-colors hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4" />
                {t("Back")}
              </button>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={loading}
                className="cursor-pointer font-medium text-emerald-700 transition-colors hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t("Resend code")}
              </button>
            </div>

            <button
              type="submit"
              className={primaryButtonClass}
              disabled={loading || otp.length !== 4}
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  {t("Verify & Sign In")}
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="relative">
              <Mail className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
              <input
                type="email"
                name="email"
                value={userData.email}
                onChange={handleChange}
                placeholder={t("Email Address")}
                className={inputClass}
                required
              />
            </div>

            <div className="relative">
              <LockKeyhole className="absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={userData.password}
                onChange={handleChange}
                placeholder={t("Password")}
                className={`${inputClass} pr-14`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-5 top-1/2 -translate-y-1/2 cursor-pointer text-gray-500 transition-colors hover:text-gray-800"
              >
                {showPassword ? (
                  <Eye className="h-5 w-5" />
                ) : (
                  <EyeOff className="h-5 w-5" />
                )}
              </button>
            </div>

            <button
              type="submit"
              className={primaryButtonClass}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  {t("Sign In")}
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}