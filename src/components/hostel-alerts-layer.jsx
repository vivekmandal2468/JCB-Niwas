"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Megaphone, Sparkles, WifiOff, CheckCircle2, Home } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ToastStack } from "@/components/toast-stack";
import {
  notifyToast,
  REFRESH_ALERTS_EVENT,
  TOAST_EVENT,
} from "@/lib/notify";
import { playCue } from "@/lib/sound";

const SEEN_ANN_KEY = "jcb-seen-announcements";
const SEEN_VERIFY_KEY = "jcb-seen-verify-popup";
const READ_ALERTS_KEY = "jcb-read-alert-ids";

function readList(key) {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key, items) {
  try {
    window.localStorage.setItem(key, JSON.stringify(items.slice(-50)));
  } catch {
    // Ignore storage quota issues
  }
}

function useSharedAlertsDigest() {
  const pathname = usePathname();
  const [digest, setDigest] = useState({
    signedIn: false,
    needsRoomNumber: false,
    announcements: [],
    resolvedTickets: [],
    notedTickets: [],
    featureUpdates: [],
  });

  const loadDigest = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data) setDigest(data);
    } catch {
      // Offline or aborted safely ignored
    }
  }, []);

  useEffect(() => {
    void loadDigest();
  }, [pathname, loadDigest]);

  useEffect(() => {
    const onRefresh = () => {
      void loadDigest();
    };
    window.addEventListener(REFRESH_ALERTS_EVENT, onRefresh);
    return () => window.removeEventListener(REFRESH_ALERTS_EVENT, onRefresh);
  }, [loadDigest]);

  return { digest, reload: loadDigest };
}

/**
 * Compact Bell icon button + slide-down notification drawer for /, /feed, and /profile.
 */
