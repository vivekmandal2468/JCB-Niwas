"use client";

import { useEffect, useRef, useState } from "react";
import { RollerBand, RollerPhoto } from "@/components/cylindrical-roller";
import { LiquidDots } from "@/components/loader";
import { TicketTimer } from "@/components/ticket-timer";
import { cleanDtuDisplayName } from "@/lib/dtu";
import { getTicketPhotoUrl } from "@/lib/image-compress";
import {
  getTicketCategoryLabel,
  getTicketFloorLabel,
  MAX_REOPEN_COUNT,
} from "@/lib/tickets";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function StatusPill({ status, reopenCount }) {
  if (status === "resolved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-500/25 dark:text-amber-300">
        Awaiting Confirm
      </span>
    );
  }
  if (status === "closed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-500/25 dark:text-emerald-300">
        Closed
      </span>
    );
  }
  if (status === "reopened") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E5484D]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#B4232C] ring-1 ring-inset ring-[#E5484D]/25 dark:bg-[#E5484D]/15 dark:text-[#ff9da0]">
        Reopened ({reopenCount}/{MAX_REOPEN_COUNT})
      </span>
    );
  }
  return null;
}

/**
 * X-style Ticket Card supporting all 4 POVs:
 * 1. Author POV (Edit/Delete in menu while live; Confirm Resolved / Reject when resolved)
 * 2. Viewer POV (Upvote + Report Post in menu)
 * 3. Admin POV (Mark Note + Resolve + Report in menu)
 * 4. Super Admin POV (Mark Note + Resolve + Delete/Report in menu)
 */
