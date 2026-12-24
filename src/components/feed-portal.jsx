"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/container";
import { Heading } from "@/components/heading";
import { LiquidDots, Loader } from "@/components/loader";
import { TicketCard } from "@/components/ticket-card";
import { TicketComposeModal } from "@/components/ticket-compose-modal";
import { playCue } from "@/lib/sound";
import { TICKET_CATEGORIES, TICKET_FLOORS } from "@/lib/tickets";

const SORT_OPTIONS = [
  { id: "newest", label: "Newest" },
  { id: "oldest", label: "Oldest" },
  { id: "upvotes", label: "Most Upvoted" },
];

function formatCountdown(isoDate) {
  if (!isoDate) return "";
  const diffMs = Math.max(0, new Date(isoDate).getTime() - Date.now());
  const mins = Math.ceil(diffMs / 60_000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function FeedPortal({
  initialTickets,
  initialTotal,
  initialHasMore,
  viewerId,
  viewerRole,
  initialDailyQuota,
}) {
  const reduced = !!useReducedMotion();
  const abortRef = useRef(null);
  const sortMenuRef = useRef(null);

  const [tickets, setTickets] = useState(initialTickets);
  const [total, setTotal] = useState(initialTotal);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [dailyQuota, setDailyQuota] = useState(initialDailyQuota);

  const [tab, setTab] = useState("live");
  const [sort, setSort] = useState("newest");
  const [category, setCategory] = useState("");
  const [floor, setFloor] = useState("");
  const [openDropdownTab, setOpenDropdownTab] = useState(null);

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
    if (!openDropdownTab) return undefined;
    function handleOutside(e) {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target)) {
        setOpenDropdownTab(null);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [openDropdownTab]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const fetchFeed = useCallback(
    async ({
      nextTab = tab,
      nextSort = sort,
      nextCategory = category,
      nextFloor = floor,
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
        if (nextCategory) params.set("category", nextCategory);
        if (nextFloor) params.set("floor", nextFloor);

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
        setBanner({
          type: "error",
          text: err instanceof Error ? err.message : "Failed to load tickets.",
        });
      } finally {
        setLoadingList(false);
        setLoadingMore(false);
      }
    },
    [tab, sort, category, floor]
  );

  function handleSelectTabAndSort(nextTab, nextSort = sort) {
    setTab(nextTab);
    setSort(nextSort);
    setOpenDropdownTab(null);
    setBanner(null);
    fetchFeed({ nextTab, nextSort, offset: 0, append: false });
  }

  function handleFilterChange(nextCategory, nextFloor) {
    setCategory(nextCategory);
    setFloor(nextFloor);
    fetchFeed({
      nextCategory,
      nextFloor,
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
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Upvote failed.",
      });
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
        updated.status === "open" || updated.status === "reopened";

      setTickets((prev) => {
        if ((tab === "live" && !belongsInLive) || (tab === "resolved" && belongsInLive)) {
          return prev.filter((item) => item.id !== ticket.id);
        }
        return prev.map((item) => (item.id === ticket.id ? updated : item));
      });

      playCue("success", { emphasis: "subtle" });
      return true;
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Action failed.",
      });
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
        text: "Post reported to Super Admin for review.",
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Report failed.",
      });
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
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setDeleteBusy(false);
    }
  }

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.id === sort)?.label ?? "Newest";

  return (
    <section className="flex flex-1 flex-col pb-32 pt-6 sm:pb-36 sm:pt-8">
      <Container className="px-0 sm:px-4">
        {/* Top Feed Header */}
        <div className="px-4 pb-4 sm:px-1">
          <div className="flex items-center justify-between gap-3">
            <div>
              <Heading as="h1" size="section">
                Hostel Feed
              </Heading>
              <p className="mt-0.5 text-[12.5px] text-[#57544D] dark:text-[#A1A1A1]">
                Live issues, upvotes &amp; verified repairs at JCB Hostel
              </p>
            </div>

            {dailyQuota && (
              <span className="shrink-0 rounded-full bg-[#F5F5F5] px-3 py-1 font-mono text-[11px] text-[#161513] ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-[#171717] dark:text-[#FAFAFA] dark:ring-white/[0.1]">
                {dailyQuota.remaining > 0
                  ? `${dailyQuota.remaining}/${dailyQuota.limit} posts left`
                  : `Next in ${formatCountdown(dailyQuota.nextSlotAt)}`}
              </span>
            )}
          </div>

          {/* 2 Pills with Sort Dropdown (Live ▾ | Resolved ▾) */}
          <div
            ref={sortMenuRef}
            className="mt-4 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2">
              {[
                { id: "live", label: "Live" },
                { id: "resolved", label: "Resolved" },
              ].map((pill) => {
                const isActive = tab === pill.id;
                const isMenuOpen = openDropdownTab === pill.id;

                return (
                  <div key={pill.id} className="relative">
                    <div
                      className={`inline-flex items-center rounded-full ring-1 ring-inset transition-colors ${
                        isActive
                          ? "bg-[#161513] text-white ring-[#161513] dark:bg-white dark:text-black dark:ring-white"
                          : "bg-[#F5F5F5] text-[#57544D] ring-[#161513]/[0.08] hover:text-[#161513] dark:bg-[#171717] dark:text-[#A1A1A1] dark:ring-white/[0.1] dark:hover:text-white"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectTabAndSort(pill.id, sort)}
                        className="cursor-pointer py-1.5 pl-3.5 pr-1.5 text-[12.5px] font-medium"
                      >
                        {pill.label}
                        {isActive ? ` · ${activeSortLabel}` : ""}
                      </button>
                      <button
                        type="button"
                        aria-label={`Sort ${pill.label} posts`}
                        aria-expanded={isMenuOpen}
                        onClick={() =>
                          setOpenDropdownTab((prev) =>
                            prev === pill.id ? null : pill.id
                          )
                        }
                        className="cursor-pointer py-1.5 pl-1 pr-2.5 opacity-80 hover:opacity-100"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="size-3.5"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                    </div>

                    {isMenuOpen && (
                      <div className="absolute left-0 top-10 z-30 min-w-[156px] overflow-hidden rounded-2xl bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.2)] ring-1 ring-[#161513]/[0.1] dark:bg-[#171717] dark:ring-white/[0.14]">
                        {SORT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              handleSelectTabAndSort(pill.id, opt.id)
                            }
                            className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-[12.5px] font-medium ${
                              isActive && sort === opt.id
                                ? "bg-[#161513]/[0.06] text-[#161513] dark:bg-white/[0.1] dark:text-white"
                                : "text-[#57544D] hover:bg-[#161513]/[0.04] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.06] dark:hover:text-white"
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isActive && sort === opt.id && (
                              <span className="font-mono text-[10px]">✓</span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Category & Floor Filters */}
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Filter by floor"
                value={floor}
                onChange={(e) => handleFilterChange(category, e.target.value)}
                className="h-8 cursor-pointer rounded-full bg-[#F5F5F5] px-3 text-[11.5px] font-medium text-[#57544D] outline-none ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-[#171717] dark:text-[#A1A1A1] dark:ring-white/[0.1]"
              >
                <option value="">All Floors</option>
                {TICKET_FLOORS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by category"
                value={category}
                onChange={(e) => handleFilterChange(e.target.value, floor)}
                className="h-8 cursor-pointer rounded-full bg-[#F5F5F5] px-3 text-[11.5px] font-medium text-[#57544D] outline-none ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-[#171717] dark:text-[#A1A1A1] dark:ring-white/[0.1]"
              >
                <option value="">All Categories</option>
                {TICKET_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Feedback Banner */}
          <AnimatePresence>
            {banner && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                role="status"
                className={`mt-3 flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-[12.5px] ring-1 ring-inset ${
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

        {/* X-Style Divided Feed Timeline */}
        <div className="divide-y divide-dashed divide-[#161513]/[0.12] border-y border-dashed border-[#161513]/[0.12] dark:divide-white/[0.12] dark:border-white/[0.12]">
          {loadingList ? (
            <Loader variant="section" label="Loading hostel feed..." />
          ) : tickets.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-[14px] font-medium text-[#161513] dark:text-white">
                {tab === "live"
                  ? "No live issues right now"
                  : "No resolved issues yet"}
              </p>
              <p className="mt-1 text-[12.5px] text-[#57544D] dark:text-[#A1A1A1]">
                {tab === "live"
                  ? "Tap the + button to report a room, washroom, or common area issue."
                  : "Resolved tickets and verified repairs will show up here."}
              </p>
            </div>
          ) : (
            tickets.map((ticket) => (
              <TicketCard
                key={ticket.id}
                ticket={ticket}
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
        </div>

        {/* Pagination */}
        {hasMore && !loadingList && (
          <div className="mt-5 flex justify-center px-4">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() =>
                fetchFeed({ offset: tickets.length, append: true })
              }
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#F5F5F5] px-5 text-[12.5px] font-medium text-[#161513] ring-1 ring-inset ring-[#161513]/[0.08] hover:bg-[#161513]/[0.06] disabled:cursor-wait dark:bg-[#171717] dark:text-white dark:ring-white/[0.1] dark:hover:bg-white/[0.08]"
            >
              {loadingMore ? (
                <LiquidDots size="xs" />
              ) : (
                `Load more (${tickets.length} of ${total})`
              )}
            </button>
          </div>
        )}
      </Container>

      {/* Floating + Button (Visible ONLY inside /feed, above BottomDock) */}
      <button
        type="button"
        aria-label="Raise new hostel issue"
        onClick={() =>
          setComposeState({ open: true, mode: "create", ticket: null })
        }
        className="fixed bottom-24 right-5 z-40 grid size-14 cursor-pointer place-items-center rounded-full bg-[#FFDD00] text-black shadow-[0_12px_28px_-6px_rgba(0,0,0,0.35)] ring-1 ring-[#161513]/15 transition-transform hover:scale-105 active:scale-95 sm:right-[max(1.5rem,calc(50%-320px))] dark:bg-white dark:text-black dark:ring-white/25"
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
          <path d="M12 5v14" />
          <path d="M5 12h14" />
        </svg>
      </button>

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
          if (composeState.mode === "create" && data?.ticket) {
            if (tab === "live" && sort === "newest" && !category && !floor) {
              setTickets((prev) => [data.ticket, ...prev]);
              setTotal((prev) => prev + 1);
            } else {
              handleSelectTabAndSort("live", "newest");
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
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

            <div className="mt-4 space-y-2 rounded-2xl bg-[#F5F5F5] p-3.5 text-[12.5px] dark:bg-white/[0.04]">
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
                  className="inline-flex h-9 items-center rounded-full bg-[#F5F5F5] px-4 text-[12.5px] font-medium text-[#161513] dark:bg-white/[0.08] dark:text-white"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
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
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleteBusy}
                onClick={() => setDeleteModal(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[12.5px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/[0.1] dark:text-[#A1A1A1] dark:ring-white/[0.12]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteBusy}
                onClick={handleConfirmDelete}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#E5484D] px-4 text-[12.5px] font-medium text-white"
              >
                {deleteBusy ? (
                  <LiquidDots size="xs" className="text-white" />
                ) : (
                  "Delete"
                )}
              </button>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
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