export function NotificationBell({ className = "" }) {
  const reduced = !!useReducedMotion();
  const { digest } = useSharedAlertsDigest();
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState([]);
  const panelRef = useRef(null);

  useEffect(() => {
    setReadIds(readList(READ_ALERTS_KEY));
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [open]);

  if (!digest.signedIn) return null;

  const items = [
    ...digest.announcements.map((a) => ({
      id: `ann-${a.id}-${a.updated_at || a.created_at}`,
      kind: a.priority === "urgent" ? "urgent" : "announcement",
      title: a.title,
      body: a.body,
      href: "/feed",
      cta: "Open Feed",
    })),
    ...digest.resolvedTickets.map((t) => ({
      id: `res-${t.id}`,
      kind: "verify",
      title: `Verify fix: ${t.title}`,
      body: "Staff marked this resolved. Confirm or reject before 24h auto-close.",
      href: "/feed",
      cta: "Verify Now",
    })),
    ...digest.notedTickets.map((t) => ({
      id: `note-${t.id}-${t.admin_note_at || ""}`,
      kind: "note",
      title: `Staff update: ${t.title}`,
      body: t.admin_note,
      href: "/feed",
      cta: "View Ticket",
    })),
    ...digest.featureUpdates.map((f) => ({
      id: `feat-${f.id}-${f.status}`,
      kind: "feature",
      title: `Developer marked note as ${f.status}`,
      body: f.message,
      href: "/profile",
      cta: "View in Profile",
    })),
    ...(digest.needsRoomNumber
      ? [
          {
            id: "room-missing",
            kind: "room",
            title: "Complete your room number",
            body: "Add your room number in Profile so staff know where to send repairs.",
            href: "/profile",
            cta: "Update Room",
          },
        ]
      : []),
  ];

  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length;

  function markAllRead() {
    const next = Array.from(new Set([...readIds, ...items.map((i) => i.id)]));
    setReadIds(next);
    writeList(READ_ALERTS_KEY, next);
  }

  return (
    <div ref={panelRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => {
          playCue("select", { emphasis: "subtle" });
          setOpen((prev) => !prev);
        }}
        className="relative grid size-9 cursor-pointer place-items-center rounded-full bg-[#F8F7FF] text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 transition-colors duration-200 hover:bg-[#B8B8FF]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9381FF] dark:bg-[#171717] dark:text-[#FAFAFA] dark:ring-white/[0.08] dark:hover:bg-white/[0.12]"
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-[#9381FF] px-1 font-mono text-[9.5px] font-semibold leading-4 text-white ring-2 ring-white dark:ring-black">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={
              reduced ? false : { opacity: 0, y: 8, scale: 0.97, filter: "blur(4px)" }
            }
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={
              reduced ? undefined : { opacity: 0, y: 6, scale: 0.97, filter: "blur(4px)" }
            }
            transition={{ duration: 0.2 }}
            className="absolute right-0 top-11 z-50 w-[310px] max-w-[calc(100vw-2rem)] rounded-3xl bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_18px_40px_-14px_rgba(0,0,0,0.25)] ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.12]"
          >
            <div className="flex items-center justify-between px-1 pb-2.5">
              <span className="text-[13px] font-semibold text-[#161513] dark:text-white">
                Notifications
              </span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="cursor-pointer font-mono text-[10.5px] text-[#9381FF] hover:underline dark:text-[#B8B8FF]"
                >
                  Mark all read
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <p className="rounded-2xl bg-[#F8F7FF] px-3 py-5 text-center text-[12px] text-[#57544D] dark:bg-black/40 dark:text-[#A1A1A1]">
                You&rsquo;re all caught up.
              </p>
            ) : (
              <div className="max-h-[320px] space-y-2 overflow-y-auto pr-0.5">
                {items.map((item) => {
                  const isUnread = !readIds.includes(item.id);
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => {
                        if (isUnread) {
                          const next = [...readIds, item.id];
                          setReadIds(next);
                          writeList(READ_ALERTS_KEY, next);
                        }
                        setOpen(false);
                      }}
                      className={`block rounded-2xl p-2.5 ring-1 ring-inset transition-colors ${
                        isUnread
                          ? "bg-[#F8F7FF] ring-[#B8B8FF]/55 hover:bg-[#EFEFFE] dark:bg-[#9381FF]/12 dark:ring-[#9381FF]/35 dark:hover:bg-[#9381FF]/20"
                          : "bg-white ring-[#161513]/[0.06] hover:bg-[#F8F7FF] dark:bg-black/40 dark:ring-white/[0.08] dark:hover:bg-white/[0.06]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-[#161513] dark:text-white">
                          {item.title}
                        </span>
                        {isUnread && (
                          <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#9381FF]" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
                        {item.body}
                      </p>
                      <span className="mt-1 inline-block font-mono text-[10px] font-medium text-[#9381FF] dark:text-[#B8B8FF]">
                        {item.cta} →
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Global Motion Brew ToastStack, Offline Indicator, and One-Time Urgent Popups
 * (Announcements + Verify-Fix Reminder). Mounted once in RootLayout.
 */
export function HostelAlertsLayer() {
  const reduced = !!useReducedMotion();
  const pathname = usePathname();
  const toastRef = useRef(null);
  const { digest } = useSharedAlertsDigest();

  const [offline, setOffline] = useState(false);
  const [popupAnnouncement, setPopupAnnouncement] = useState(null);
  const [popupVerifyTicket, setPopupVerifyTicket] = useState(null);

  useEffect(() => {
    const onToast = (e) => {
      if (e?.detail?.title) {
        toastRef.current?.push(e.detail);
      }
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      setOffline(false);
      notifyToast({
        kind: "success",
        title: "Back online",
        description: "Connection restored.",
        duration: 3000,
      });
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  // Show unseen Announcement popup once per version (updated_at)
  useEffect(() => {
    if (!digest.signedIn || pathname.startsWith("/admin")) return;
    const seen = readList(SEEN_ANN_KEY);
    const nextAnn = digest.announcements.find(
      (a) => !seen.includes(`${a.id}:${a.updated_at || a.created_at}`),
    );
    if (nextAnn) {
      setPopupAnnouncement(nextAnn);
      return;
    }

    // If no unseen announcement, remind student once if a resolved ticket awaits verification
    if (!pathname.startsWith("/feed") && digest.resolvedTickets.length > 0) {
      const seenVerify = readList(SEEN_VERIFY_KEY);
      const pending = digest.resolvedTickets.find((t) => !seenVerify.includes(t.id));
      if (pending) {
        setPopupVerifyTicket(pending);
      }
    }
  }, [digest, pathname]);

  function dismissAnnouncementPopup() {
    if (!popupAnnouncement) return;
    const key = `${popupAnnouncement.id}:${popupAnnouncement.updated_at || popupAnnouncement.created_at}`;
    writeList(SEEN_ANN_KEY, [...readList(SEEN_ANN_KEY), key]);
    setPopupAnnouncement(null);
  }

  function dismissVerifyPopup() {
    if (!popupVerifyTicket) return;
    writeList(SEEN_VERIFY_KEY, [...readList(SEEN_VERIFY_KEY), popupVerifyTicket.id]);
    setPopupVerifyTicket(null);
  }

  return (
    <>
      {/* Offline Banner */}
      <AnimatePresence>
        {offline && (
          <motion.div
            initial={reduced ? false : { opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -12 }}
            role="status"
            className="fixed inset-x-0 top-3 z-[85] mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full bg-[#E5484D] px-4 py-2 text-[12px] font-medium text-white shadow-lg"
          >
            <WifiOff className="size-3.5 shrink-0" />
            <span>You&rsquo;re offline — actions will retry once reconnected</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Motion Brew ToastStack (floats cleanly at top center when active) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 sm:bottom-24">
        <ToastStack
          ref={toastRef}
          initial={[]}
          duration={4500}
          triggers={false}
          hideEmpty
          className="w-[360px] max-w-full"
        />
      </div>

      {/* One-time Official Announcement Popup */}
      <AnimatePresence>
        {popupAnnouncement && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Official hostel announcement"
            className="fixed inset-0 z-[75] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={dismissAnnouncementPopup}
          >
            <motion.div
              initial={
                reduced ? false : { opacity: 0, scale: 0.96, y: 12, filter: "blur(4px)" }
              }
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced ? undefined : { opacity: 0, scale: 0.96, y: 8, filter: "blur(4px)" }
              }
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[390px] rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-[#B8B8FF]/60 dark:bg-[#171717] dark:ring-[#9381FF]/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.04em] ${
                    popupAnnouncement.priority === "urgent"
                      ? "bg-[#E5484D]/12 text-[#B4232C] dark:bg-[#E5484D]/20 dark:text-[#ff9da0]"
                      : "bg-[#9381FF]/15 text-[#5b47d6] dark:bg-[#9381FF]/25 dark:text-[#B8B8FF]"
                  }`}
                >
                  <Megaphone className="size-3" />
                  {popupAnnouncement.priority === "urgent"
                    ? "Urgent Notice"
                    : "Hostel Announcement"}
                </span>
                <span className="font-mono text-[10.5px] text-[#57544D] dark:text-[#A1A1A1]">
                  {popupAnnouncement.author?.full_name || "Hostel Staff"}
                </span>
              </div>

              <h3 className="mt-3 text-[17px] font-semibold tracking-tight text-[#161513] dark:text-white">
                {popupAnnouncement.title}
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
                {popupAnnouncement.body}
              </p>

              <div className="mt-5 flex items-center justify-end gap-2">
                <Link
                  href="/feed"
                  onClick={dismissAnnouncementPopup}
                  className="inline-flex h-9 items-center rounded-full bg-[#F8F7FF] px-4 text-[12.5px] font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/55 hover:bg-[#B8B8FF]/25 dark:bg-white/[0.08] dark:text-white dark:ring-white/[0.12]"
                >
                  View in Feed
                </Link>
                <button
                  type="button"
                  onClick={dismissAnnouncementPopup}
                  className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#9381FF] px-4 text-[12.5px] font-medium text-white hover:opacity-90"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Verify-Fix Reminder Popup (when student has a resolved ticket awaiting confirmation) */}
      <AnimatePresence>
        {!popupAnnouncement && popupVerifyTicket && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Verify repair reminder"
            className="fixed inset-0 z-[75] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={dismissVerifyPopup}
          >
            <motion.div
              initial={
                reduced ? false : { opacity: 0, scale: 0.96, y: 12, filter: "blur(4px)" }
              }
              animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced ? undefined : { opacity: 0, scale: 0.96, y: 8, filter: "blur(4px)" }
              }
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[390px] rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-[#161513]/[0.1] dark:bg-[#171717] dark:ring-white/[0.12]"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-3" />
                Verify Fix Needed
              </span>
              <h3 className="mt-3 text-[16px] font-semibold text-[#161513] dark:text-white">
                {popupVerifyTicket.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
                Hostel staff marked your issue as resolved. Please confirm if it is
                fixed—or reject to reopen—before the 24-hour auto-close timer ends.
              </p>

              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={dismissVerifyPopup}
                  className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[12.5px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/[0.1] dark:text-[#A1A1A1] dark:ring-white/[0.12]"
                >
                  Later
                </button>
                <Link
                  href="/feed"
                  onClick={dismissVerifyPopup}
                  className="inline-flex h-9 items-center rounded-full bg-[#9381FF] px-4 text-[12.5px] font-medium text-white hover:opacity-90"
                >
                  Review in Feed
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * Compact subtle reminder banner shown inside Profile / Feed if student room_no is empty.
 */
export function MissingRoomReminder({ className = "" }) {
  const { digest } = useSharedAlertsDigest();
  const [dismissed, setDismissed] = useState(false);

  if (!digest.signedIn || !digest.needsRoomNumber || dismissed) return null;

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl bg-[#F8F7FF] px-3.5 py-2.5 text-[12px] ring-1 ring-inset ring-[#B8B8FF]/55 dark:bg-[#9381FF]/12 dark:ring-[#9381FF]/35 ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2 text-[#161513] dark:text-white">
        <Home className="size-3.5 shrink-0 text-[#9381FF]" />
        <span className="truncate">
          Add your room number so staff know where to attend your issues.
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/profile"
          className="font-mono text-[11px] font-semibold text-[#9381FF] hover:underline dark:text-[#B8B8FF]"
        >
          Add
        </Link>
        <button
          type="button"
          aria-label="Dismiss reminder"
          onClick={() => setDismissed(true)}
          className="cursor-pointer text-[#57544D] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
        >
          ×
        </button>
      </div>
    </div>
  );
}