export function TicketCard({
  ticket,
  showDivider = false,
  highlighted = false,
  viewerId,
  viewerRole,
  busyAction,
  onToggleUpvote,
  onOpenAuthor,
  onEdit,
  onDelete,
  onReport,
  onOpenNote,
  onResolve,
  onConfirmResolved,
  onReject,
  onOpenPhoto,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [menuOpen]);

  const isAuthor = ticket.author_id === viewerId;
  const isStaff = viewerRole === "admin" || viewerRole === "super_admin";
  const isSuperAdmin = viewerRole === "super_admin";
  const isLive = ticket.status === "open" || ticket.status === "reopened";
  const canAuthorEditOrDelete = isAuthor && isLive;
  const canDelete = canAuthorEditOrDelete || isSuperAdmin;
  const canAuthorVerify = isAuthor && ticket.status === "resolved";
  const canReject =
    canAuthorVerify && (ticket.reopen_count ?? 0) < MAX_REOPEN_COUNT;
  const showUpvote = ticket.status !== "closed";
  const hasActionBar = canAuthorVerify || (isStaff && isLive) || showUpvote;

  const authorName =
    cleanDtuDisplayName(ticket.author?.full_name) || "JCB Resident";
  const authorRoom = ticket.author?.room_no
    ? `Room ${ticket.author.room_no}`
    : ticket.author?.roll_no || "DTU Resident";
  const photoUrl = getTicketPhotoUrl(ticket.photo_path);

  return (
    <article
      id={`ticket-${ticket.id}`}
      className={`${menuOpen ? "relative z-20" : "relative"} ${
        highlighted
          ? "bg-[#9381FF]/[0.06] ring-2 ring-inset ring-[#9381FF]/60 transition-colors duration-500 dark:bg-[#9381FF]/[0.1] dark:ring-[#B8B8FF]/55"
          : ""
      }`}
    >
      {showDivider && (
        <RollerBand>
          <div className="border-t border-dashed border-[#161513]/[0.12] dark:border-white/[0.12]" />
        </RollerBand>
      )}

      {/* Row 1: Avatar + Name + Timer + Status + Room No + Menu */}
      <RollerBand
        className={`px-4 pt-4 sm:px-5 sm:pt-5 ${menuOpen ? "relative z-30" : ""}`}
      >
        <div className="flex items-start gap-3">
          {/* Left Column: Avatar (clickable to view resident profile) */}
          <button
            type="button"
            onClick={() => onOpenAuthor(ticket.author)}
            title={`View ${authorName}'s profile`}
            className="relative mt-0.5 grid size-10 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full bg-[#161513] text-[12px] font-semibold text-white ring-1 ring-[#161513]/[0.1] transition-transform hover:scale-[0.97] dark:bg-white/10 dark:text-white dark:ring-white/15"
          >
            {ticket.author?.avatar_url ? (
              <img
                src={ticket.author.avatar_url}
                alt={authorName}
                className="size-full object-cover"
              />
            ) : (
              <span>{getInitials(authorName)}</span>
            )}
          </button>

          {/* Header Info + Menu */}
          <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <button
                  type="button"
                  onClick={() => onOpenAuthor(ticket.author)}
                  className="cursor-pointer truncate text-left text-[14.5px] font-semibold tracking-[-0.01em] text-[#161513] hover:underline dark:text-white"
                >
                  {authorName}
                </button>
                <TicketTimer
                  createdAt={ticket.created_at}
                  resolvedAt={ticket.resolved_at}
                  status={ticket.status}
                />
              </div>
              <p className="mt-0.5 text-[12px] text-[#57544D] dark:text-[#A1A1A1]">
                {authorRoom}
              </p>
            </div>

            {/* Three-dot Menu (Edit / Delete / Report) */}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                aria-label="Post options"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="grid size-8 cursor-pointer place-items-center rounded-full text-[#57544D] transition-colors hover:bg-[#161513]/[0.06] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="size-4"
                >
                  <circle cx="12" cy="5" r="1.75" />
                  <circle cx="12" cy="12" r="1.75" />
                  <circle cx="12" cy="19" r="1.75" />
                </svg>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-9 z-30 min-w-[160px] overflow-hidden rounded-2xl bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.2)] ring-1 ring-[#161513]/[0.1] dark:bg-[#171717] dark:ring-white/[0.14]">
                  {canAuthorEditOrDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onEdit(ticket);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[#161513] hover:bg-[#161513]/[0.05] dark:text-white dark:hover:bg-white/[0.08]"
                    >
                      Edit Post
                    </button>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete(ticket);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[#B4232C] hover:bg-[#E5484D]/[0.08] dark:text-[#ff9da0] dark:hover:bg-[#E5484D]/15"
                    >
                      Delete Post
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onReport(ticket);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-[#57544D] hover:bg-[#161513]/[0.05] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
                  >
                    Report Post
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </RollerBand>

      {/* Row 2: Title */}
      <RollerBand className="px-4 pt-2.5 sm:px-5">
        <div className="pl-[52px]">
          <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.015em] text-[#161513] dark:text-white">
            {ticket.title}
          </h3>
        </div>
      </RollerBand>

      {/* Row 3: Description */}
      <RollerBand className="px-4 pt-1 sm:px-5">
        <div className="pl-[52px]">
          <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[#242423] dark:text-[#FAFAFA]/85">
            {ticket.description}
          </p>
        </div>
      </RollerBand>

      {/* Row 4: Photo Media (14-strip cylindrical mesh so tall photos curve seamlessly) */}
      {photoUrl && (
        <div className="px-4 pt-3 sm:px-5">
          <div className="pl-[52px]">
            <button
              type="button"
              onClick={() => onOpenPhoto(photoUrl, ticket.title)}
              className="block w-full cursor-zoom-in text-left"
            >
              <RollerPhoto
                src={photoUrl}
                alt={ticket.title}
                className="block max-h-[340px] w-full object-cover transition-transform duration-300 hover:scale-[1.01]"
              />
            </button>
          </div>
        </div>
      )}

      {/* Row 5: Status & Metadata Pills (below uploaded photo / description) */}
      <RollerBand
        className={`px-4 pt-3 sm:px-5 ${!hasActionBar && !ticket.admin_note ? "pb-4 sm:pb-5" : ""}`}
      >
        <div className="pl-[52px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusPill
              status={ticket.status}
              reopenCount={ticket.reopen_count ?? 0}
            />
            <span className="rounded-full bg-[#F8F7FF] px-2.5 py-0.5 font-mono text-[10.5px] text-[#57544D] ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-white/[0.06] dark:text-[#A1A1A1] dark:ring-white/[0.08]">
              {getTicketFloorLabel(ticket.floor)} · {ticket.spot}
            </span>
            <span className="rounded-full bg-[#F8F7FF] px-2.5 py-0.5 font-mono text-[10.5px] text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-white/[0.06] dark:text-[#FAFAFA] dark:ring-white/[0.08]">
              {getTicketCategoryLabel(ticket.category)}
            </span>
          </div>
        </div>
      </RollerBand>

      {/* Row 6: Admin Note Callout */}
      {ticket.admin_note && (
        <RollerBand
          className={`px-4 pt-3 sm:px-5 ${!hasActionBar ? "pb-4 sm:pb-5" : ""}`}
        >
          <div className="pl-[52px]">
            <div className="rounded-xl border-l-2 border-[#9381FF] bg-[#F8F7FF] px-3 py-2 text-[12.5px] text-[#242423] dark:border-[#B8B8FF] dark:bg-[#171717] dark:text-[#FAFAFA]/90">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#57544D] dark:text-[#A1A1A1]">
                Staff Note ·{" "}
              </span>
              {ticket.admin_note}
            </div>
          </div>
        </RollerBand>
      )}

      {/* Row 7: Action Bar across POVs */}
      {hasActionBar && (
        <RollerBand className="px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5">
        <div className="pl-[52px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Left group: Author verification or Staff actions */}
            <div className="flex flex-wrap items-center gap-2">
              {canAuthorVerify && (
                <>
                  <button
                    type="button"
                    disabled={!!busyAction}
                    onClick={() => onConfirmResolved(ticket)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
                  >
                    {busyAction === "confirm" ? (
                      <LiquidDots size="xs" className="text-white" />
                    ) : (
                      "Confirm Resolved"
                    )}
                  </button>

                  {canReject && (
                    <button
                      type="button"
                      disabled={!!busyAction}
                      onClick={() => onReject(ticket)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#E5484D]/10 px-3.5 text-[12px] font-medium text-[#B4232C] ring-1 ring-inset ring-[#E5484D]/25 transition-colors hover:bg-[#E5484D]/15 disabled:cursor-wait dark:bg-[#E5484D]/15 dark:text-[#ff9da0]"
                    >
                      {busyAction === "reject" ? (
                        <LiquidDots size="xs" className="text-current" />
                      ) : (
                        "Reject"
                      )}
                    </button>
                  )}
                </>
              )}

              {isStaff && isLive && (
                <>
                  <button
                    type="button"
                    disabled={!!busyAction}
                    onClick={() => onOpenNote(ticket)}
                    className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#F8F7FF] px-3.5 text-[12px] font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 transition-colors hover:bg-[#B8B8FF]/25 dark:bg-[#171717] dark:text-white dark:ring-white/[0.1] dark:hover:bg-white/[0.08]"
                  >
                    {ticket.admin_note ? "Edit Note" : "Mark Note"}
                  </button>

                  <button
                    type="button"
                    disabled={!!busyAction}
                    onClick={() => onResolve(ticket)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#161513] px-3.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-wait dark:bg-white dark:text-black"
                  >
                    {busyAction === "resolve" ? (
                      <LiquidDots size="xs" className="text-current" />
                    ) : (
                      "Resolve"
                    )}
                  </button>
                </>
              )}
            </div>

            {/* Right: Upvote Pill (hidden for closed/history issues) */}
            {showUpvote && (
              <button
                type="button"
                onClick={() => onToggleUpvote(ticket)}
                aria-pressed={!!ticket.viewer_has_upvoted}
                className={`ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 font-mono text-[12px] font-medium tabular-nums ring-1 ring-inset transition-colors ${
                  ticket.viewer_has_upvoted
                    ? "bg-[#9381FF] text-white ring-[#9381FF]/30 dark:bg-[#9381FF] dark:text-white dark:ring-[#B8B8FF]/30"
                    : "bg-[#F8F7FF] text-[#57544D] ring-[#B8B8FF]/45 hover:text-[#161513] dark:bg-[#171717] dark:text-[#A1A1A1] dark:ring-white/[0.1] dark:hover:text-white"
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill={ticket.viewer_has_upvoted ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-3.5"
                >
                  <path d="m18 15-6-6-6 6" />
                </svg>
                <span>Upvote</span>
                <span>{ticket.upvote_count ?? 0}</span>
              </button>
            )}
          </div>
        </div>
        </RollerBand>
      )}
    </article>
  );
}
