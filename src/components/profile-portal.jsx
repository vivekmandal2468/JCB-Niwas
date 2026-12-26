"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/container";
import {
  MissingRoomReminder,
  NotificationsPanelBody,
  useHostelNotifications,
} from "@/components/hostel-alerts-layer";
import { LiquidDots, Loader } from "@/components/loader";
import { ProfileMenu } from "@/components/profile-menu";
import { ShareAppCard } from "@/components/share-app-card";
import { notifyToast, refreshHostelAlerts } from "@/lib/notify";
import { isSoundEnabled, playCue, setSoundPreference } from "@/lib/sound";
import { createClient } from "@/lib/supabase/client";
import { syncBrowserChrome } from "@/lib/theme";

const ROLE_LABELS = {
  student: "Student",
  admin: "Admin",
  super_admin: "Super Admin",
};

const EASE = [0.22, 1, 0.36, 1];

function applyGlobalTheme(nextTheme) {
  if (typeof window === "undefined") return;

  if (nextTheme === "system") {
    window.localStorage.removeItem("jcb-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", prefersDark);
    syncBrowserChrome(prefersDark);
    return;
  }

  const isDark = nextTheme === "dark";
  window.localStorage.setItem("jcb-theme", isDark ? "dark" : "light");
  document.documentElement.classList.toggle("dark", isDark);
  syncBrowserChrome(isDark);
}

