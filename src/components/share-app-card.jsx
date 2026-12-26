"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { Check, Link2, Share2 } from "lucide-react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { PERMANENT_SITE_URL, SITE_NAME } from "@/lib/site";
import { playCue } from "@/lib/sound";
import { notifyToast } from "@/lib/notify";

const HOVER_SPRING = { stiffness: 260, damping: 22, mass: 0.7 };
const MAX_TILT = 10;
const HOVER_SCALE = 1.03;
const STAMP_NOTCHES = [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200];

/**
 * Compact 3D hoverable postage-stamp QR section for inviting hostelmates on /profile.
 * Always shares the permanent free Workers domain so links outlive custom domain expiry.
 */
export function ShareAppCard({ className = "" }) {
  const reduced = !!useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const maskId = `${uid}-qr-stamp-mask`;
  const [copied, setCopied] = useState(false);

  // Desktop mouse + mobile touch 3D tilt only
  const nx = useMotionValue(0.5);
  const ny = useMotionValue(0.5);
  const hover = useSpring(0, HOVER_SPRING);
  const hoverRotateX = useSpring(
    useTransform(ny, [0, 1], [MAX_TILT, -MAX_TILT]),
    HOVER_SPRING
  );
  const hoverRotateY = useSpring(
    useTransform(nx, [0, 1], [-MAX_TILT, MAX_TILT]),
    HOVER_SPRING
  );
  const hoverScale = useTransform(hover, [0, 1], [1, HOVER_SCALE]);

  function updateTiltFromPointer(event) {
    if (reduced) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    nx.set(Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)));
    ny.set(Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)));
    hover.set(1);
  }

  function resetTilt() {
    nx.set(0.5);
    ny.set(0.5);
    hover.set(0);
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(PERMANENT_SITE_URL);
      playCue("success", { emphasis: "subtle" });
      notifyToast({
        kind: "success",
        title: "Invite link copied",
        description: "Share it with your hostelmates.",
        duration: 2800,
      });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement("input");
      input.value = PERMANENT_SITE_URL;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      playCue("success", { emphasis: "subtle" });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleShare() {
    const shareData = {
      title: SITE_NAME,
      text: "Check out JCB Niwas — Sir J.C. Bose Hostel Portal, DTU",
      url: PERMANENT_SITE_URL,
    };

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        playCue("select", { emphasis: "subtle" });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }

    await handleCopyLink();
  }

  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <p className="text-[13px] font-medium tracking-[-0.01em] text-[#57544D] dark:text-[#A1A1A1]">
        Invite a Hostelmate
      </p>

      {/* 3D hover / touch tilt Postage-Stamp QR */}
      <div style={{ perspective: "800px" }} className="mt-3">
        <motion.div
          onPointerDown={updateTiltFromPointer}
          onPointerMove={updateTiltFromPointer}
          onPointerUp={resetTilt}
          onPointerCancel={resetTilt}
          onPointerLeave={resetTilt}
          style={
            reduced
              ? undefined
              : {
                  rotateX: hoverRotateX,
                  rotateY: hoverRotateY,
                  scale: hoverScale,
                  transformStyle: "preserve-3d",
                  touchAction: "pan-y",
                  willChange: "transform",
                }
          }
          className="relative grid size-[196px] cursor-pointer place-items-center drop-shadow-[0_12px_24px_rgba(22,21,19,0.16)] dark:drop-shadow-[0_16px_28px_rgba(0,0,0,0.85)]"
        >
          {/* Perforated postage-stamp scalloped edge */}
          <svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            className="pointer-events-none absolute inset-0 size-full"
          >
            <defs>
              <mask id={maskId}>
                <rect width="200" height="200" rx="4" fill="white" />
                {STAMP_NOTCHES.map((pos) => (
                  <g key={pos} fill="black">
                    <circle cx={pos} cy={0} r={5.5} />
                    <circle cx={pos} cy={200} r={5.5} />
                    <circle cx={0} cy={pos} r={5.5} />
                    <circle cx={200} cy={pos} r={5.5} />
                  </g>
                ))}
              </mask>
            </defs>
            <rect
              width="200"
              height="200"
              fill="#ffffff"
              mask={`url(#${maskId})`}
            />
          </svg>

          {/* Subtle inner stamp hairline + QR image */}
          <div className="relative z-10 rounded-xl border border-dashed border-[#B8B8FF]/70 bg-white p-2">
            <Image
              src="/visual-qr-stamp-JCB-Niwas.png"
              alt="QR code for JCB Niwas portal"
              width={142}
              height={142}
              className="size-[142px] select-none object-contain"
              draggable={false}
            />
          </div>
        </motion.div>
      </div>

      {/* Copy & Share Action Buttons */}
      <div className="mt-4 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleCopyLink}
          aria-label={copied ? "Link copied" : "Copy link"}
          title={copied ? "Copied!" : "Copy link"}
          className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium ring-1 ring-inset transition-colors ${
            copied
              ? "bg-emerald-600 text-white ring-emerald-600"
              : "bg-[#F8F7FF] text-[#161513] ring-[#B8B8FF]/50 hover:bg-[#B8B8FF]/25 dark:bg-[#171717] dark:text-white dark:ring-white/[0.12] dark:hover:bg-white/[0.12]"
          }`}
        >
          {copied ? (
            <Check className="size-3.5 shrink-0" />
          ) : (
            <Link2 className="size-3.5 shrink-0" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          aria-label="Share portal"
          title="Share"
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#9381FF] px-3.5 text-[12px] font-medium text-white shadow-[0_8px_18px_-6px_rgba(147,129,255,0.55)] ring-1 ring-inset ring-[#B8B8FF]/45 transition-colors hover:bg-[#826EF8]"
        >
          <Share2 className="size-3.5 shrink-0" />
          <span>Share</span>
        </button>
      </div>
    </div>
  );
}
