"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { LiquidDots } from "@/components/loader";
import { compressTicketPhoto, getTicketPhotoUrl } from "@/lib/image-compress";
import { playCue } from "@/lib/sound";
import { createClient } from "@/lib/supabase/client";
import {
  TICKET_CATEGORIES,
  TICKET_FLOORS,
  TICKET_PHOTO_BUCKET,
} from "@/lib/tickets";

const INPUT_CLASS =
  "h-10 w-full rounded-xl bg-[#161513]/[0.04] px-3.5 text-[13px] text-[#161513] outline-none ring-1 ring-inset ring-[#161513]/[0.08] transition-[background-color,box-shadow] placeholder:text-[#57544D]/60 focus:bg-white focus:ring-[#161513]/30 dark:bg-black/60 dark:text-white dark:ring-white/[0.1] dark:placeholder:text-[#A1A1A1]/50 dark:focus:bg-black dark:focus:ring-white/30";

function formatBytes(bytes) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Modal for raising a new ticket or editing an existing live ticket.
 * Compresses images in-browser before uploading directly to Supabase Storage.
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
  const supabase = useMemo(() => createClient(), []);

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

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

  if (!open) return null;

  const isCreate = mode === "create";
  const quotaExhausted = isCreate && (dailyQuota?.remaining ?? 1) <= 0;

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

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting || compressing) return;
    setError("");

    if (quotaExhausted) {
      setError("Daily limit reached (2 tickets per 24 hours).");
      return;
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
        title: title.trim(),
        description: description.trim(),
        category,
        floor,
        spot: spot.trim(),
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
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isCreate ? "Raise hostel issue" : "Edit issue"}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl ring-1 ring-[#161513]/[0.1] sm:rounded-3xl sm:p-6 dark:bg-[#141414] dark:ring-white/[0.12]"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#161513] dark:text-white">
              {isCreate ? "Report Hostel Issue" : "Edit Issue"}
            </h2>
            {isCreate && dailyQuota && (
              <p className="mt-0.5 font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                {dailyQuota.remaining} of {dailyQuota.limit} tickets remaining in
                24h
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close dialog"
            className="grid size-8 cursor-pointer place-items-center rounded-full bg-[#F5F5F5] text-[#57544D] hover:text-[#161513] dark:bg-white/[0.08] dark:text-[#A1A1A1] dark:hover:text-white"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E5484D]/30 bg-[#E5484D]/[0.06] px-3.5 py-2.5 text-[12.5px] text-[#B4232C] dark:bg-[#E5484D]/15 dark:text-[#ff9da0]"
            >
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block px-1 text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
              Issue Title
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Shower leaking in 2nd floor washroom"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block px-1 text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={INPUT_CLASS}
              >
                {TICKET_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block px-1 text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                Floor / Area
              </label>
              <select
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                className={INPUT_CLASS}
              >
                {TICKET_FLOORS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block px-1 text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
              Exact Spot
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={spot}
              onChange={(e) => setSpot(e.target.value)}
              placeholder="e.g. Right Wing Washroom / Near Room 214"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label className="mb-1 block px-1 text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
              Details
            </label>
            <textarea
              required
              rows={3}
              minLength={5}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what happened and how urgent it is..."
              className="w-full rounded-xl bg-[#161513]/[0.04] px-3.5 py-2.5 text-[13px] text-[#161513] outline-none ring-1 ring-inset ring-[#161513]/[0.08] transition-[background-color,box-shadow] placeholder:text-[#57544D]/60 focus:bg-white focus:ring-[#161513]/30 dark:bg-black/60 dark:text-white dark:ring-white/[0.1] dark:placeholder:text-[#A1A1A1]/50 dark:focus:bg-black dark:focus:ring-white/30"
            />
          </div>

          {/* Photo Picker + Compression Preview */}
          <div>
            <div className="mb-1 flex items-center justify-between px-1">
              <label className="text-[11.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                Photo (optional)
              </label>
              {compressMeta && (
                <span className="font-mono text-[10.5px] text-emerald-700 dark:text-emerald-400">
                  Compressed {compressMeta}
                </span>
              )}
            </div>

            {previewUrl ? (
              <div className="relative overflow-hidden rounded-2xl bg-[#F5F5F5] ring-1 ring-[#161513]/[0.08] dark:bg-black/60 dark:ring-white/[0.1]">
                <img
                  src={previewUrl}
                  alt="Issue preview"
                  className="max-h-48 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="absolute right-2.5 top-2.5 cursor-pointer rounded-full bg-black/75 px-3 py-1 text-[11px] font-medium text-white hover:bg-black"
                >
                  Remove
                </button>
              </div>
            ) : (
              <label className="flex h-20 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#161513]/20 bg-[#161513]/[0.02] text-center transition-colors hover:bg-[#161513]/[0.04] dark:border-white/20 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]">
                {compressing ? (
                  <LiquidDots size="sm" />
                ) : (
                  <>
                    <span className="text-[12.5px] font-medium text-[#161513] dark:text-white">
                      Tap to attach photo
                    </span>
                    <span className="mt-0.5 font-mono text-[10.5px] text-[#57544D] dark:text-[#A1A1A1]">
                      Auto-compressed in browser (JPG / PNG / WebP)
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="inline-flex h-10 cursor-pointer items-center rounded-full px-4 text-[13px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/[0.1] hover:text-[#161513] dark:text-[#A1A1A1] dark:ring-white/[0.12] dark:hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || compressing || quotaExhausted}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FFDD00] px-5 text-[13px] font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black"
            >
              {submitting ? (
                <LiquidDots size="xs" className="text-black" />
              ) : isCreate ? (
                "Post Issue"
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
