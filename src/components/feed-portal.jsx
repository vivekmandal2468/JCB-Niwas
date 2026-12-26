"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Megaphone, Search, SlidersHorizontal, X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { Container } from "@/components/container";
import {
  CylindricalRollerProvider,
  RollerBand,
} from "@/components/cylindrical-roller";
import { GooeyFeedTabs } from "@/components/gooey-feed-tabs";
import { HoldToConfirm } from "@/components/hold-to-confirm";
import {
  MissingRoomReminder,
  NotificationBell,
} from "@/components/hostel-alerts-layer";
import { LiquidDots, Loader } from "@/components/loader";
import { TicketCard } from "@/components/ticket-card";
import { TicketComposeModal } from "@/components/ticket-compose-modal";
import { notifyToast, refreshHostelAlerts } from "@/lib/notify";
import { playCue } from "@/lib/sound";
import { TICKET_CATEGORIES, TICKET_FLOORS } from "@/lib/tickets";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const FAB_RING_RADIUS = 29;
const FAB_RING_CIRCUMFERENCE = 2 * Math.PI * FAB_RING_RADIUS;
const ICON_MORPH_SPRING = { type: "spring", stiffness: 420, damping: 28 };

/**
 * Floating + action button with a circumferential scroll-progress border that
 * smoothly morphs into an Up (scroll-to-top) icon once scrolled to the bottom.
 */
