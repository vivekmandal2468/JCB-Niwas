"use client";

import { useEffect, useRef } from "react";

const PETAL_COLORS = [
  "#FDE8E9",
  "#FBCFE8",
  "#F9A8D4",
  "#FFB7C5",
  "#F472B6",
];

function drawSakuraPetal(ctx, s) {
  // Single cherry-blossom petal: narrow stem base, wide upper shoulders, subtle V-notch tip
  ctx.beginPath();
  ctx.moveTo(0, s * 0.55);
  ctx.bezierCurveTo(s * 0.46, s * 0.25, s * 0.48, -s * 0.32, s * 0.18, -s * 0.54);
  ctx.lineTo(0, -s * 0.36);
  ctx.lineTo(-s * 0.18, -s * 0.54);
  ctx.bezierCurveTo(-s * 0.48, -s * 0.32, -s * 0.46, s * 0.25, 0, s * 0.55);
  ctx.closePath();
  ctx.fill();
}

function drawSakuraBlossom(ctx, s) {
  // 5-petal cherry blossom flower with subtle center stamen dot
  const petalRadius = s * 0.72;
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.translate(0, -petalRadius * 0.45);
    drawSakuraPetal(ctx, petalRadius * 0.78);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1.2, s * 0.14), 0, Math.PI * 2);
  ctx.fillStyle = "#FDE047";
  ctx.fill();
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

/**
 * Full-screen canvas cherry blossom (sakura) shower.
 * Spawns petals for `durationMs`, then stops spawning and lets active petals
 * gently fade out before calling `onDone`.
 */
export function SakuraRain({ active, durationMs = 6500, onDone }) {
  const canvasRef = useRef(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!active) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) {
      onDoneRef.current?.();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const petalCount = width < 640 ? 42 : 68;
    const petals = Array.from({ length: petalCount }, (_, idx) => ({
      isBlossom: idx % 4 === 0,
      x: randomBetween(0, width),
      y: randomBetween(-height * 0.6, -12),
      size: idx % 4 === 0 ? randomBetween(9, 14) : randomBetween(8, 13),
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      speedX: randomBetween(-0.4, 1.3),
      speedY: randomBetween(1.4, 2.9),
      rotation: randomBetween(0, Math.PI * 2),
      rotationSpeed: randomBetween(-0.035, 0.035),
      wobble: randomBetween(0, Math.PI * 2),
      wobbleSpeed: randomBetween(0.025, 0.06),
      tilt: randomBetween(0.55, 1),
      alpha: randomBetween(0.65, 0.92),
    }));

    const startTime = performance.now();
    const fadeWindowMs = 1800;

    const drawFrame = (now) => {
      const elapsed = now - startTime;
      const stopping = elapsed >= durationMs;
      const fadeProgress = stopping
        ? Math.min(1, (elapsed - durationMs) / fadeWindowMs)
        : 0;

      ctx.clearRect(0, 0, width, height);

      let aliveCount = 0;

      for (const p of petals) {
        p.wobble += p.wobbleSpeed;
        p.x += p.speedX + Math.sin(p.wobble) * 0.9;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;

        if (p.y > height + 24) {
          if (!stopping) {
            p.y = randomBetween(-30, -10);
            p.x = randomBetween(-20, width + 20);
          } else {
            continue;
          }
        }

        if (p.x > width + 24) p.x = -20;
        if (p.x < -24) p.x = width + 20;

        const currentAlpha = p.alpha * (1 - fadeProgress);
        if (currentAlpha <= 0.01) continue;

        aliveCount++;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.max(0.35, Math.abs(Math.cos(p.wobble * 0.7)) * p.tilt));
        ctx.fillStyle = p.color;
        ctx.globalAlpha = currentAlpha;

        // Draw either a full 5-petal cherry blossom or a single notched sakura petal
        if (p.isBlossom) {
          drawSakuraBlossom(ctx, p.size);
        } else {
          drawSakuraPetal(ctx, p.size);
        }
        ctx.restore();
      }

      if (stopping && (fadeProgress >= 1 || aliveCount === 0)) {
        ctx.clearRect(0, 0, width, height);
        onDoneRef.current?.();
        return;
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
    };
  }, [active, durationMs]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60]"
    />
  );
}
