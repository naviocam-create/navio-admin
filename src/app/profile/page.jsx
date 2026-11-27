"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  User,
  Mail,
  Phone,
  Globe,
  Wallet,
  Hash,
  CalendarDays,
  ShieldCheck,
  Pencil,
  Loader2,
  KeyRound,
  LockKeyhole,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { apiCall } from "@/lib/apiCall";
import currencySign from "@/utils/currencySign";
import { PageHeader, Button, TextInput } from "@/Components/ui";
import { useLanguage } from "@/hooks/use-language";

const formatDate = (value) => {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch (e) {
    return "—";
  }
};

export default function AdminProfile() {
  const router = useRouter();
  const { isAuthenticated } = useSelector((state) => state.user);
  const { t } = useLanguage();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Phone / Profile info edit state
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);
  const [phone, setPhone] = useState("");

  // Change Password state (Always directly accessible on the page)
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    password: "",
    confirmPassword: "",
  });

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await apiCall({ method: "GET", url: "/admin/profile" });
      const data = res?.data || res;
      setProfile(data);
      setPhone(data?.phone || "");
    } catch (error) {
      toast.error(error.message || t("Failed to load profile"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/");
      return;
    }
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const handleSavePhone = async (e) => {
    if (e?.preventDefault) e.preventDefault();

    const trimmedPhone = (phone || "").trim();
    if (trimmedPhone === (profile?.phone || "").trim()) {
      toast.info(t("Nothing to update"));
      setIsEditingPhone(false);
      return;
    }

    try {
      setSavingPhone(true);
      await apiCall({
        method: "PUT",
        url: "/admin/profile",
        data: { phone: trimmedPhone },
      });
      toast.success(t("Profile updated successfully"));
      setIsEditingPhone(false);
      loadProfile();
    } catch (error) {
      toast.error(error.message || t("Failed to update profile"));
    } finally {
      setSavingPhone(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    if (e?.preventDefault) e.preventDefault();

    if (!passwordForm.oldPassword) {
      toast.error(t("Current password is required to change password"));
      return;
    }

    if (!passwordForm.password) {
      toast.error(t("Please enter a new password"));
      return;
    }

    if (passwordForm.password.length < 6) {
      toast.error(t("Password must be at least 6 characters long"));
      return;
    }

    if (passwordForm.password !== passwordForm.confirmPassword) {
      toast.error(t("Passwords do not match"));
      return;
    }

    try {
      setUpdatingPassword(true);
      await apiCall({
        method: "PUT",
        url: "/admin/profile",
        data: {
          oldPassword: passwordForm.oldPassword,
          password: passwordForm.password,
        },
      });
      toast.success(t("Password updated successfully"));
      setPasswordForm({ oldPassword: "", password: "", confirmPassword: "" });
      setShowOldPassword(false);
      setShowPassword(false);
      setShowConfirmPassword(false);
    } catch (error) {
      toast.error(error.message || t("Failed to update profile"));
    } finally {
      setUpdatingPassword(false);
    }
  };

  const scrollToPassword = () => {
    const el = document.getElementById("change-password-card");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const firstInput = el.querySelector("input");
      if (firstInput) firstInput.focus();
    }
  };

  const rawName = profile?.name || profile?.username;
  const isEmailLike = rawName && (rawName.includes("@") || rawName === profile?.email);
  const displayName = !isEmailLike && rawName
    ? rawName
    : profile?.email
      ? `${profile.email.split("@")[0].charAt(0).toUpperCase() + profile.email.split("@")[0].slice(1)} Admin`
      : "Navio Admin";

  const initial = displayName.charAt(0).toUpperCase();

  const infoItems = [
    ...(profile?.username && profile?.username !== profile?.email
      ? [{ label: t("Username"), value: profile?.username, icon: User }]
      : []),
    { label: t("Email Address"), value: profile?.email, icon: Mail },
    {
      label: t("Phone Number"),
      value: [profile?.countryCode, profile?.phone].filter(Boolean).join(" "),
      icon: Phone,
    },
    { label: t("Country Code"), value: profile?.countryCode, icon: Globe },
    { label: t("Tax Identification"), value: profile?.tax_number, icon: Hash },
    {
      label: t("Account Registered"),
      value: formatDate(profile?.createdAt),
      icon: CalendarDays,
    },
  ].filter((r) => r.value !== null && r.value !== undefined && String(r.value).trim() !== "");

  return (
    <div className="space-y-7">
      {/* Page Header with direct buttons for both Change Password and Edit Profile */}
      <PageHeader
        title={t("Admin Profile")}
        description={t("View and manage your account credentials, security, and administrative settings")}
        actions={
          !loading ? (
            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                icon={KeyRound}
                onClick={scrollToPassword}
              >
                {t("Change Password")}
              </Button>
              {!isEditingPhone ? (
                <Button
                  variant="primary"
                  icon={Pencil}
                  onClick={() => setIsEditingPhone(true)}
                >
                  {t("Edit Profile")}
                </Button>
              ) : null}
            </div>
          ) : null
        }
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white py-24 shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-[#0BBF5C]" />
          <p className="mt-3 text-sm font-medium text-gray-500">{t("Loading profile data...")}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Hero Banner Card */}
          <div className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-emerald-50/40 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-5">
                {/* Avatar with status indicator */}
                <div className="relative">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0BBF5C] to-[#088f45] text-3xl font-bold text-white shadow-lg shadow-[#0BBF5C]/25 sm:h-24 sm:w-24 sm:text-4xl">
                    {initial}
                  </div>
                  <span
                    className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#0BBF5C] text-white shadow-sm"
                    title={t("Account Active")}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                      {displayName}
                    </h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700 shadow-xs">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0BBF5C]" />
                      {profile?.type || "ADMIN"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-600 flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-gray-400" />
                    {profile?.email || t("No email on record")}
                  </p>
                </div>
              </div>
              {profile?.wallet !== undefined && (
                <div className="flex items-center gap-3.5 rounded-2xl border border-emerald-200/80 bg-white/90 px-5 py-3.5 shadow-sm backdrop-blur-sm self-start sm:self-auto">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#0BBF5C]">
                    <Wallet className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="text-xs font-medium uppercase tracking-wider text-gray-500">
                      {t("Wallet Balance")}
                    </span>
                    <div className="text-xl font-bold text-gray-900 tracking-tight">
                      {currencySign(profile.wallet || 0)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Account Details Card */}
          <div className="rounded-3xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-900">{t("Account Details")}</h3>
                <p className="text-xs text-gray-500">{t("Primary administrative account parameters")}</p>
              </div>
              {!isEditingPhone ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Pencil}
                  onClick={() => setIsEditingPhone(true)}
                >
                  {t("Edit")}
                </Button>
              ) : null}
            </div>

            {!isEditingPhone ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {infoItems.map(({ label, value, icon: Icon }) => (
                  <div
                    key={label}
                    className="flex items-start gap-3.5 rounded-2xl border border-gray-100 bg-gray-50/60 p-4 transition-colors hover:border-gray-200 hover:bg-gray-50"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-2xs">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                        {label}
                      </span>
                      <p className="mt-0.5 break-words text-sm font-semibold text-gray-900">
                        {value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <form onSubmit={handleSavePhone} className="space-y-6">
                <div className="max-w-md">
                  <TextInput
                    label={t("Phone Number")}
                    icon={Phone}
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t("Enter phone number")}
                    bottomHelperText={t("International or local phone format")}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={savingPhone}
                    disabled={savingPhone}
                  >
                    {t("Save Profile")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setIsEditingPhone(false);
                      setPhone(profile?.phone || "");
                    }}
                    disabled={savingPhone}
                  >
                    {t("Cancel")}
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Change Password Card - Always Directly Visible on Profile Page */}
          <div
            id="change-password-card"
            className="rounded-3xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#0BBF5C] shadow-2xs">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {t("Change Password")}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {t("Enter your current password to set a new password")}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-emerald-50/70 border border-emerald-200/80 px-3 py-1 text-xs font-semibold text-emerald-800 shadow-2xs">
                <LockKeyhole className="h-3.5 w-3.5 text-[#0BBF5C]" />
                {t("Encrypted & Secure")}
              </span>
            </div>

            <form onSubmit={handleUpdatePassword} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5 items-start">
                <TextInput
                  label={t("Old Password")}
                  icon={LockKeyhole}
                  type={showOldPassword ? "text" : "password"}
                  value={passwordForm.oldPassword}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, oldPassword: e.target.value }))
                  }
                  placeholder={t("Enter old password")}
                  bottomHelperText={t("Current account password")}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowOldPassword(!showOldPassword)}
                      className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer transition-colors focus:outline-none"
                      tabIndex={-1}
                      aria-label={showOldPassword ? "Hide password" : "Show password"}
                    >
                      {showOldPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />

                <TextInput
                  label={t("New Password")}
                  icon={LockKeyhole}
                  type={showPassword ? "text" : "password"}
                  value={passwordForm.password}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, password: e.target.value }))
                  }
                  placeholder={t("Enter new password")}
                  bottomHelperText={t("Minimum 6 characters")}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer transition-colors focus:outline-none"
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  }
                />

                <TextInput
                  label={t("Confirm Password")}
                  icon={LockKeyhole}
                  type={showConfirmPassword ? "text" : "password"}
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value }))
                  }
                  placeholder={t("Repeat new password")}
                  bottomHelperText={t("Must match new password")}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer transition-colors focus:outline-none"
                      tabIndex={-1}
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                />
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-gray-100">
                <Button
                  type="submit"
                  variant="primary"
                  icon={KeyRound}
                  loading={updatingPassword}
                  disabled={updatingPassword}
                >
                  {t("Update Password")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
