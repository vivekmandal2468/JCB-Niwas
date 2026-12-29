"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Home, Megaphone, WifiOff, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SwipeActionCard, SwipeDismissCard } from "@/components/swipe-dismiss";
import { ToastStack } from "@/components/toast-stack";
import {
  notifyToast,
  REFRESH_ALERTS_EVENT,
  TOAST_EVENT,
} from "@/lib/notify";
import { playCue } from "@/lib/sound";
import { getTicketFloorLabel, MAX_REOPEN_COUNT } from "@/lib/tickets";

const READ_ALERTS_KEY = "jcb-read-alert-ids";
const DISMISSED_ALERTS_KEY = "jcb-dismissed-alert-ids-v2";
const STACK_SEEN_NOTICES_KEY = "jcb-stack-seen-notices";
const TOASTED_ALERTS_KEY = "jcb-toasted-alert-ids";
const READ_ALERTS_EVENT = "jcb-alerts-read";

const INITIAL_DIGEST = {
  signedIn: false,
  needsRoomNumber: false,
  announcements: [],
  resolvedTickets: [],
  notedTickets: [],
  featureUpdates: [],
  reopenedTickets: [],
  newOpenTickets: [],
  staleTickets: [],
  reportedTickets: [],
  newDevNotes: [],
};

// Browser-only shared digest cache so opening popovers or navigating between
// /feed and /profile never resets alerts to empty arrays.
let clientDigest = INITIAL_DIGEST;
let inFlightDigestFetch = null;
let lastDigestFetchAt = 0;
const DIGEST_REFRESH_COOLDOWN_MS = 15000;
const digestSubscribers = new Set();

function emitDigest(next) {
  if (typeof window === "undefined") return;
  clientDigest = next;
  digestSubscribers.forEach((cb) => cb(clientDigest));
}

export function seedHostelDigest(partial) {
  if (typeof window === "undefined" || !partial) return;
  emitDigest({
    ...clientDigest,
    ...partial,
  });
}

async function fetchSharedDigest() {
  if (typeof window === "undefined") return;
  if (inFlightDigestFetch) return inFlightDigestFetch;
  lastDigestFetchAt = Date.now();
  inFlightDigestFetch = fetch("/api/notifications", { cache: "no-store" })
    .then((res) => (res.ok ? res.json().catch(() => null) : null))
    .then((data) => {
      if (data) emitDigest(data);
      return data;
    })
    .catch(() => null)
    .finally(() => {
      inFlightDigestFetch = null;
    });
  return inFlightDigestFetch;
}

export function formatRelativeTime(iso) {
  if (!iso) return "";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";
  const diffMin = Math.floor((Date.now() - time) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(new Date(iso).getFullYear() !== new Date().getFullYear()
      ? { year: "numeric" }
      : {}),
  });
}