export function ProfilePortal({ initialProfile }) {
  const router = useRouter();
  const reduced = !!useReducedMotion();
  const supabase = useMemo(() => createClient(), []);

  const [profile, setProfile] = useState(initialProfile);
  const [theme, setTheme] = useState("light");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [editingDetails, setEditingDetails] = useState(false);
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? "");
  const [roomNo, setRoomNo] = useState(initialProfile?.room_no ?? "");
  const [phone, setPhone] = useState(initialProfile?.phone ?? "");

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  // Request a Feature / Note to Developer States (closed by default)
  const [openFeedback, setOpenFeedback] = useState(false);
  const [feedbackLoaded, setFeedbackLoaded] = useState(false);
  const [feedbackTableReady, setFeedbackTableReady] = useState(true);
  const [feedbackCategory, setFeedbackCategory] = useState("FEATURE");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState(null);
  const [feedbackList, setFeedbackList] = useState([]);
  const [remainingNotes, setRemainingNotes] = useState(3);
  const [openNotifications, setOpenNotifications] = useState(false);

  const { unreadCount: unreadAlertCount } = useHostelNotifications({
    defaultSignedIn: Boolean(profile?.id),
  });

  useEffect(() => {
    const saved = window.localStorage.getItem("jcb-theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
    } else {
      setTheme("system");
    }
    setSoundEnabled(isSoundEnabled());

    const params = new URLSearchParams(window.location.search);
    if (params.get("notifications") === "1") {
      setOpenNotifications(true);
    }
  }, []);

  function handleThemeChange(nextTheme) {
    setTheme(nextTheme);
    applyGlobalTheme(nextTheme);
    playCue("toggle", {
      direction: nextTheme === "dark" ? "forward" : "back",
      emphasis: "subtle",
    });
  }

  function handleSoundChange(nextEnabled) {
    setSoundEnabled(nextEnabled);
    void setSoundPreference(nextEnabled);
  }

  async function loadMyFeedback() {
    try {
      const res = await fetch("/api/feature-requests");
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setFeedbackTableReady(data.tableReady !== false);
        setFeedbackList(Array.isArray(data.requests) ? data.requests : []);
        if (typeof data.remainingToday === "number") {
          setRemainingNotes(data.remainingToday);
        }
        setFeedbackLoaded(true);
      }
    } catch {
      // Ignore silent preload failure
    }
  }

  async function handleSubmitFeedback(e) {
    e.preventDefault();
    if (feedbackBusy) return;
    const cleanMsg = feedbackMessage.trim();
    if (cleanMsg.length < 5) {
      setFeedbackStatus({
        type: "error",
        text: "Write at least 5 characters for the developer.",
      });
      return;
    }

    setFeedbackBusy(true);
    setFeedbackStatus(null);
    try {
      const res = await fetch("/api/feature-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: feedbackCategory,
          message: cleanMsg,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.request) {
        if (data?.tableReady === false) setFeedbackTableReady(false);
        throw new Error(data?.error || "Could not send note.");
      }

      setFeedbackList((prev) => [data.request, ...prev].slice(0, 10));
      setFeedbackMessage("");
      if (typeof data.remainingToday === "number") {
        setRemainingNotes(data.remainingToday);
      }
      setFeedbackStatus({
        type: "success",
        text: "Sent to the developer! Thank you for helping improve JCB Niwas.",
      });
      notifyToast({
        kind: "success",
        title: "Note sent to developer",
        description: "Track its status under Your Recent Notes.",
        duration: 3500,
      });
      refreshHostelAlerts();
      playCue("success", { emphasis: "subtle" });
    } catch (err) {
      setFeedbackStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Could not send note.",
      });
    } finally {
      setFeedbackBusy(false);
    }
  }

  async function handleSaveDetails(e) {
    e.preventDefault();
    if (saving) return;

    if (!roomNo.trim()) {
      setSaveError("Room number cannot be empty.");
      return;
    }

    const payload = {
      room_no: roomNo.trim(),
    };

    if (isPrivileged) {
      if (!fullName.trim()) {
        setSaveError("Full name cannot be empty.");
        return;
      }
      payload.full_name = fullName.trim();
      payload.phone = phone.trim() ? phone.trim() : null;
    }

    setSaving(true);
    setSaveError(null);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.profile) {
        throw new Error(data?.error || "Could not save your details.");
      }

      setProfile(data.profile);
      setFullName(data.profile.full_name ?? "");
      setRoomNo(data.profile.room_no ?? "");
      setPhone(data.profile.phone ?? "");
      setSaveMessage(isPrivileged ? "Details saved." : "Room number saved.");
      notifyToast({
        kind: "success",
        title: isPrivileged ? "Details saved" : "Room number updated",
        duration: 3000,
      });
      refreshHostelAlerts();
      playCue("success", { emphasis: "subtle" });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save your details."
      );
      playCue("error", { emphasis: "subtle" });
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  const isPrivileged =
    profile?.role === "admin" || profile?.role === "super_admin";

  const subtitleParts = [
    profile?.roll_no,
    profile?.room_no ? `Room ${profile.room_no}` : null,
  ].filter(Boolean);

  const menuGroups = [
    [
      {
        label: editingDetails ? "Hide room details" : "Edit room number",
        icon: "users",
        badge: !profile?.room_no ? 1 : undefined,
        onSelect: () => {
          setEditingDetails((prev) => !prev);
          setOpenFeedback(false);
          setOpenNotifications(false);
        },
      },
      {
        label: openFeedback ? "Hide feature request" : "Request a Feature",
        icon: "feedback",
        onSelect: () => {
          setOpenFeedback((prev) => {
            const next = !prev;
            if (next && !feedbackLoaded) {
              void loadMyFeedback();
            }
            return next;
          });
          setEditingDetails(false);
          setOpenNotifications(false);
        },
      },
      {
        label: openNotifications ? "Hide notifications" : "Notifications",
        icon: "bell",
        badge: unreadAlertCount > 0 ? unreadAlertCount : undefined,
        onSelect: () => {
          setOpenNotifications((prev) => !prev);
          setEditingDetails(false);
          setOpenFeedback(false);
        },
      },
    ],
    ...(isPrivileged
      ? [
          [
            {
              label: "Admin & Super Admin",
              icon: "card",
              onSelect: () => router.push("/admin"),
            },
          ],
        ]
      : []),
  ];

  if (signingOut) {
    return <Loader variant="fullscreen" label="Signing out of JCB Niwas..." />;
  }

  return (
    <section className="flex flex-1 flex-col py-10 pb-32 sm:py-14 sm:pb-36">
      <Container className="flex flex-col items-center">
        {/* Top Utility Bar */}
        <div className="mb-6 flex w-full max-w-[380px] items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#57544D] transition-colors hover:bg-[#161513]/[0.05] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3.5"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to Home
          </Link>

          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
              Resident Profile
            </span>
          </div>
        </div>

        <MissingRoomReminder className="mb-4 w-full max-w-[380px]" />

        {/* Customized Motion Brew ProfileMenu */}
        <ProfileMenu
          name={profile?.full_name || "JCB Resident"}
          email={profile?.email || ""}
          avatar={profile?.avatar_url ?? null}
          roleBadge={ROLE_LABELS[profile?.role] ?? "Student"}
          subtitle={subtitleParts.join(" · ") || "Complete your room number"}
          groups={menuGroups}
          bottomItems={[
            {
              label: "Buy me a tea",
              icon: "tea",
              href: "https://buymeatea.in/primedev",
              onSelect: () => {
                playCue("select", { emphasis: "subtle" });
              },
            },
          ]}
          theme={theme}
          onThemeChange={handleThemeChange}
          soundEnabled={soundEnabled}
          onSoundChange={handleSoundChange}
          onSignOut={handleSignOut}
          signOutBusy={signingOut}
          className="w-full max-w-[380px]"
        />

        {/* Expandable Resident Details Card */}
        <AnimatePresence initial={false}>
          {editingDetails && (
            <motion.div
              key="details-editor"
              initial={
                reduced
                  ? false
                  : { opacity: 0, y: 12, filter: "blur(4px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced
                  ? undefined
                  : { opacity: 0, y: 8, filter: "blur(4px)" }
              }
              transition={{ duration: 0.3, ease: EASE }}
              className="mt-5 w-full max-w-[380px] rounded-3xl bg-white p-5 ring-1 ring-[#B8B8FF]/55 shadow-[0_1px_2px_rgba(22,21,19,0.05),0_16px_40px_-14px_rgba(147,129,255,0.26),0_8px_20px_-12px_rgba(22,21,19,0.12)] dark:bg-[#171717] dark:ring-[#9381FF]/30 dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.92),0_10px_28px_-14px_rgba(147,129,255,0.24),inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#161513] dark:text-white">
                    Hostel &amp; DTU Details
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#57544D] dark:text-[#A1A1A1]">
                    {isPrivileged
                      ? "As an Admin, you can update your own name, room, and phone or manage hostel contacts in /admin."
                      : "Name, Roll No., and Branch are locked to your DTU email. Only room number is editable."}
                  </p>
                </div>
              </div>

              {/* Verified DTU Credentials (Read-only) */}
              <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-2xl bg-[#161513]/[0.035] p-3 dark:bg-black/55">
                {!isPrivileged && (
                  <div className="col-span-2 min-w-0">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                      Full Name (DTU Verified)
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] font-semibold text-[#161513] dark:text-white">
                      {profile?.full_name || "JCB Resident"}
                    </span>
                  </div>
                )}
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                    Roll No
                  </span>
                  <span className="mt-0.5 block truncate font-mono text-[12px] font-semibold text-[#161513] dark:text-white">
                    {profile?.roll_no || "Not mapped"}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                    Branch
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] font-medium text-[#161513] dark:text-white">
                    {profile?.branch ||
                      (isPrivileged ? "Administration" : "Not mapped")}
                  </span>
                </div>
              </div>

              {/* Editable Form (Room only for students; full details for Admins) */}
              <form onSubmit={handleSaveDetails} className="mt-4 space-y-3">
                {isPrivileged && (
                  <div>
                    <label
                      htmlFor="profile-full-name"
                      className="mb-1 block px-1 text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]"
                    >
                      Full name
                    </label>
                    <input
                      id="profile-full-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setSaveMessage(null);
                        setSaveError(null);
                      }}
                      placeholder="e.g. Dr. Rohit Kumar"
                      className="h-10 w-full rounded-full bg-[#161513]/[0.045] px-4 text-[13.5px] text-[#161513] outline-none transition-[background-color,box-shadow] focus:bg-white focus:shadow-[0_0_0_3px_rgba(22,21,19,0.08)] dark:bg-black/60 dark:text-white dark:placeholder:text-[#A1A1A1]/50 dark:focus:bg-black dark:focus:shadow-[0_0_0_3px_rgba(255,255,255,0.1)]"
                    />
                  </div>
                )}

                <div className={isPrivileged ? "grid grid-cols-2 gap-2.5" : ""}>
                  <div>
                    <label
                      htmlFor="profile-room-no"
                      className="mb-1 block px-1 text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]"
                    >
                      Room / Office
                    </label>
                    <input
                      id="profile-room-no"
                      type="text"
                      required
                      value={roomNo}
                      onChange={(e) => {
                        setRoomNo(e.target.value);
                        setSaveMessage(null);
                        setSaveError(null);
                      }}
                      placeholder="e.g. 210"
                      className="h-10 w-full rounded-full bg-[#161513]/[0.045] px-4 text-[13.5px] text-[#161513] outline-none transition-[background-color,box-shadow] focus:bg-white focus:shadow-[0_0_0_3px_rgba(22,21,19,0.08)] dark:bg-black/60 dark:text-white dark:placeholder:text-[#A1A1A1]/50 dark:focus:bg-black dark:focus:shadow-[0_0_0_3px_rgba(255,255,255,0.1)]"
                    />
                  </div>

                  {isPrivileged && (
                    <div>
                      <label
                        htmlFor="profile-phone"
                        className="mb-1 block px-1 text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]"
                      >
                        Phone
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setSaveMessage(null);
                          setSaveError(null);
                        }}
                        placeholder="Optional"
                        className="h-10 w-full rounded-full bg-[#161513]/[0.045] px-4 text-[13.5px] text-[#161513] outline-none transition-[background-color,box-shadow] focus:bg-white focus:shadow-[0_0_0_3px_rgba(22,21,19,0.08)] dark:bg-black/60 dark:text-white dark:placeholder:text-[#A1A1A1]/50 dark:focus:bg-black dark:focus:shadow-[0_0_0_3px_rgba(255,255,255,0.1)]"
                      />
                    </div>
                  )}
                </div>

                {saveError && (
                  <p role="alert" className="px-1 text-[12px] text-[#E5484D]">
                    {saveError}
                  </p>
                )}

                {saveMessage && (
                  <p role="status" className="px-1 text-[12px] text-[#269a5a]">
                    {saveMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="mt-1 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#161513] text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-wait dark:bg-white dark:text-black"
                >
                  {saving ? (
                    <>
                      <LiquidDots
                        size="xs"
                        className="text-current dark:text-current"
                      />
                      <span>Saving</span>
                    </>
                  ) : (
                    "Save changes"
                  )}
                </button>
              </form>
            </motion.div>
          )}

          {openFeedback && (
            <motion.div
              key="feedback-composer"
              initial={
                reduced ? false : { opacity: 0, y: 12, filter: "blur(4px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced ? undefined : { opacity: 0, y: 8, filter: "blur(4px)" }
              }
              transition={{ duration: 0.3, ease: EASE }}
              className="mt-5 w-full max-w-[380px] rounded-3xl bg-white p-5 ring-1 ring-[#B8B8FF]/55 shadow-[0_1px_2px_rgba(22,21,19,0.05),0_16px_40px_-14px_rgba(147,129,255,0.26),0_8px_20px_-12px_rgba(22,21,19,0.12)] dark:bg-[#171717] dark:ring-[#9381FF]/30 dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.92),0_10px_28px_-14px_rgba(147,129,255,0.24),inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#161513] dark:text-white">
                    Note to Developer
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#57544D] dark:text-[#A1A1A1]">
                    Suggest a feature, report a bug, or leave a quick note.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#F8F7FF] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/55 dark:bg-[#9381FF]/15 dark:text-[#B8B8FF] dark:ring-[#9381FF]/30">
                  {remainingNotes}/3 today
                </span>
              </div>

              {!feedbackTableReady ? (
                <p className="mt-4 rounded-2xl bg-amber-500/10 p-3 text-[12px] text-amber-800 ring-1 ring-inset ring-amber-500/25 dark:text-amber-200">
                  Feedback inbox is being initialized. Run{" "}
                  <code className="font-mono">docs/sql/06_feature_requests.sql</code>{" "}
                  in Supabase SQL Editor to enable submissions.
                </p>
              ) : (
                <form onSubmit={handleSubmitFeedback} className="mt-4 space-y-3">
                  <div className="flex items-center gap-1.5 rounded-full bg-[#F8F7FF] p-1 ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-black/60 dark:ring-white/[0.1]">
                    {[
                      { id: "FEATURE", label: "Feature" },
                      { id: "BUG", label: "Bug" },
                      { id: "NOTE", label: "Note" },
                    ].map((opt) => {
                      const active = feedbackCategory === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFeedbackCategory(opt.id)}
                          className={`flex-1 cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                            active
                              ? "bg-[#9381FF] text-white shadow-xs"
                              : "text-[#57544D] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <textarea
                      rows={3}
                      maxLength={800}
                      required
                      value={feedbackMessage}
                      onChange={(e) => {
                        setFeedbackMessage(e.target.value);
                        setFeedbackStatus(null);
                      }}
                      placeholder="What should we build or fix next in JCB Niwas?"
                      className="w-full resize-none rounded-2xl bg-[#F8F7FF] p-3.5 text-[13px] text-[#161513] outline-none ring-1 ring-inset ring-[#B8B8FF]/45 transition-[background-color,box-shadow] placeholder:text-[#57544D]/60 focus:bg-white focus:ring-[#9381FF] dark:bg-black/60 dark:text-white dark:ring-white/[0.1] dark:placeholder:text-[#A1A1A1]/50 dark:focus:bg-black dark:focus:ring-[#9381FF]"
                    />
                    <div className="mt-1 flex justify-end px-1 font-mono text-[10.5px] text-[#57544D] dark:text-[#A1A1A1]">
                      {feedbackMessage.length}/800
                    </div>
                  </div>

                  {feedbackStatus && (
                    <p
                      role={feedbackStatus.type === "error" ? "alert" : "status"}
                      className={`px-1 text-[12px] ${
                        feedbackStatus.type === "error"
                          ? "text-[#E5484D]"
                          : "text-[#269a5a]"
                      }`}
                    >
                      {feedbackStatus.text}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={feedbackBusy || remainingNotes <= 0}
                    className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#9381FF] text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {feedbackBusy ? (
                      <LiquidDots size="xs" className="text-white" />
                    ) : (
                      "Send to Developer"
                    )}
                  </button>
                </form>
              )}

              {feedbackList.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-dashed border-[#161513]/[0.1] pt-3.5 dark:border-white/[0.1]">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                    Your Recent Notes
                  </p>
                  {feedbackList.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#F8F7FF] p-3 ring-1 ring-inset ring-[#B8B8FF]/35 dark:bg-black/50 dark:ring-white/[0.08]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase text-[#9381FF]">
                          {item.category}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${
                            item.status === "done"
                              ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                              : item.status === "planned"
                                ? "bg-[#9381FF]/15 text-[#5b47d6] dark:text-[#B8B8FF]"
                                : "bg-[#161513]/[0.06] text-[#57544D] dark:bg-white/[0.08] dark:text-[#A1A1A1]"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-[#161513] dark:text-white/90">
                        {item.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Notifications Drawer (below Request a Feature) */}
        <AnimatePresence initial={false}>
          {openNotifications && (
            <motion.div
              key="profile-notifications"
              initial={
                reduced
                  ? false
                  : { opacity: 0, y: 12, filter: "blur(4px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced
                  ? undefined
                  : { opacity: 0, y: 8, filter: "blur(4px)" }
              }
              transition={{ duration: 0.3, ease: EASE }}
              className="mt-5 w-full max-w-[380px] rounded-3xl bg-white p-5 ring-1 ring-[#B8B8FF]/55 shadow-[0_1px_2px_rgba(22,21,19,0.05),0_16px_40px_-14px_rgba(147,129,255,0.26),0_8px_20px_-12px_rgba(22,21,19,0.12)] dark:bg-[#171717] dark:ring-[#9381FF]/30 dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.92),0_10px_28px_-14px_rgba(147,129,255,0.24),inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              <div className="flex items-center justify-between gap-2 pb-3">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#161513] dark:text-white">
                    Notifications
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#57544D] dark:text-[#A1A1A1]">
                    Full archive of updates &amp; hostel notices. Swipe a card to mark read.
                  </p>
                </div>
              </div>

              <NotificationsPanelBody
                mode="archive"
                defaultSignedIn={Boolean(profile?.id)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact 3D Hover QR Stamp Section */}
        <ShareAppCard className="mt-7 w-full max-w-[380px]" />
      </Container>
    </section>
  );
}
