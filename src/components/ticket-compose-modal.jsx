"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LiquidDots } from "@/components/loader";
import { SlideCommit } from "@/components/slide-commit";
import { SwipeDismissModal } from "@/components/swipe-dismiss";
import { compressTicketPhoto, getTicketPhotoUrl } from "@/lib/image-compress";
import { playCue } from "@/lib/sound";
import { createClient } from "@/lib/supabase/client";
import {
  getTicketCategoryLabel,
  getTicketFloorLabel,
  TICKET_CATEGORIES,
  TICKET_FLOORS,
  TICKET_PHOTO_BUCKET,
} from "@/lib/tickets";

const GLIDE = [0.22, 1, 0.36, 1];
const POP = { type: "spring", stiffness: 520, damping: 32 };

function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Pouring dropdown menu in MessageComposer style (sliding active highlight + staggered blur reveal).
 */
function PourMenu({ open, label, value, options, onSelect, layoutId, still }) {
  const wrapRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!open) setMenuOpen(false);
  }, [open]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", onOutside);
    return () => document.removeEventListener("pointerdown", onOutside);
  }, [menuOpen]);

  const activeLabel =
    options.find((o) => o.id === value)?.label ?? options[0]?.label ?? "";

  return (
    <div ref={wrapRef} className="relative">
      <motion.button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={menuOpen}
        aria-label={label}
        onClick={() => setMenuOpen((m) => !m)}
        whileTap={still ? undefined : { scale: 0.96 }}
        transition={POP}
        className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium outline-none transition-colors ${
          menuOpen
            ? "bg-white text-[#242423] shadow-[0_1px_2px_rgba(0,0,0,0.06)] dark:bg-white/15 dark:text-white"
            : "text-[#242423] hover:bg-white/75 dark:text-[#FAFAFA] dark:hover:bg-white/10"
        }`}
      >
        <span className="max-w-[120px] truncate">{activeLabel}</span>
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ rotate: menuOpen ? 180 : 0 }}
          transition={POP}
          className="size-3.5 opacity-55"
        >
          <path d="m6 9 6 6 6-6" />
        </motion.svg>
      </motion.button>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="listbox"
            aria-label={label}
            initial={
              still
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.96, filter: "blur(4px)" }
            }
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={
              still
                ? { opacity: 0 }
                : { opacity: 0, y: -4, scale: 0.97, filter: "blur(3px)" }
            }
            transition={{ duration: 0.2, ease: GLIDE }}
            className="absolute left-0 top-full z-40 mt-2 w-48 rounded-2xl bg-white p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_14px_32px_-8px_rgba(0,0,0,0.22)] ring-1 ring-[#161513]/[0.08] dark:bg-[#1c1c1c] dark:ring-white/[0.12]"
          >
            {options.map((opt) => {
              const selected = opt.id === value;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onSelect(opt.id);
                    setMenuOpen(false);
                  }}
                  className="relative flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] font-medium text-[#242423] dark:text-[#FAFAFA]"
                >
                  {selected && (
                    <motion.span
                      layoutId={layoutId}
                      transition={still ? { duration: 0 } : POP}
                      className="absolute inset-0 rounded-xl bg-[#242423]/[0.06] dark:bg-white/[0.1]"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                  {selected && (
                    <span className="relative z-10 font-mono text-[10px] opacity-70">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Post / Edit Hostel Issue modal in clean MessageComposer style
 * with generous breathable spacing + SlideCommit slider.
 */
export function TicketComposeModal({
  open,
  mode = "create",
  initialTicket = null,
  viewerId,
  dailyQuota,
  onClose,
  onSaved,
}) {
  const reduced = !!useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const supabase = useMemo(() => createClient(), []);
  const fileInputRef = useRef(null);
  const detailsRef = useRef(null);
  const closeTimerRef = useRef(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("PLUMBING");
  const [floor, setFloor] = useState("GROUND");
  const [spot, setSpot] = useState("");
  const [description, setDescription] = useState("");

  const [existingPhotoPath, setExistingPhotoPath] = useState(null);
  const [compressedPhoto, setCompressedPhoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [compressMeta, setCompressMeta] = useState("");
  const [compressing, setCompressing] = useState(false);

  const [focused, setFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [similarTickets, setSimilarTickets] = useState([]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setCompressing(false);
    setSubmitting(false);
    setCompressedPhoto(null);
    setCompressMeta("");

    if (mode === "edit" && initialTicket) {
      setTitle(initialTicket.title || "");
      setCategory(initialTicket.category || "PLUMBING");
      setFloor(initialTicket.floor || "GROUND");
      setSpot(initialTicket.spot || "");
      setDescription(initialTicket.description || "");
      setExistingPhotoPath(initialTicket.photo_path || null);
      setPreviewUrl(getTicketPhotoUrl(initialTicket.photo_path));
    } else {
      setTitle("");
      setCategory("PLUMBING");
      setFloor("GROUND");
      setSpot("");
      setDescription("");
      setExistingPhotoPath(null);
      setPreviewUrl(null);
    }
  }, [open, mode, initialTicket]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  useEffect(() => {
    if (!open || mode !== "create") {
      setSimilarTickets([]);
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          tab: "live",
          floor,
          category,
          limit: "3",
        });
        const cleanQ = title.trim();
        if (cleanQ.length >= 3) {
          params.set("q", cleanQ);
        }
        const res = await fetch(`/api/tickets?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        setSimilarTickets(
          Array.isArray(data.tickets) ? data.tickets.slice(0, 2) : [],
        );
      } catch {
        // Ignore abort / offline lookup errors
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, mode, floor, category, title]);

  useEffect(() => {
    const el = detailsRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(180, Math.max(88, el.scrollHeight))}px`;
  }, [description, open]);

  if (!open) return null;

  const isCreate = mode === "create";
  const quotaExhausted = isCreate && (dailyQuota?.remaining ?? 1) <= 0;
  const hasContent = Boolean(
    title.trim() || spot.trim() || description.trim() || previewUrl
  );

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    setCompressing(true);
    try {
      const result = await compressTicketPhoto(file);
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
      setCompressedPhoto(result);
      setExistingPhotoPath(null);
      setPreviewUrl(URL.createObjectURL(result.blob));
      setCompressMeta(
        `${formatBytes(file.size)} → ${formatBytes(result.blob.size)}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process photo.");
    } finally {
      setCompressing(false);
    }
  }

  function handleRemovePhoto() {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setCompressedPhoto(null);
    setExistingPhotoPath(null);
    setPreviewUrl(null);
    setCompressMeta("");
  }

  function handleClearDraft() {
    setTitle("");
    setSpot("");
    setDescription("");
    setError("");
    handleRemovePhoto();
  }

  async function handleCommit() {
    if (submitting || compressing) {
      throw new Error("Please wait for the photo to finish processing.");
    }
    setError("");

    if (quotaExhausted) {
      const msg = "Daily limit reached for your account.";
      setError(msg);
      throw new Error(msg);
    }

    const cleanTitle = title.trim();
    const cleanSpot = spot.trim();
    const cleanDescription = description.trim();

    if (cleanTitle.length < 3 || cleanTitle.length > 120) {
      const msg = "Title must be between 3 and 120 characters.";
      setError(msg);
      throw new Error(msg);
    }
    if (cleanSpot.length < 2 || cleanSpot.length > 120) {
      const msg = "Exact spot must be between 2 and 120 characters.";
      setError(msg);
      throw new Error(msg);
    }
    if (cleanDescription.length < 5 || cleanDescription.length > 1000) {
      const msg = "Details must be between 5 and 1000 characters.";
      setError(msg);
      throw new Error(msg);
    }

    setSubmitting(true);
    let newlyUploadedPath = null;

    try {
      let finalPhotoPath = existingPhotoPath;

      if (compressedPhoto) {
        const fileName = `${crypto.randomUUID()}.${compressedPhoto.extension}`;
        const storagePath = `${viewerId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from(TICKET_PHOTO_BUCKET)
          .upload(storagePath, compressedPhoto.blob, {
            contentType: compressedPhoto.contentType,
            cacheControl: "31536000",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(uploadError.message || "Photo upload failed.");
        }

        newlyUploadedPath = storagePath;
        finalPhotoPath = storagePath;
      }

      const payload = {
        title: cleanTitle,
        description: cleanDescription,
        category,
        floor,
        spot: cleanSpot,
        photo_path: finalPhotoPath,
      };

      const endpoint = isCreate
        ? "/api/tickets"
        : `/api/tickets/${initialTicket.id}`;
      const method = isCreate ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isCreate ? payload : { action: "edit", ...payload }
        ),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (newlyUploadedPath) {
          await supabase.storage
            .from(TICKET_PHOTO_BUCKET)
            .remove([newlyUploadedPath])
            .catch(() => {});
        }
        throw new Error(data?.error || "Could not save ticket.");
      }

      playCue("success", { emphasis: "subtle" });
      onSaved(data);

      closeTimerRef.current = window.setTimeout(() => {
        onClose();
      }, 950);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      setError(msg);
      throw err;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isCreate ? "Report hostel issue" : "Edit issue"}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-2.5 pb-5 backdrop-blur-xs sm:items-center sm:p-5"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <SwipeDismissModal
        axis="y"
        showHandle
        disabled={submitting}
        onClose={() => {
          if (!submitting) onClose();
        }}
        initial={
          reduced ? false : { opacity: 0, y: 18, filter: "blur(6px)" }
        }
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.3, ease: GLIDE }}
        onClick={(e) => e.stopPropagation()}
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setFocused(false);
          }
        }}
        style={{
          boxShadow: focused
            ? "0 0 0 4px rgba(36,36,35,0.08), 0 18px 40px -16px rgba(0,0,0,0.3)"
            : "0 1px 2px rgba(0,0,0,0.06), 0 14px 34px -14px rgba(0,0,0,0.24)",
        }}
        className="flex max-h-[88vh] w-full max-w-[540px] flex-col overflow-visible rounded-[30px] bg-white p-3.5 text-[#242423] ring-1 ring-[#161513]/[0.08] sm:p-4 dark:bg-[#141414] dark:text-white dark:ring-white/[0.12]"
      >
        {/* Top Composer Toolbar: Category + Floor + Clear Bin + Close (outside scroll so Pour menus never clip) */}
        <div className="relative z-20 flex flex-wrap items-center gap-1 rounded-[20px] bg-[#F8F7FF] p-1.5 ring-1 ring-inset ring-[#B8B8FF]/35 dark:bg-white/[0.06] dark:ring-white/[0.08]">
          <PourMenu
            open={open}
            label="Issue Category"
            value={category}
            options={TICKET_CATEGORIES}
            onSelect={setCategory}
            layoutId={`${uid}-cat-glide`}
            still={reduced}
          />

          <span
            aria-hidden="true"
            className="mx-0.5 h-4 w-px bg-[#242423]/10 dark:bg-white/15"
          />

          <PourMenu
            open={open}
            label="Floor or Area"
            value={floor}
            options={TICKET_FLOORS}
            onSelect={setFloor}
            layoutId={`${uid}-floor-glide`}
            still={reduced}
          />

          <div className="ml-auto flex items-center gap-1">
            <AnimatePresence initial={false}>
              {hasContent && !submitting && (
                <motion.button
                  type="button"
                  aria-label="Clear draft"
                  title="Clear draft"
                  onClick={handleClearDraft}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
                  transition={POP}
                  className="grid size-9 cursor-pointer place-items-center rounded-full text-[#d64545] transition-colors hover:bg-[#d64545]/10"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="size-4"
                  >
                    <path d="M3 6h18" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    <path d="M19 8v12c0 1-1 2-2 2H7c-1 0-2-1-2-2V8" />
                  </svg>
                </motion.button>
              )}
            </AnimatePresence>

            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              aria-label="Close dialog"
              className="grid size-9 cursor-pointer place-items-center rounded-full text-[#242423]/55 transition-colors hover:bg-white/80 hover:text-[#242423] dark:text-white/55 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* Seamless Writing Area with Breathable Spacing */}
          <div className="space-y-3.5 px-3.5 pt-5">
            <input
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isCreate ? "What's broken or needs fixing?" : "Issue title"
              }
              className="w-full bg-transparent py-0.5 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-[#161513] outline-none placeholder:text-[#242423]/35 dark:text-white dark:placeholder:text-white/35"
            />

            <div className="flex items-center gap-2 border-y border-dashed border-[#242423]/10 py-3 dark:border-white/10">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 shrink-0 text-[#57544D] dark:text-[#A1A1A1]"
              >
                <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <input
                type="text"
                maxLength={120}
                value={spot}
                onChange={(e) => setSpot(e.target.value)}
                placeholder={`Exact spot on ${getTicketFloorLabel(floor)} (e.g. Right Wing Washroom)`}
                className="w-full bg-transparent text-[14.5px] text-[#242423] outline-none placeholder:text-[#242423]/40 dark:text-[#FAFAFA] dark:placeholder:text-white/40"
              />
            </div>

            <textarea
              ref={detailsRef}
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={`Describe the ${getTicketCategoryLabel(category).toLowerCase()} issue in detail...`}
              className="w-full resize-none bg-transparent pt-1 text-[16px] leading-relaxed text-[#242423] outline-none placeholder:text-[#242423]/40 dark:text-[#FAFAFA] dark:placeholder:text-white/40"
            />

            {isCreate && similarTickets.length > 0 && (
              <div className="rounded-2xl bg-[#F8F7FF] p-3 ring-1 ring-inset ring-[#B8B8FF]/55 dark:bg-[#9381FF]/10 dark:ring-[#9381FF]/30">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#9381FF] dark:text-[#B8B8FF]">
                  Already reported on {getTicketFloorLabel(floor)}?
                </p>
                <div className="mt-1.5 space-y-1">
                  {similarTickets.map((dup) => (
                    <div
                      key={dup.id}
                      className="flex items-center justify-between gap-2 text-[12px]"
                    >
                      <span className="truncate font-medium text-[#161513] dark:text-white">
                        {dup.title} · {dup.spot}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                        ▲ {dup.upvote_count ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                  You can close &amp; upvote an existing issue instead of posting a duplicate.
                </p>
              </div>
            )}
          </div>

          {/* Attachment Thumbnail Preview */}
          <AnimatePresence initial={false}>
            {(previewUrl || compressing) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.26, ease: GLIDE }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-3.5 px-3.5 pb-1 pt-3">
                  {compressing ? (
                    <div className="grid size-16 place-items-center rounded-2xl bg-[#f1f1ef] dark:bg-white/[0.06]">
                      <LiquidDots size="xs" />
                    </div>
                  ) : (
                    previewUrl && (
                      <div className="relative size-16 shrink-0 overflow-hidden rounded-2xl bg-[#f1f1ef] ring-1 ring-[#161513]/[0.08] dark:bg-white/[0.06] dark:ring-white/[0.12]">
                        <img
                          src={previewUrl}
                          alt="Issue attachment"
                          className="size-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label="Remove photo"
                          onClick={handleRemovePhoto}
                          className="absolute right-1 top-1 grid size-5 cursor-pointer place-items-center rounded-full bg-black/75 text-[10px] font-bold text-white hover:bg-black"
                        >
                          ✕
                        </button>
                      </div>
                    )
                  )}
                  <div className="min-w-0 text-[12px]">
                    <p className="font-medium text-[#242423] dark:text-white">
                      {compressing ? "Compressing photo..." : "Photo attached"}
                    </p>
                    {compressMeta && (
                      <p className="mt-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                        {compressMeta}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Inline Error Notice */}
          <AnimatePresence initial={false}>
            {error && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: GLIDE }}
                className="overflow-hidden"
              >
                <div className="px-1.5 pt-3">
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-2xl bg-[#d64545]/[0.08] px-3.5 py-2.5 text-[12.5px] text-[#b42828] dark:bg-[#d64545]/15 dark:text-[#ff9da0]"
                  >
                    <span>{error}</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Bar: Attach Photo + Character Count + SlideCommit Slider */}
          <div className="mt-4 space-y-3.5 px-1.5 pb-1 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={handleFileSelect}
              />
              <button
                type="button"
                disabled={compressing || submitting || quotaExhausted}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#F8F7FF] px-3.5 text-[12.5px] font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 transition-colors hover:bg-[#B8B8FF]/25 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/[0.08] dark:text-white/85 dark:ring-white/[0.1] dark:hover:bg-white/[0.12]"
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
                  <path d="M12 5v14" />
                  <path d="M5 12h14" />
                </svg>
                <span>{previewUrl ? "Change photo" : "Add photo"}</span>
              </button>

              <div className="flex items-center gap-2">
                {isCreate && dailyQuota && (
                  <span
                    title="Daily issue quota (rolling 24h window)"
                    className={`inline-flex h-7 items-center rounded-full px-2.5 font-mono text-[11px] font-medium tabular-nums ring-1 ring-inset ${
                      quotaExhausted
                        ? "bg-[#E5484D]/10 text-[#B4232C] ring-[#E5484D]/25 dark:bg-[#E5484D]/15 dark:text-[#ff9da0]"
                        : dailyQuota.remaining === 1
                          ? "bg-amber-500/12 text-amber-800 ring-amber-500/25 dark:text-amber-300"
                          : "bg-[#F8F7FF] text-[#57544D] ring-[#B8B8FF]/45 dark:bg-white/[0.06] dark:text-[#B8B8FF] dark:ring-[#B8B8FF]/25"
                    }`}
                  >
                    {dailyQuota.remaining}/{dailyQuota.limit} left today
                  </span>
                )}

                <span className="font-mono text-[11px] tabular-nums text-[#242423]/45 dark:text-white/45">
                  {description.length}/1000
                </span>
              </div>
            </div>

            {quotaExhausted ? (
              <div className="flex h-[56px] w-full items-center justify-center rounded-full bg-[#E5484D]/[0.08] px-4 text-center text-[13px] font-medium text-[#B4232C] ring-1 ring-inset ring-[#E5484D]/20 dark:bg-[#E5484D]/15 dark:text-[#ff9da0]">
                Daily limit reached ({dailyQuota.used}/{dailyQuota.limit}).{" "}
                {dailyQuota.nextSlotAt
                  ? `Next slot unlocks at ${new Date(
                      dailyQuota.nextSlotAt
                    ).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                    })}.`
                  : "Resets in 24h."}
              </div>
            ) : (
              <SlideCommit
                key={`${mode}-${initialTicket?.id ?? "new"}`}
                label={isCreate ? "Slide to post issue" : "Slide to save changes"}
                pendingLabel={isCreate ? "Posting" : "Saving"}
                doneLabel={isCreate ? "Posted" : "Saved"}
                resetAfter={0}
                onCommit={handleCommit}
                className="w-full ring-1 ring-inset ring-[#161513]/[0.08] dark:!bg-white/[0.12] dark:ring-white/[0.14]"
              />
            )}
          </div>
        </div>
      </SwipeDismissModal>
    </div>
  );
}