export function formatFullDateTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NoticeDetailModal({
  notice,
  onClose,
  onMarkCleared,
  showMarkCleared = false,
  isCleared = false,
}) {
  const reduced = !!useReducedMotion();

  useEffect(() => {
    if (!notice) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [notice, onClose]);

  const urgent = notice?.priority === "urgent";
  const authorLabel =
    notice?.author?.full_name ||
    (typeof notice?.author === "string" ? notice.author : "") ||
    "Hostel Office";
  const createdIso = notice?.createdAt || notice?.created_at || notice?.updated_at;
  const expiresIso = notice?.expiresAt || notice?.expires_at;

  return (
    <AnimatePresence>
      {notice && (
        <motion.div
          key={notice.id || "notice-detail-modal"}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[3px] sm:items-center sm:p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notice-detail-title"
            initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[460px] rounded-[24px] p-5 ring-1 ring-inset ${
              urgent
                ? "bg-white ring-[#E5484D]/35 shadow-[0_24px_60px_-14px_rgba(229,72,77,0.35),0_8px_24px_-8px_rgba(0,0,0,0.2)] dark:bg-[#171717] dark:ring-[#E5484D]/45 dark:shadow-[0_28px_64px_-12px_rgba(0,0,0,0.95)]"
                : "bg-white ring-[#B8B8FF]/55 shadow-[0_24px_60px_-14px_rgba(147,129,255,0.35),0_8px_24px_-8px_rgba(0,0,0,0.18)] dark:bg-[#171717] dark:ring-[#9381FF]/35 dark:shadow-[0_28px_64px_-12px_rgba(0,0,0,0.95)]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {urgent ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E5484D]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#B4232C] dark:bg-[#E5484D]/22 dark:text-[#ff9da0]">
                    <Megaphone className="size-3" />
                    Urgent Notice
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#9381FF]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#5b47d6] dark:bg-[#9381FF]/22 dark:text-[#B8B8FF]">
                    <Megaphone className="size-3" />
                    Hostel Notice
                  </span>
                )}
                {createdIso && (
                  <span className="font-mono text-[10px] text-[#57544D] dark:text-[#A1A1A1]">
                    {formatFullDateTime(createdIso)}
                  </span>
                )}
              </div>

              <button
                type="button"
                aria-label="Close notice"
                onClick={onClose}
                className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-[#57544D] transition-colors hover:bg-[#161513]/[0.06] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            <h3
              id="notice-detail-title"
              className="mt-3 text-[16px] font-semibold leading-snug tracking-tight text-[#161513] dark:text-white"
            >
              {notice.title}
            </h3>

            <div className="mt-3 max-h-[55vh] overflow-y-auto pr-1 text-[13.5px] leading-relaxed whitespace-pre-wrap break-words text-[#3f3c37] dark:text-[#D4D4D8]">
              {notice.body}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#161513]/[0.08] pt-3 dark:border-white/[0.08]">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#57544D] dark:text-[#A1A1A1]">
                <span>Posted by {authorLabel}</span>
                {expiresIso && (
                  <span>· Expires {formatFullDateTime(expiresIso)}</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {showMarkCleared && !isCleared && onMarkCleared && (
                  <button
                    type="button"
                    onClick={onMarkCleared}
                    className="cursor-pointer rounded-full bg-[#9381FF]/14 px-3 py-1.5 text-[11.5px] font-medium text-[#5b47d6] transition-colors hover:bg-[#9381FF]/22 dark:bg-[#9381FF]/22 dark:text-[#B8B8FF] dark:hover:bg-[#9381FF]/32"
                  >
                    Mark cleared
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-full bg-[#161513]/[0.06] px-3.5 py-1.5 text-[11.5px] font-medium text-[#161513] transition-colors hover:bg-[#161513]/[0.1] dark:bg-white/[0.1] dark:text-white dark:hover:bg-white/[0.16]"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function getAnnouncementAlertId(ann) {
  return `ann-${ann.id}-${ann.updated_at || ann.created_at || ""}`;
}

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
    window.localStorage.setItem(key, JSON.stringify(items.slice(-250)));
  } catch {
    // Ignore storage quota issues
  }
}

function useSharedAlertsDigest() {
  const pathname = usePathname();
  const [digest, setDigest] = useState(() =>
    typeof window !== "undefined" ? clientDigest : INITIAL_DIGEST,
  );

  const loadDigest = useCallback(() => {
    void fetchSharedDigest();
  }, []);

  useEffect(() => {
    setDigest(clientDigest);
    digestSubscribers.add(setDigest);
    void fetchSharedDigest();
    return () => {
      digestSubscribers.delete(setDigest);
    };
  }, [pathname]);

  useEffect(() => {
    const onRefresh = () => {
      void fetchSharedDigest();
    };
    const onResume = () => {
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastDigestFetchAt < DIGEST_REFRESH_COOLDOWN_MS) return;
      void fetchSharedDigest();
    };
    window.addEventListener(REFRESH_ALERTS_EVENT, onRefresh);
    window.addEventListener("focus", onResume);
    document.addEventListener("visibilitychange", onResume);
    return () => {
      window.removeEventListener(REFRESH_ALERTS_EVENT, onRefresh);
      window.removeEventListener("focus", onResume);
      document.removeEventListener("visibilitychange", onResume);
    };
  }, []);

  return { digest, reload: loadDigest };
}

/**
 * Shared client notification list + unread helpers for Feed Bell & Profile menu.
 */
export function useHostelNotifications(options = {}) {
  const { defaultSignedIn = false, fallbackAnnouncements = [] } = options;
  const { digest, reload } = useSharedAlertsDigest();
  const [readIds, setReadIds] = useState([]);
  const [dismissedIds, setDismissedIds] = useState([]);
  const [stackSeenIds, setStackSeenIds] = useState([]);

  useEffect(() => {
    const sync = () => {
      setReadIds(readList(READ_ALERTS_KEY));
      setDismissedIds(readList(DISMISSED_ALERTS_KEY));
      setStackSeenIds(readList(STACK_SEEN_NOTICES_KEY));
    };
    sync();
    window.addEventListener(READ_ALERTS_EVENT, sync);
    return () => window.removeEventListener(READ_ALERTS_EVENT, sync);
  }, []);

  const isSignedIn = digest.signedIn || defaultSignedIn;
  const effectiveAnnouncements =
    digest.announcements.length > 0 ? digest.announcements : fallbackAnnouncements;

  const allActivityItems = useMemo(
    () =>
      isSignedIn
        ? [
            ...(digest.reopenedTickets ?? []).map((t) => ({
              id: `staff-reopen-${t.id}-${t.reopen_count || 1}`,
              kind: "reopened",
              priority: "urgent",
              toastKind: "warning",
              title: `Issue reopened: ${t.title}`,
              body: `Resident rejected fix (${t.reopen_count ?? 1}/${MAX_REOPEN_COUNT}) · ${getTicketFloorLabel(t.floor)} · ${t.spot}`,
              createdAt: t.updated_at,
              href: `/feed?ticket=${t.id}`,
              cta: "Review Issue",
            })),
            ...(digest.reportedTickets ?? []).map((r) => ({
              id: `staff-report-${r.ticketId}-${r.count}`,
              kind: "report",
              priority: "urgent",
              toastKind: "warning",
              title: `Reported post (${r.count}): ${r.title}`,
              body: r.latestReason || "Flagged by a resident for review.",
              createdAt: r.latestAt,
              href: "/admin?tab=reported",
              cta: "Open Reported",
            })),
            ...(digest.staleTickets ?? []).map((t) => ({
              id: `staff-stale-${t.id}`,
              kind: "stale",
              toastKind: "warning",
              title: `Pending >3 days: ${t.title}`,
              body: `${getTicketFloorLabel(t.floor)} · ${t.spot} · Needs staff follow-up.`,
              createdAt: t.created_at,
              href: `/feed?ticket=${t.id}`,
              cta: "View Issue",
            })),
            ...(digest.newOpenTickets ?? []).map((t) => ({
              id: `staff-open-${t.id}`,
              kind: "new_open",
              toastKind: "info",
              title: `New issue: ${t.title}`,
              body: `${getTicketFloorLabel(t.floor)} · ${t.spot}${t.upvote_count > 1 ? ` · ${t.upvote_count} upvotes` : ""}`,
              createdAt: t.created_at,
              href: `/feed?ticket=${t.id}`,
              cta: "Respond",
            })),
            ...(digest.newDevNotes ?? []).map((f) => ({
              id: `staff-devnote-${f.id}`,
              kind: "devnote",
              toastKind: "info",
              title: `New ${f.category} note`,
              body: f.message,
              createdAt: f.created_at,
              href: "/admin?tab=feedback",
              cta: "Open Dev Notes",
            })),
            ...digest.resolvedTickets.map((t) => ({
              id: `res-${t.id}`,
              kind: "verify",
              toastKind: "success",
              title: `Verify fix: ${t.title}`,
              body: "Staff marked this resolved. Confirm or reject before 24h auto-close.",
              createdAt: t.resolved_at,
              href: `/feed?ticket=${t.id}`,
              cta: "Verify Now",
            })),
            ...digest.notedTickets.map((t) => ({
              id: `note-${t.id}-${t.admin_note_at || ""}`,
              kind: "note",
              toastKind: "info",
              title: `Staff update: ${t.title}`,
              body: t.admin_note,
              createdAt: t.admin_note_at,
              href: `/feed?ticket=${t.id}`,
              cta: "View Ticket",
            })),
            ...digest.featureUpdates.map((f) => ({
              id: `feat-${f.id}-${f.status}`,
              kind: "feature",
              toastKind: f.status === "done" ? "success" : "info",
              title: `Developer marked note as ${f.status}`,
              body: f.message,
              createdAt: f.created_at,
              href: "/profile",
              cta: "View in Profile",
            })),
            ...(digest.needsRoomNumber
              ? [
                  {
                    id: "room-missing",
                    kind: "room",
                    toastKind: "warning",
                    title: "Complete your room number",
                    body: "Add your room number in Profile so staff know where to send repairs.",
                    href: "/profile",
                    cta: "Update Room",
                  },
                ]
              : []),
          ]
        : [],
    [isSignedIn, digest],
  );

  const allNoticeItems = useMemo(
    () =>
      isSignedIn
        ? effectiveAnnouncements.map((a) => ({
            id: getAnnouncementAlertId(a),
            kind: a.priority === "urgent" ? "urgent" : "announcement",
            priority: a.priority || "normal",
            toastKind: a.priority === "urgent" ? "warning" : "info",
            title: a.title,
            body: a.body,
            author: a.author?.full_name || "Hostel Office",
            createdAt: a.created_at || a.updated_at || null,
            expiresAt: a.expires_at || null,
            href: "/feed",
            cta: "Read Notice",
          }))
        : [],
    [isSignedIn, effectiveAnnouncements],
  );

  const activityItems = useMemo(
    () => allActivityItems.filter((item) => !dismissedIds.includes(item.id)),
    [allActivityItems, dismissedIds],
  );

  const noticeItems = useMemo(
    () => allNoticeItems.filter((item) => !dismissedIds.includes(item.id)),
    [allNoticeItems, dismissedIds],
  );

  const items = useMemo(
    () => [...activityItems, ...noticeItems],
    [activityItems, noticeItems],
  );

  const activityUnreadCount = activityItems.filter(
    (item) => !readIds.includes(item.id),
  ).length;
  const noticeUnreadCount = noticeItems.filter(
    (item) => !readIds.includes(item.id),
  ).length;
  const unreadCount = activityUnreadCount + noticeUnreadCount;

  const markRead = useCallback((id) => {
    const current = readList(READ_ALERTS_KEY);
    if (current.includes(id)) return;
    const next = [...current, id];
    writeList(READ_ALERTS_KEY, next);
    setReadIds(next);
    window.dispatchEvent(new CustomEvent(READ_ALERTS_EVENT));
  }, []);

  const toggleRead = useCallback((id) => {
    const current = readList(READ_ALERTS_KEY);
    const next = current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id];
    writeList(READ_ALERTS_KEY, next);
    setReadIds(next);
    playCue("select", { emphasis: "subtle" });
    window.dispatchEvent(new CustomEvent(READ_ALERTS_EVENT));
  }, []);

  const markAllRead = useCallback(
    (ids) => {
      const targetIds = Array.isArray(ids) ? ids : items.map((i) => i.id);
      const current = readList(READ_ALERTS_KEY);
      const next = Array.from(new Set([...current, ...targetIds]));
      writeList(READ_ALERTS_KEY, next);
      setReadIds(next);
      window.dispatchEvent(new CustomEvent(READ_ALERTS_EVENT));
    },
    [items],
  );

  const markNoticeSeenOnStack = useCallback((ids) => {
    const list = Array.isArray(ids) ? ids : [ids];
    const nextStack = Array.from(
      new Set([...readList(STACK_SEEN_NOTICES_KEY), ...list]),
    );
    const nextRead = Array.from(new Set([...readList(READ_ALERTS_KEY), ...list]));
    const nextToasted = Array.from(
      new Set([...readList(TOASTED_ALERTS_KEY), ...list]),
    );
    writeList(STACK_SEEN_NOTICES_KEY, nextStack);
    writeList(READ_ALERTS_KEY, nextRead);
    writeList(TOASTED_ALERTS_KEY, nextToasted);
    setStackSeenIds(nextStack);
    setReadIds(nextRead);
    window.dispatchEvent(new CustomEvent(READ_ALERTS_EVENT));
  }, []);

  const dismissAlert = useCallback((id) => {
    const nextDismissed = Array.from(new Set([...readList(DISMISSED_ALERTS_KEY), id]));
    const nextRead = Array.from(new Set([...readList(READ_ALERTS_KEY), id]));
    const nextToasted = Array.from(new Set([...readList(TOASTED_ALERTS_KEY), id]));
    writeList(DISMISSED_ALERTS_KEY, nextDismissed);
    writeList(READ_ALERTS_KEY, nextRead);
    writeList(TOASTED_ALERTS_KEY, nextToasted);
    setDismissedIds(nextDismissed);
    setReadIds(nextRead);
    window.dispatchEvent(new CustomEvent(READ_ALERTS_EVENT));
  }, []);

  return {
    digest,
    reload,
    items,
    activityItems,
    noticeItems,
    allActivityItems,
    allNoticeItems,
    dismissedIds,
    readIds,
    stackSeenIds,
    activityUnreadCount,
    noticeUnreadCount,
    unreadCount,
    markRead,
    toggleRead,
    markAllRead,
    markNoticeSeenOnStack,
    dismissAlert,
  };
}

/**
 * Shared segmented Notification list (Updates vs Notices):
 * - mode="feed": Instant inbox on /feed (swipe to clear + optional "Show cleared" + "View all in Profile ->")
 * - mode="archive": Complete non-destructive history on /profile (swipe toggles Read / Unread)
 */
export function NotificationsPanelBody({
  mode = "feed",
  onNavigate,
  stopCardPointerDown = false,
  defaultSignedIn = false,
  fallbackAnnouncements = [],
}) {
  const {
    activityItems,
    noticeItems,
    allActivityItems,
    allNoticeItems,
    dismissedIds,
    readIds,
    activityUnreadCount,
    noticeUnreadCount,
    markRead,
    toggleRead,
    markAllRead,
    dismissAlert,
  } = useHostelNotifications({ defaultSignedIn, fallbackAnnouncements });

  const isArchive = mode === "archive";
  const userPickedTabRef = useRef(false);
  const [section, setSection] = useState("activity");
  const [showCleared, setShowCleared] = useState(false);

  const tabActivityItems = isArchive || showCleared ? allActivityItems : activityItems;
  const tabNoticeItems = isArchive || showCleared ? allNoticeItems : noticeItems;

  useEffect(() => {
    if (userPickedTabRef.current) return;
    if (tabActivityItems.length === 0 && tabNoticeItems.length > 0) {
      setSection("notices");
    }
  }, [tabActivityItems.length, tabNoticeItems.length]);

  const visibleList = section === "notices" ? tabNoticeItems : tabActivityItems;
  const activeFullList = section === "notices" ? allNoticeItems : allActivityItems;
  const activeInboxList = section === "notices" ? noticeItems : activityItems;
  const clearedInTabCount = Math.max(
    0,
    activeFullList.length - activeInboxList.length,
  );
  const activeUnread = activeFullList.filter(
    (item) => !readIds.includes(item.id),
  ).length;

  const [activeNotice, setActiveNotice] = useState(null);

  return (
    <div>
      {/* Clean segmented tabs separating Ticket Updates vs Hostel Notices */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-1 gap-1 rounded-full bg-[#F8F7FF] p-1 ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-black/55 dark:ring-white/[0.08]">
          {[
            {
              id: "activity",
              label: "Updates",
              count: tabActivityItems.length,
              unread: activityUnreadCount,
            },
            {
              id: "notices",
              label: "Notices",
              count: tabNoticeItems.length,
              unread: noticeUnreadCount,
            },
          ].map((tabItem) => {
            const active = section === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => {
                  playCue("select", { emphasis: "subtle" });
                  userPickedTabRef.current = true;
                  setSection(tabItem.id);
                }}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                  active
                    ? "bg-[#9381FF] text-white shadow-[0_2px_8px_-2px_rgba(147,129,255,0.55)]"
                    : "text-[#57544D] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
                }`}
              >
                <span>{tabItem.label}</span>
                {tabItem.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 font-mono text-[9.5px] leading-4 ${
                      active
                        ? "bg-white/20 text-white"
                        : tabItem.unread > 0
                          ? "bg-[#9381FF]/15 text-[#5b47d6] dark:bg-[#9381FF]/25 dark:text-[#B8B8FF]"
                          : "bg-[#161513]/[0.06] text-[#57544D] dark:bg-white/[0.08] dark:text-[#A1A1A1]"
                    }`}
                  >
                    {tabItem.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeUnread > 0 && (
          <button
            type="button"
            onClick={() => markAllRead(activeFullList.map((i) => i.id))}
            className="shrink-0 cursor-pointer font-mono text-[10px] text-[#9381FF] hover:underline dark:text-[#B8B8FF]"
          >
            Mark read
          </button>
        )}
      </div>

      {isArchive && visibleList.length > 0 && (
        <p className="mb-2 px-1 font-mono text-[10px] text-[#57544D]/75 dark:text-[#A1A1A1]/75">
          Swipe any card to toggle read / unread · Tap notices to read in full
        </p>
      )}

      {visibleList.length === 0 ? (
        <p className="rounded-2xl bg-[#F8F7FF] px-3 py-5 text-center text-[12px] text-[#57544D] dark:bg-black/40 dark:text-[#A1A1A1]">
          {section === "notices"
            ? isArchive
              ? "No active hostel notices."
              : "All notices cleared from feed."
            : isArchive
              ? "No ticket updates yet."
              : "All caught up right now."}
        </p>
      ) : (
        <div
          className={
            isArchive
              ? "-mx-1 space-y-2.5 px-1 py-1"
              : "-mx-1 max-h-[300px] space-y-2.5 overflow-y-auto overflow-x-hidden px-1 py-1"
          }
        >
          <AnimatePresence initial={false}>
            {visibleList.map((item) => {
              const isUnread = !readIds.includes(item.id);
              const isClearedOnFeed = dismissedIds.includes(item.id);
              const isNotice =
                item.kind === "announcement" || item.kind === "urgent";
              const relativeTime = formatRelativeTime(item.createdAt);

              const cardStyleClass = `block w-full text-left rounded-2xl p-2.5 ring-1 ring-inset transition-[background-color,box-shadow] ${
                isUnread
                  ? "bg-[#F8F7FF] ring-[#B8B8FF]/65 shadow-[0_1px_2px_rgba(22,21,19,0.04),0_8px_20px_-10px_rgba(147,129,255,0.32)] hover:bg-[#EFEFFE] dark:bg-[#9381FF]/14 dark:ring-[#9381FF]/40 dark:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.85),0_4px_14px_-8px_rgba(147,129,255,0.22),inset_0_1px_0_rgba(255,255,255,0.05)] dark:hover:bg-[#9381FF]/22"
                  : "bg-white ring-[#161513]/[0.07] shadow-[0_1px_2px_rgba(22,21,19,0.04),0_4px_12px_-6px_rgba(22,21,19,0.08)] hover:bg-[#F8F7FF] dark:bg-black/45 dark:ring-white/[0.09] dark:shadow-[0_6px_16px_-8px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.04)] dark:hover:bg-white/[0.06]"
              }`;

              const cardInner = (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      {item.priority === "urgent" && (
                        <span className="shrink-0 rounded-full bg-[#E5484D]/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#B4232C] dark:bg-[#E5484D]/22 dark:text-[#ff9da0]">
                          Urgent
                        </span>
                      )}
                      <span className="truncate text-[12.5px] font-semibold text-[#161513] dark:text-white">
                        {item.title}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {(isArchive || showCleared) && isClearedOnFeed && (
                        <span className="rounded-full bg-[#161513]/[0.05] px-1.5 py-0.5 font-mono text-[9px] text-[#57544D] dark:bg-white/[0.08] dark:text-[#A1A1A1]">
                          Cleared
                        </span>
                      )}
                      {isUnread && (
                        <span className="size-1.5 shrink-0 rounded-full bg-[#9381FF]" />
                      )}
                    </div>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
                    {item.body}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-medium text-[#9381FF] dark:text-[#B8B8FF]">
                      {item.cta} →
                    </span>
                    <span className="truncate font-mono text-[9.5px] text-[#57544D]/80 dark:text-[#A1A1A1]/80">
                      {[item.author, relativeTime].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                </>
              );

              const cardBody = isNotice ? (
                <button
                  type="button"
                  onClick={() => {
                    playCue("select", { emphasis: "subtle" });
                    if (isUnread) markRead(item.id);
                    setActiveNotice(item);
                  }}
                  className={`cursor-pointer ${cardStyleClass}`}
                >
                  {cardInner}
                </button>
              ) : (
                <Link
                  href={item.href}
                  onClick={() => {
                    if (isUnread) markRead(item.id);
                    onNavigate?.();
                  }}
                  className={cardStyleClass}
                >
                  {cardInner}
                </Link>
              );

              if (isArchive) {
                return (
                  <SwipeActionCard
                    key={item.id}
                    onPointerDown={
                      stopCardPointerDown ? (e) => e.stopPropagation() : undefined
                    }
                    onSwipe={() => toggleRead(item.id)}
                  >
                    {cardBody}
                  </SwipeActionCard>
                );
              }

              return (
                <SwipeDismissCard
                  key={item.id}
                  disabled={isClearedOnFeed}
                  onPointerDown={
                    stopCardPointerDown ? (e) => e.stopPropagation() : undefined
                  }
                  onDismiss={() => dismissAlert(item.id)}
                >
                  {cardBody}
                </SwipeDismissCard>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Footer for Feed Bell: quick Show Cleared toggle + Full History link in Profile */}
      {!isArchive && (
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-dashed border-[#161513]/[0.08] px-1 pt-2.5 dark:border-white/[0.08]">
          {clearedInTabCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                playCue("select", { emphasis: "subtle" });
                setShowCleared((prev) => !prev);
              }}
              className="cursor-pointer font-mono text-[10px] font-medium text-[#57544D] hover:text-[#9381FF] dark:text-[#A1A1A1] dark:hover:text-[#B8B8FF]"
            >
              {showCleared
                ? "Hide cleared"
                : `Show cleared (${clearedInTabCount})`}
            </button>
          ) : (
            <span className="font-mono text-[10px] text-[#57544D]/70 dark:text-[#A1A1A1]/70">
              Instant inbox
            </span>
          )}

          <Link
            href="/profile?notifications=1"
            onClick={() => onNavigate?.()}
            className="font-mono text-[10.5px] font-medium text-[#9381FF] hover:underline dark:text-[#B8B8FF]"
          >
            View all in Profile →
          </Link>
        </div>
      )}

      <NoticeDetailModal
        notice={activeNotice}
        onClose={() => setActiveNotice(null)}
        showMarkCleared={!isArchive}
        isCleared={!!(activeNotice && dismissedIds.includes(activeNotice.id))}
        onMarkCleared={() => {
          if (!activeNotice) return;
          dismissAlert(activeNotice.id);
          setActiveNotice(null);
        }}
      />
    </div>
  );
}

/**
 * Compact Bell icon button + responsive notification drawer for /feed.
 */
export function NotificationBell({
  className = "",
  defaultSignedIn = false,
  fallbackAnnouncements = [],
}) {
  const reduced = !!useReducedMotion();
  const { digest, unreadCount } = useHostelNotifications({
    defaultSignedIn,
    fallbackAnnouncements,
  });
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!digest.signedIn && !defaultSignedIn) return null;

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
            className="fixed inset-x-3 top-16 z-50 mx-auto max-w-[360px] rounded-3xl bg-white p-3.5 shadow-[0_1px_2px_rgba(22,21,19,0.05),0_18px_44px_-14px_rgba(147,129,255,0.3),0_8px_22px_-10px_rgba(22,21,19,0.12)] ring-1 ring-[#B8B8FF]/55 sm:absolute sm:inset-x-auto sm:left-0 sm:top-11 sm:mx-0 sm:w-[320px] sm:max-w-[calc(100vw-2rem)] dark:bg-[#171717] dark:ring-[#9381FF]/30 dark:shadow-[0_24px_52px_-14px_rgba(0,0,0,0.95),0_12px_30px_-14px_rgba(147,129,255,0.24),inset_0_1px_0_rgba(255,255,255,0.06)]"
          >
            <div className="flex items-center justify-between px-1 pb-2.5">
              <span className="text-[13px] font-semibold text-[#161513] dark:text-white">
                Notifications
              </span>
              <span className="font-mono text-[9.5px] text-[#57544D]/75 dark:text-[#A1A1A1]/75">
                Swipe cards to clear
              </span>
            </div>

            <NotificationsPanelBody
              mode="feed"
              stopCardPointerDown
              defaultSignedIn={defaultSignedIn}
              fallbackAnnouncements={fallbackAnnouncements}
              onNavigate={() => setOpen(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Global swipe-to-dismiss Motion Brew ToastStack and Offline Indicator.
 * Unseen hostel notifications push straight into ToastStack so users can swipe
 * them away instead of dismissing blocking modals. Mounted once in RootLayout.
 */
export function HostelAlertsLayer() {
  const reduced = !!useReducedMotion();
  const pathname = usePathname();
  const router = useRouter();
  const toastRef = useRef(null);
  const { digest, items } = useHostelNotifications();

  const [offline, setOffline] = useState(false);
  const [offlineDismissed, setOfflineDismissed] = useState(false);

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
    const goOffline = () => {
      setOffline(true);
      setOfflineDismissed(false);
    };
    const goOnline = () => {
      setOffline(false);
      setOfflineDismissed(false);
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

  // Push unseen hostel alerts once as slide-removable toasts
  useEffect(() => {
    if (!digest.signedIn || pathname.startsWith("/admin")) return;
    const onFeedPage = pathname.startsWith("/feed");
    const toasted = readList(TOASTED_ALERTS_KEY);
    const readIds = readList(READ_ALERTS_KEY);
    const incoming = items.filter(
      (item) =>
        item.kind !== "room" &&
        !(onFeedPage && item.kind === "announcement") &&
        !toasted.includes(item.id) &&
        !readIds.includes(item.id),
    );
    if (incoming.length === 0) return;

    const batch = incoming.slice(0, 3);
    writeList(
      TOASTED_ALERTS_KEY,
      Array.from(new Set([...toasted, ...incoming.map((i) => i.id)])),
    );

    batch.forEach((item) => {
      toastRef.current?.push({
        kind: item.toastKind || "info",
        title: item.title,
        description: item.body,
        duration: 6500,
        action: item.href
          ? {
              label: item.cta || "View",
              onClick: () => router.push(item.href),
            }
          : undefined,
      });
    });
  }, [digest.signedIn, items, pathname, router]);

  return (
    <>
      {/* Offline Banner (slide-removable) */}
      <AnimatePresence>
        {offline && !offlineDismissed && (
          <div className="pointer-events-none fixed inset-x-0 bottom-[92px] z-[85] flex justify-center overflow-x-hidden px-3 sm:bottom-auto sm:top-3">
            <SwipeDismissCard
              onDismiss={() => setOfflineDismissed(true)}
              className="pointer-events-auto"
            >
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: 10 }}
                role="status"
                className="flex w-fit max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full bg-[#E5484D] px-4 py-2 text-[12px] font-medium text-white shadow-[0_12px_28px_-8px_rgba(229,72,77,0.55),0_4px_12px_-4px_rgba(0,0,0,0.25)] ring-1 ring-white/20"
              >
                <WifiOff className="size-3.5 shrink-0" />
                <span>You&rsquo;re offline — actions will retry once reconnected</span>
              </motion.div>
            </SwipeDismissCard>
          </div>
        )}
      </AnimatePresence>

      {/* Global Swipeable Motion Brew ToastStack */}
      <div className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex justify-center overflow-x-hidden px-3 pb-4 pt-1 sm:top-auto sm:bottom-24 sm:pb-6 sm:pt-2">
        <ToastStack
          ref={toastRef}
          initial={[]}
          duration={5500}
          triggers={false}
          hideEmpty
          className="w-full max-w-[360px]"
        />
      </div>
    </>
  );
}

/**
 * Compact subtle reminder banner shown inside Profile / Feed if student room_no is empty.
 */
export function MissingRoomReminder({ className = "" }) {
  const { digest } = useSharedAlertsDigest();
  const [dismissed, setDismissed] = useState(false);

  return (
    <AnimatePresence initial={false}>
      {digest.signedIn && digest.needsRoomNumber && !dismissed && (
        <SwipeDismissCard
          key="missing-room-reminder"
          onDismiss={() => setDismissed(true)}
          className={className}
        >
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8F7FF] px-3.5 py-2.5 text-[12px] ring-1 ring-inset ring-[#B8B8FF]/60 shadow-[0_1px_2px_rgba(22,21,19,0.04),0_10px_24px_-12px_rgba(147,129,255,0.28)] dark:bg-[#9381FF]/14 dark:ring-[#9381FF]/35 dark:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.8),0_6px_18px_-10px_rgba(147,129,255,0.22),inset_0_1px_0_rgba(255,255,255,0.05)]">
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
        </SwipeDismissCard>
      )}
    </AnimatePresence>
  );
}
