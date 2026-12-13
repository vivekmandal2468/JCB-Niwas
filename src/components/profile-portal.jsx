"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/container";
import { LiquidDots, Loader } from "@/components/loader";
import { ProfileMenu } from "@/components/profile-menu";
import { isSoundEnabled, playCue, setSoundPreference } from "@/lib/sound";
import { createClient } from "@/lib/supabase/client";

const ROLE_LABELS = {
  student: "Student",
  admin: "Admin",
  super_admin: "Super Admin",
};

const EASE = [0.22, 1, 0.36, 1];

function syncFavicon(dark) {
  let link = document.getElementById("jcb-favicon");
  if (!link) {
    link = document.createElement("link");
    link.id = "jcb-favicon";
    link.rel = "icon";
    link.type = "image/svg+xml";
    document.head.appendChild(link);
  }
  link.setAttribute("href", dark ? "/icon-dark.svg" : "/icon-light.svg");
}

function applyGlobalTheme(nextTheme) {
  if (typeof window === "undefined") return;

  if (nextTheme === "system") {
    window.localStorage.removeItem("jcb-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", prefersDark);
    syncFavicon(prefersDark);
    return;
  }

  const isDark = nextTheme === "dark";
  window.localStorage.setItem("jcb-theme", isDark ? "dark" : "light");
  document.documentElement.classList.toggle("dark", isDark);
  syncFavicon(isDark);
}

export function ProfilePortal({ initialProfile }) {
  const router = useRouter();
  const reduced = !!useReducedMotion();
  const supabase = useMemo(() => createClient(), []);

  const [profile, setProfile] = useState(initialProfile);
  const [theme, setTheme] = useState("light");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [editingDetails, setEditingDetails] = useState(!initialProfile?.room_no);
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? "");
  const [roomNo, setRoomNo] = useState(initialProfile?.room_no ?? "");
  const [phone, setPhone] = useState(initialProfile?.phone ?? "");

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [feedNotice, setFeedNotice] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("jcb-theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
    } else {
      setTheme("system");
    }
    setSoundEnabled(isSoundEnabled());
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
          setFeedNotice(false);
          setEditingDetails((prev) => !prev);
        },
      },
      {
        label: "Hostel directory",
        icon: "pin",
        onSelect: () => router.push("/#directory"),
      },
      {
        label: "Problem feed (Phase 2)",
        icon: "activity",
        onSelect: () => setFeedNotice((prev) => !prev),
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

          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
            Resident Profile
          </span>
        </div>

        {/* Customized Motion Brew ProfileMenu */}
        <ProfileMenu
          name={profile?.full_name || "JCB Resident"}
          email={profile?.email || ""}
          avatar={profile?.avatar_url ?? null}
          roleBadge={ROLE_LABELS[profile?.role] ?? "Student"}
          subtitle={subtitleParts.join(" · ") || "Complete your room number"}
          groups={menuGroups}
          theme={theme}
          onThemeChange={handleThemeChange}
          soundEnabled={soundEnabled}
          onSoundChange={handleSoundChange}
          onSignOut={handleSignOut}
          signOutBusy={signingOut}
          className="w-full max-w-[380px]"
        />

        {/* Phase 2 Notice for Problem Feed */}
        <AnimatePresence>
          {feedNotice && (
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 6, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="mt-4 w-full max-w-[380px] rounded-2xl bg-[#F5F5F5] px-4 py-3 text-center text-[12.5px] leading-relaxed text-[#57544D] ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-[#171717] dark:text-[#A1A1A1] dark:ring-white/[0.1]"
            >
              The <strong className="text-[#161513] dark:text-white">8th-Semester Problem Feed</strong> is next phase — right after your Profile &amp; Admin console are finished.
            </motion.div>
          )}
        </AnimatePresence>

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
              className="mt-5 w-full max-w-[380px] rounded-3xl bg-white p-5 ring-1 ring-[#161513]/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.14)] dark:bg-[#171717] dark:ring-white/[0.1] dark:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.85)]"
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
        </AnimatePresence>
      </Container>
    </section>
  );
}