function FeedScrollActionButton({ contentKey, reduced, onCompose }) {
  const scrollProgress = useMotionValue(0);
  const strokeDashoffset = useTransform(
    scrollProgress,
    [0, 1],
    [FAB_RING_CIRCUMFERENCE, 0]
  );
  const ringOpacity = useTransform(scrollProgress, [0, 0.015], [0, 1]);
  const [atBottom, setAtBottom] = useState(false);

  useEffect(() => {
    let raf = 0;

    const measure = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (maxScroll <= 24) {
        scrollProgress.set(0);
        setAtBottom(false);
        return;
      }

      const current = window.scrollY || window.pageYOffset || 0;
      const progress = Math.min(1, Math.max(0, current / maxScroll));
      scrollProgress.set(progress);

      setAtBottom((prev) => {
        if (prev) return progress >= 0.7;
        return progress >= 0.75;
      });
    };

    const schedule = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [contentKey, scrollProgress]);

  function handleClick() {
    if (atBottom) {
      playCue("select", { emphasis: "subtle", direction: "back" });
      window.scrollTo({
        top: 0,
        behavior: reduced ? "auto" : "smooth",
      });
      return;
    }
    onCompose();
  }

  return (
    <div className="fixed bottom-24 right-5 z-40 size-14 sm:right-[max(1.5rem,calc(50%-320px))]">
      {/* Circumferential Scroll-Progress Ring */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        className="pointer-events-none absolute -inset-1.5 size-[68px] -rotate-90"
      >
        <circle
          cx="32"
          cy="32"
          r={FAB_RING_RADIUS}
          fill="none"
          strokeWidth="2.5"
          className="stroke-[#B8B8FF]/30 dark:stroke-white/[0.14]"
        />
        <motion.circle
          cx="32"
          cy="32"
          r={FAB_RING_RADIUS}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={FAB_RING_CIRCUMFERENCE}
          style={{ strokeDashoffset, opacity: ringOpacity }}
          className="stroke-[#9381FF] dark:stroke-[#B8B8FF]"
        />
      </svg>

      <motion.button
        type="button"
        aria-label={atBottom ? "Scroll back to top" : "Raise new hostel issue"}
        title={atBottom ? "Back to top" : "Raise new hostel issue"}
        onClick={handleClick}
        whileTap={reduced ? undefined : { scale: 0.93 }}
        whileHover={reduced ? undefined : { scale: 1.05 }}
        className="relative grid size-14 cursor-pointer place-items-center rounded-full bg-[#9381FF] text-white shadow-[0_12px_28px_-6px_rgba(147,129,255,0.55)] ring-1 ring-[#B8B8FF]/45 transition-colors hover:bg-[#826EF8] dark:bg-[#9381FF] dark:text-white dark:ring-[#B8B8FF]/35"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-6"
        >
          <path d="M12 5 L12 19" />
          <motion.path
            initial={false}
            animate={{
              d: atBottom ? "M5 12 L12 5 L19 12" : "M5 12 L12 12 L19 12",
            }}
            transition={reduced ? { duration: 0 } : ICON_MORPH_SPRING}
          />
        </svg>
      </motion.button>
    </div>
  );
}

export function FeedPortal({
  initialTickets,
  initialTotal,
  initialHasMore,
  viewerId,
  viewerRole,
  initialDailyQuota,
  initialAnnouncements = [],
}) {
  const reduced = !!useReducedMotion();
  const abortRef = useRef(null);
  const { scrollY } = useScroll();
  const topVeilOpacity = useTransform(scrollY, [0, 32], [0, 1]);

  const [tickets, setTickets] = useState(initialTickets);
  const [total, setTotal] = useState(initialTotal);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [dailyQuota, setDailyQuota] = useState(initialDailyQuota);

  const [announcements] = useState(initialAnnouncements);
  const [showAllNotices, setShowAllNotices] = useState(false);

  const [tab, setTab] = useState("live");
  const [sort, setSort] = useState("newest");
  const [floorFilter, setFloorFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [controlsOpen, setControlsOpen] = useState(false);
  const controlsRef = useRef(null);

  const [loadingList, setLoadingList] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [banner, setBanner] = useState(null);
  const [busyTicketId, setBusyTicketId] = useState(null);
  const [busyActionName, setBusyActionName] = useState(null);

  // Modals
  const [composeState, setComposeState] = useState({
    open: false,
    mode: "create",
    ticket: null,
  });
  const [authorModal, setAuthorModal] = useState(null);
  const [reportModal, setReportModal] = useState(null);
  const [reportReason, setReportReason] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const [noteModal, setNoteModal] = useState(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);

  const [deleteModal, setDeleteModal] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!controlsOpen) return undefined;
    const onOutside = (e) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target)) {
        setControlsOpen(false);
      }
    };
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [controlsOpen]);

  const fetchFeed = useCallback(
    async ({
      nextTab = tab,
      nextSort = sort,
      nextFloor = floorFilter,
      nextCategory = categoryFilter,
      nextQuery = searchQuery,
      offset = 0,
      append = false,
    } = {}) => {
      if (!append) {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setLoadingList(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const params = new URLSearchParams({
          tab: nextTab,
          sort: nextSort,
          limit: "15",
          offset: String(offset),
        });
        if (nextFloor) params.set("floor", nextFloor);
        if (nextCategory) params.set("category", nextCategory);
        if (nextQuery.trim().length >= 2) params.set("q", nextQuery.trim());

        const res = await fetch(`/api/tickets?${params.toString()}`, {
          signal: append ? undefined : abortRef.current?.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || "Could not load feed.");
        }

        setTickets((prev) =>
          append ? [...prev, ...(data.tickets ?? [])] : (data.tickets ?? [])
        );
        setTotal(data.total ?? 0);
        setHasMore(!!data.hasMore);
        if (data.dailyQuota) setDailyQuota(data.dailyQuota);
      } catch (err) {
        if (err?.name === "AbortError") return;
        const msg = err instanceof Error ? err.message : "Failed to load tickets.";
        setBanner({ type: "error", text: msg });
        notifyToast({ kind: "error", title: "Could not load feed", description: msg });
      } finally {
        setLoadingList(false);
        setLoadingMore(false);
      }
    },
    [tab, sort, floorFilter, categoryFilter, searchQuery]
  );

  function handleSelectTab(nextTab) {
    setTab(nextTab);
    setBanner(null);
    fetchFeed({ nextTab, offset: 0, append: false });
  }

  function applySortOrFilter({
    nextSort = sort,
    nextFloor = floorFilter,
    nextCategory = categoryFilter,
    nextQuery = searchQuery,
  }) {
    setSort(nextSort);
    setFloorFilter(nextFloor);
    setCategoryFilter(nextCategory);
    setSearchQuery(nextQuery);
    fetchFeed({
      nextSort,
      nextFloor,
      nextCategory,
      nextQuery,
      offset: 0,
      append: false,
    });
  }

  // Optimistic Upvote with instant UI update + automatic rollback on failure
  async function handleToggleUpvote(ticket) {
    const prevUpvoted = !!ticket.viewer_has_upvoted;
    const prevCount = ticket.upvote_count ?? 0;
    const nextUpvoted = !prevUpvoted;
    const nextCount = Math.max(0, prevCount + (nextUpvoted ? 1 : -1));

    playCue("select", { emphasis: "subtle" });

    setTickets((prev) =>
      prev.map((item) =>
        item.id === ticket.id
          ? {
              ...item,
              viewer_has_upvoted: nextUpvoted,
              upvote_count: nextCount,
            }
          : item
      )
    );

    try {
      const res = await fetch(`/api/tickets/${ticket.id}/upvote`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Could not update upvote.");
      }

      setTickets((prev) =>
        prev.map((item) =>
          item.id === ticket.id
            ? {
                ...item,
                viewer_has_upvoted: !!data.upvoted,
                upvote_count: data.upvote_count ?? nextCount,
              }
            : item
        )
      );
    } catch (err) {
      // Roll back optimistic state
      setTickets((prev) =>
        prev.map((item) =>
          item.id === ticket.id
            ? {
                ...item,
                viewer_has_upvoted: prevUpvoted,
                upvote_count: prevCount,
              }
            : item
        )
      );
      const msg = err instanceof Error ? err.message : "Upvote failed.";
      setBanner({ type: "error", text: msg });
      notifyToast({ kind: "error", title: "Upvote failed", description: msg });
    }
  }

  async function runTicketPatch(ticket, action, payload = {}, actionLabel) {
    setBusyTicketId(ticket.id);
    setBusyActionName(actionLabel);
    setBanner(null);

    try {
      const res = await fetch(`/api/tickets/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Action failed.");
      }

      const updated = data.ticket;
      const belongsInLive =
        updated.status === "open" ||
        updated.status === "resolved" ||
        updated.status === "reopened";

      setTickets((prev) => {
        if (
          (tab === "live" && !belongsInLive) ||
          (tab === "past" && belongsInLive)
        ) {
          return prev.filter((item) => item.id !== ticket.id);
        }
        return prev.map((item) => (item.id === ticket.id ? updated : item));
      });

      playCue("success", { emphasis: "subtle" });
      refreshHostelAlerts();
      if (action === "resolve") {
        notifyToast({
          kind: "success",
          title: "Marked resolved",
          description: "Author has 24h to verify or reopen.",
          duration: 3800,
        });
      } else if (action === "confirm") {
        notifyToast({
          kind: "success",
          title: "Issue closed",
          description: "Moved to Past issues.",
          duration: 3200,
        });
      } else if (action === "reject") {
        notifyToast({
          kind: "warning",
          title: "Issue reopened",
          description: "Moved back to active Live issues.",
          duration: 3500,
        });
      } else if (action === "note") {
        notifyToast({
          kind: "info",
          title: payload.admin_note ? "Staff note updated" : "Staff note cleared",
          duration: 3000,
        });
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Action failed.";
      setBanner({ type: "error", text: msg });
      notifyToast({ kind: "error", title: "Update failed", description: msg });
      return false;
    } finally {
      setBusyTicketId(null);
      setBusyActionName(null);
    }
  }

  async function handleSubmitReport(e) {
    e.preventDefault();
    if (!reportModal || reportBusy) return;
    setReportBusy(true);
    setBanner(null);

    try {
      const res = await fetch(`/api/tickets/${reportModal.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Could not submit report.");
      }
      setReportModal(null);
      setReportReason("");
      setBanner({
        type: "success",
        text: "Post reported to Admins for review.",
      });
      notifyToast({
        kind: "info",
        title: "Post reported",
        description: "Admins & Super Admins will review it.",
        duration: 3500,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Report failed.";
      setBanner({ type: "error", text: msg });
      notifyToast({ kind: "error", title: "Report failed", description: msg });
    } finally {
      setReportBusy(false);
    }
  }

  async function handleSubmitNote(e) {
    e.preventDefault();
    if (!noteModal || noteBusy) return;
    setNoteBusy(true);
    const ok = await runTicketPatch(
      noteModal,
      "note",
      { admin_note: noteDraft.trim() || null },
      "note"
    );
    setNoteBusy(false);
    if (ok) {
      setNoteModal(null);
      setNoteDraft("");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteModal || deleteBusy) return;
    setDeleteBusy(true);
    setBanner(null);

    try {
      const res = await fetch(`/api/tickets/${deleteModal.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Could not delete post.");
      }

      setTickets((prev) => prev.filter((item) => item.id !== deleteModal.id));
      setTotal((prev) => Math.max(0, prev - 1));
      setDeleteModal(null);
      setBanner({ type: "success", text: "Post deleted." });
      notifyToast({ kind: "success", title: "Post deleted", duration: 3000 });
      refreshHostelAlerts();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Delete failed.";
      setBanner({ type: "error", text: msg });
      notifyToast({ kind: "error", title: "Delete failed", description: msg });
    } finally {
      setDeleteBusy(false);
    }
  }

  function handleGooeyTabClick(clickedTab) {
    playCue("select", { emphasis: "subtle" });
    if (clickedTab === tab) {
      setControlsOpen((prev) => !prev);
      return;
    }
    setControlsOpen(false);
    handleSelectTab(clickedTab);
  }

  const hasActiveFilter =
    sort !== "newest" ||
    Boolean(floorFilter) ||
    Boolean(categoryFilter) ||
    searchQuery.trim().length > 0;

  return (
    <section className="flex flex-1 flex-col pb-48 pt-2 sm:pb-52 sm:pt-3">
      {/* Progressive top scroll blur + fade veil (hidden at scrollY=0, fades in as you scroll) */}
      <motion.div
        aria-hidden="true"
        style={reduced ? undefined : { opacity: topVeilOpacity }}
        className="pointer-events-none fixed inset-x-0 top-0 z-20 mx-auto h-[84px] max-w-[680px]"
      >
        <div className="absolute inset-x-0 top-0 h-[84px] backdrop-blur-[0.8px] [mask-image:linear-gradient(to_bottom,black_0%,black_55%,transparent_100%)]" />
        <div className="absolute inset-x-0 top-0 h-[62px] backdrop-blur-[1.6px] [mask-image:linear-gradient(to_bottom,black_0%,black_42%,transparent_100%)]" />
        <div className="absolute inset-x-0 top-0 h-[42px] backdrop-blur-[3px] [mask-image:linear-gradient(to_bottom,black_0%,black_30%,transparent_100%)]" />
        <div className="absolute inset-x-0 top-0 h-[78px] bg-gradient-to-b from-white/92 via-white/42 to-transparent dark:from-black/92 dark:via-black/42" />
      </motion.div>

      <Container className="px-0 sm:px-4">
        {/* Sticky Centered Top Pill + Sleek Sort/Filter & Bell */}
        <div
          ref={controlsRef}
          className="sticky top-2 z-30 flex flex-col items-center px-4 pb-3 pt-1 sm:px-1"
        >
          <div className="relative flex w-full items-center justify-center">
            <div className="absolute left-0">
              <NotificationBell />
            </div>

            <GooeyFeedTabs activeTab={tab} onClickTab={handleGooeyTabClick} />

            <button
              type="button"
              aria-label="Sort and filter feed"
              aria-expanded={controlsOpen}
              onClick={() => {
                playCue("select", { emphasis: "subtle" });
                setControlsOpen((prev) => !prev);
              }}
              className={`absolute right-0 grid size-9 cursor-pointer place-items-center rounded-full ring-1 ring-inset transition-colors ${
                controlsOpen || hasActiveFilter
                  ? "bg-[#9381FF] text-white ring-[#9381FF]"
                  : "bg-[#F8F7FF] text-[#161513] ring-[#B8B8FF]/45 hover:bg-[#B8B8FF]/25 dark:bg-[#171717] dark:text-[#FAFAFA] dark:ring-white/[0.08] dark:hover:bg-white/[0.12]"
              }`}
            >
              <SlidersHorizontal className="size-4" />
              {hasActiveFilter && !controlsOpen && (
                <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-white ring-2 ring-[#9381FF]" />
              )}
            </button>
          </div>

          {/* Compact Floating Sort & Filter Popover */}
          <AnimatePresence>
            {controlsOpen && (
              <motion.div
                initial={
                  reduced
                    ? false
                    : { opacity: 0, y: -6, scale: 0.97, filter: "blur(4px)" }
                }
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={
                  reduced
                    ? undefined
                    : { opacity: 0, y: -6, scale: 0.97, filter: "blur(4px)" }
                }
                transition={{ duration: 0.2 }}
                className="mt-2.5 w-full max-w-[440px] rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_18px_40px_-14px_rgba(0,0,0,0.22)] ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.12]"
              >
                {/* Search bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    applySortOrFilter({ nextQuery: searchQuery });
                  }}
                  className="flex items-center gap-2 rounded-full bg-[#F8F7FF] px-3.5 py-2 ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-black/60 dark:ring-white/[0.1]"
                >
                  <Search className="size-3.5 shrink-0 text-[#9381FF]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearchQuery(val);
                      if (val === "" || val.trim().length >= 2) {
                        fetchFeed({ nextQuery: val, offset: 0, append: false });
                      }
                    }}
                    placeholder="Search title, spot, description..."
                    className="w-full bg-transparent text-[12.5px] text-[#161513] outline-none placeholder:text-[#57544D]/60 dark:text-white dark:placeholder:text-[#A1A1A1]/50"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => applySortOrFilter({ nextQuery: "" })}
                      className="cursor-pointer text-[#57544D] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </form>

                {/* Sort segmented chips */}
                <div className="mt-3">
                  <div className="flex items-center justify-between px-1 pb-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                      Sort
                    </span>
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          applySortOrFilter({
                            nextSort: "newest",
                            nextFloor: "",
                            nextCategory: "",
                            nextQuery: "",
                          });
                        }}
                        className="cursor-pointer font-mono text-[10.5px] text-[#9381FF] hover:underline dark:text-[#B8B8FF]"
                      >
                        Reset all
                      </button>
                    )}
                  </div>
                  <div className="flex gap-1 rounded-full bg-[#F8F7FF] p-1 ring-1 ring-inset ring-[#B8B8FF]/35 dark:bg-black/60 dark:ring-white/[0.08]">
                    {[
                      { id: "newest", label: "Newest" },
                      { id: "upvotes", label: "Most Upvoted" },
                      { id: "oldest", label: "Oldest" },
                    ].map((opt) => {
                      const active = sort === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => applySortOrFilter({ nextSort: opt.id })}
                          className={`flex-1 cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                            active
                              ? "bg-[#9381FF] text-white"
                              : "text-[#57544D] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Floor filter pills */}
                <div className="mt-3">
                  <p className="px-1 pb-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                    Floor
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[{ id: "", label: "All" }, ...TICKET_FLOORS].map((fl) => {
                      const active = floorFilter === fl.id;
                      return (
                        <button
                          key={fl.id || "all-floors"}
                          type="button"
                          onClick={() =>
                            applySortOrFilter({ nextFloor: fl.id })
                          }
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset transition-colors ${
                            active
                              ? "bg-[#161513] text-white ring-[#161513] dark:bg-white dark:text-black dark:ring-white"
                              : "bg-[#F8F7FF] text-[#57544D] ring-[#B8B8FF]/45 hover:text-[#161513] dark:bg-black/50 dark:text-[#A1A1A1] dark:ring-white/[0.08] dark:hover:text-white"
                          }`}
                        >
                          {fl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Category filter pills */}
                <div className="mt-3">
                  <p className="px-1 pb-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                    Category
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[{ id: "", label: "All" }, ...TICKET_CATEGORIES].map(
                      (cat) => {
                        const active = categoryFilter === cat.id;
                        return (
                          <button
                            key={cat.id || "all-cats"}
                            type="button"
                            onClick={() =>
                              applySortOrFilter({ nextCategory: cat.id })
                            }
                            className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset transition-colors ${
                              active
                                ? "bg-[#9381FF] text-white ring-[#9381FF]"
                                : "bg-[#F8F7FF] text-[#57544D] ring-[#B8B8FF]/45 hover:text-[#161513] dark:bg-black/50 dark:text-[#A1A1A1] dark:ring-white/[0.08] dark:hover:text-white"
                            }`}
                          >
                            {cat.label}
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Feedback Banner */}
          <AnimatePresence>
            {banner && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                role="status"
                className={`relative z-10 mt-3 flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-[12.5px] ring-1 ring-inset ${
                  banner.type === "error"
                    ? "bg-[#E5484D]/[0.08] text-[#B4232C] ring-[#E5484D]/25 dark:bg-[#E5484D]/15 dark:text-[#ff9da0]"
                    : "bg-emerald-500/[0.08] text-emerald-900 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-200"
                }`}
              >
                <span>{banner.text}</span>
                <button
                  type="button"
                  onClick={() => setBanner(null)}
                  className="cursor-pointer font-mono text-[11px] opacity-70 hover:opacity-100"
                >
                  Dismiss
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Missing room number nudge + Pinned Official Hostel Announcements */}
        <div className="space-y-3 px-4 pb-3 sm:px-1">
          <MissingRoomReminder />

          {announcements.length > 0 && (
            <div className="rounded-3xl bg-[#F8F7FF] p-4 ring-1 ring-inset ring-[#B8B8FF]/55 dark:bg-[#171717] dark:ring-[#9381FF]/35">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#9381FF] dark:text-[#B8B8FF]">
                  <Megaphone className="size-3.5" />
                  Official Hostel Notices ({announcements.length})
                </span>
                {announcements.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllNotices((prev) => !prev)}
                    className="cursor-pointer font-mono text-[10.5px] font-medium text-[#57544D] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
                  >
                    {showAllNotices
                      ? "Show latest"
                      : `+${announcements.length - 1} more`}
                  </button>
                )}
              </div>

              <div className="mt-2.5 space-y-2.5">
                {(showAllNotices ? announcements : announcements.slice(0, 1)).map(
                  (ann) => (
                    <div
                      key={ann.id}
                      className="rounded-2xl bg-white p-3.5 ring-1 ring-[#161513]/[0.06] dark:bg-black/50 dark:ring-white/[0.08]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {ann.priority === "urgent" && (
                            <span className="rounded-full bg-[#E5484D]/12 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-[#B4232C] dark:bg-[#E5484D]/20 dark:text-[#ff9da0]">
                              Urgent
                            </span>
                          )}
                          <h2 className="text-[14px] font-semibold text-[#161513] dark:text-white">
                            {ann.title}
                          </h2>
                        </div>
                        <span className="font-mono text-[10px] text-[#57544D] dark:text-[#A1A1A1]">
                          {ann.author?.full_name || "Hostel Staff"}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
                        {ann.body}
                      </p>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </div>

        {/* Unified Cylindrical-Roller Feed Stream */}
        <CylindricalRollerProvider>
          <div>
            <RollerBand>
              <div className="border-t border-dashed border-[#161513]/[0.12] dark:border-white/[0.12]" />
            </RollerBand>

            {loadingList ? (
              <RollerBand>
                <Loader variant="section" label="Loading hostel feed..." />
              </RollerBand>
            ) : tickets.length === 0 ? (
              <RollerBand className="px-6 py-16 text-center">
                <p className="text-[14px] font-medium text-[#161513] dark:text-white">
                  {tab === "live"
                    ? "No live issues right now"
                    : "No past issues yet"}
                </p>
                <p className="mt-1 text-[12.5px] text-[#57544D] dark:text-[#A1A1A1]">
                  {tab === "live"
                    ? "Tap the + button to report a room, washroom, or common area issue."
                    : "Final confirmed and closed repairs will show up here."}
                </p>
              </RollerBand>
            ) : (
              tickets.map((ticket, index) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  showDivider={index > 0}
                  viewerId={viewerId}
                  viewerRole={viewerRole}
                  busyAction={
                    busyTicketId === ticket.id ? busyActionName : null
                  }
                  onToggleUpvote={handleToggleUpvote}
                  onOpenAuthor={(author) => setAuthorModal(author)}
                  onEdit={(t) =>
                    setComposeState({ open: true, mode: "edit", ticket: t })
                  }
                  onDelete={(t) => setDeleteModal(t)}
                  onReport={(t) => {
                    setReportModal(t);
                    setReportReason("");
                  }}
                  onOpenNote={(t) => {
                    setNoteModal(t);
                    setNoteDraft(t.admin_note || "");
                  }}
                  onResolve={(t) => runTicketPatch(t, "resolve", {}, "resolve")}
                  onConfirmResolved={(t) =>
                    runTicketPatch(t, "confirm_resolved", {}, "confirm")
                  }
                  onReject={(t) => runTicketPatch(t, "reject", {}, "reject")}
                  onOpenPhoto={(url, title) => setLightbox({ url, title })}
                />
              ))
            )}

            <RollerBand>
              <div className="border-t border-dashed border-[#161513]/[0.12] dark:border-white/[0.12]" />
            </RollerBand>
          </div>

          {/* Pagination */}
          {hasMore && !loadingList && (
            <RollerBand className="mt-5 flex justify-center px-4">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() =>
                  fetchFeed({ offset: tickets.length, append: true })
                }
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#F8F7FF] px-5 text-[12.5px] font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 hover:bg-[#B8B8FF]/25 disabled:cursor-wait dark:bg-[#171717] dark:text-white dark:ring-white/[0.1] dark:hover:bg-white/[0.08]"
              >
                {loadingMore ? (
                  <LiquidDots size="xs" />
                ) : (
                  `Load more (${tickets.length} of ${total})`
                )}
              </button>
            </RollerBand>
          )}
        </CylindricalRollerProvider>
      </Container>

      {/* Floating + / Scroll-Progress / Back-to-Top Button (Visible ONLY inside /feed) */}
      <FeedScrollActionButton
        contentKey={`${tab}-${tickets.length}-${loadingList ? 1 : 0}-${hasMore ? 1 : 0}`}
        reduced={reduced}
        onCompose={() =>
          setComposeState({ open: true, mode: "create", ticket: null })
        }
      />

      {/* Compose / Edit Modal */}
      <TicketComposeModal
        open={composeState.open}
        mode={composeState.mode}
        initialTicket={composeState.ticket}
        viewerId={viewerId}
        dailyQuota={dailyQuota}
        onClose={() =>
          setComposeState({ open: false, mode: "create", ticket: null })
        }
        onSaved={(data) => {
          if (data?.dailyQuota) setDailyQuota(data.dailyQuota);
          notifyToast({
            kind: "success",
            title:
              composeState.mode === "create"
                ? "Issue posted to feed"
                : "Issue updated",
            duration: 3200,
          });
          if (composeState.mode === "create" && data?.ticket) {
            if (tab === "live") {
              setTickets((prev) => [data.ticket, ...prev]);
              setTotal((prev) => prev + 1);
            } else {
              handleSelectTab("live");
            }
          } else if (data?.ticket) {
            setTickets((prev) =>
              prev.map((item) =>
                item.id === data.ticket.id ? data.ticket : item
              )
            );
          }
        }}
      />

      {/* Author Profile Quick-View Modal */}
      {authorModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setAuthorModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-[#161513]/[0.1] dark:bg-[#141414] dark:ring-white/[0.12]"
          >
            <div className="flex items-center gap-3.5">
              <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[#161513] text-[15px] font-semibold text-white dark:bg-white/10">
                {authorModal.avatar_url ? (
                  <img
                    src={authorModal.avatar_url}
                    alt={authorModal.full_name || "Resident"}
                    className="size-full object-cover"
                  />
                ) : (
                  <span>{getInitials(authorModal.full_name)}</span>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-[16px] font-semibold text-[#161513] dark:text-white">
                  {authorModal.full_name || "JCB Resident"}
                </h3>
                <p className="font-mono text-[11.5px] text-[#57544D] dark:text-[#A1A1A1]">
                  {authorModal.roll_no || "DTU Student"}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-[#F8F7FF] p-3.5 text-[12.5px] ring-1 ring-inset ring-[#B8B8FF]/35 dark:bg-white/[0.04] dark:ring-white/[0.08]">
              <div className="flex justify-between gap-2">
                <span className="text-[#57544D] dark:text-[#A1A1A1]">
                  Branch
                </span>
                <span className="font-medium text-[#161513] dark:text-white">
                  {authorModal.branch || "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#57544D] dark:text-[#A1A1A1]">
                  Room No
                </span>
                <span className="font-mono font-medium text-[#161513] dark:text-white">
                  {authorModal.room_no || "Not set"}
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              {authorModal.id === viewerId && (
                <Link
                  href="/profile"
                  className="inline-flex h-9 items-center rounded-full bg-[#F8F7FF] px-4 text-[12.5px] font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-white/[0.08] dark:text-white dark:ring-white/[0.1]"
                >
                  Open My Profile
                </Link>
              )}
              <button
                type="button"
                onClick={() => setAuthorModal(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#161513] px-4 text-[12.5px] font-medium text-white dark:bg-white dark:text-black"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Post Modal */}
      {reportModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !reportBusy && setReportModal(null)}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-[#161513]/[0.1] dark:bg-[#141414] dark:ring-white/[0.12]"
          >
            <h3 className="text-[16px] font-semibold text-[#161513] dark:text-white">
              Report Post
            </h3>
            <p className="mt-1 text-[12.5px] text-[#57544D] dark:text-[#A1A1A1]">
              Flag spam, fake photos, or abusive content for Super Admin review.
            </p>
            <textarea
              required
              rows={3}
              minLength={3}
              maxLength={300}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Why are you reporting this post?"
              className="mt-3 w-full rounded-xl bg-[#161513]/[0.04] px-3.5 py-2.5 text-[13px] text-[#161513] outline-none ring-1 ring-inset ring-[#161513]/[0.08] focus:bg-white dark:bg-black/60 dark:text-white dark:ring-white/[0.1]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={reportBusy}
                onClick={() => setReportModal(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[12.5px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/[0.1] dark:text-[#A1A1A1] dark:ring-white/[0.12]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reportBusy}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#E5484D] px-4 text-[12.5px] font-medium text-white"
              >
                {reportBusy ? (
                  <LiquidDots size="xs" className="text-white" />
                ) : (
                  "Submit Report"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin Note Modal */}
      {noteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !noteBusy && setNoteModal(null)}
        >
          <form
            onSubmit={handleSubmitNote}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-[#161513]/[0.1] dark:bg-[#141414] dark:ring-white/[0.12]"
          >
            <h3 className="text-[16px] font-semibold text-[#161513] dark:text-white">
              Staff Note
            </h3>
            <p className="mt-1 text-[12.5px] text-[#57544D] dark:text-[#A1A1A1]">
              Add an update for residents (e.g. &ldquo;Plumber scheduled at 4
              PM&rdquo;). Leave empty to clear.
            </p>
            <textarea
              rows={3}
              maxLength={500}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write staff update..."
              className="mt-3 w-full rounded-xl bg-[#161513]/[0.04] px-3.5 py-2.5 text-[13px] text-[#161513] outline-none ring-1 ring-inset ring-[#161513]/[0.08] focus:bg-white dark:bg-black/60 dark:text-white dark:ring-white/[0.1]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={noteBusy}
                onClick={() => setNoteModal(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[12.5px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/[0.1] dark:text-[#A1A1A1] dark:ring-white/[0.12]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={noteBusy}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#161513] px-4 text-[12.5px] font-medium text-white dark:bg-white dark:text-black"
              >
                {noteBusy ? (
                  <LiquidDots size="xs" className="text-current" />
                ) : (
                  "Save Note"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !deleteBusy && setDeleteModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[360px] rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-[#161513]/[0.1] dark:bg-[#141414] dark:ring-white/[0.12]"
          >
            <h3 className="text-[16px] font-semibold text-[#161513] dark:text-white">
              Delete this post?
            </h3>
            <p className="mt-1.5 text-[12.5px] text-[#57544D] dark:text-[#A1A1A1]">
              &ldquo;{deleteModal.title}&rdquo; and its attached photo will be
              permanently removed.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => setDeleteModal(null)}
                className="inline-flex h-10 cursor-pointer items-center rounded-full px-4 text-[12.5px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/[0.1] dark:text-[#A1A1A1] dark:ring-white/[0.12]"
              >
                Cancel
              </button>
              <HoldToConfirm
                key={`feed-delete-${deleteModal.id}`}
                disabled={deleteBusy}
                duration={950}
                confirmedLabel="Deleted"
                fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                onConfirm={handleConfirmDelete}
                className="h-10 px-4 text-[12.5px] text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
              >
                {deleteBusy ? "Deleting..." : "Hold to Delete Post"}
              </HoldToConfirm>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Photo Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <img
            src={lightbox.url}
            alt={lightbox.title}
            className="max-h-[85vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </section>
  );
}
