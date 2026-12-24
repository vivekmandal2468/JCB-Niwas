"use client";

import { useEffect, useState } from "react";

function formatElapsed(ms) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60_000));
  if (totalMinutes < 1) return "Just now";
  if (totalMinutes < 60) return `${totalMinutes}m`;

  const hours = Math.floor(totalMinutes / 60);
  if (hours < 48) return `${hours}h`;

  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

function getTimerTone(hours, isDone) {
  if (isDone) {
    return {
      text: "text-emerald-700 dark:text-emerald-400",
      dot: "bg-emerald-500",
      label: "Fixed in",
    };
  }
  if (hours >= 48) {
    return {
      text: "text-[#E5484D] dark:text-[#ff7b80] animate-pulse",
      dot: "bg-[#E5484D] animate-ping",
      label: "Escalated (48h+)",
    };
  }
  if (hours >= 36) {
    return {
      text: "text-orange-600 dark:text-orange-400",
      dot: "bg-orange-500",
      label: "Urgent (36–48h)",
    };
  }
  if (hours >= 12) {
    return {
      text: "text-amber-600 dark:text-amber-400",
      dot: "bg-amber-500",
      label: "Pending (12–36h)",
    };
  }
  return {
    text: "text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
    label: "Active (0–12h)",
  };
}

/**
 * Isolated live elapsed clock component.
 * Keeping setInterval inside this leaf prevents the entire Feed from re-rendering.
 */
export function TicketTimer({ createdAt, resolvedAt, status }) {
  const isDone = status === "resolved" || status === "closed";
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (isDone) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [isDone]);

  const startMs = new Date(createdAt).getTime();
  const endMs = isDone && resolvedAt ? new Date(resolvedAt).getTime() : nowMs;
  const elapsedMs = Math.max(0, endMs - startMs);
  const hours = elapsedMs / 3_600_000;
  const tone = getTimerTone(hours, isDone);
  const formatted = formatElapsed(elapsedMs);

  return (
    <span
      title={`${tone.label} · ${formatted}`}
      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums ${tone.text}`}
    >
      <span className="relative flex size-1.5">
        <span className={`inline-flex size-1.5 rounded-full ${tone.dot}`} />
      </span>
      <span>{isDone ? `Fixed · ${formatted}` : formatted}</span>
    </span>
  );
}
