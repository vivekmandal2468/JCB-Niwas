"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";

const CylindricalRollerContext = createContext(null);

// Shared cylindrical drum geometry at the top of the viewport.
// Below Y_START the page is 100% flat; above Y_START text bands and photos
// follow the exact same cylinder contour receding into -Z.
const Y_START = 192;
const RADIUS = 200;
const PERSPECTIVE = 740;
const MAX_THETA = 1.05;
const S_MAX = RADIUS * MAX_THETA;
const SCROLL_RAMP_PX = 40;
const CANVAS_PAD_BOT = 48;

function clamp(min, val, max) {
  return val < min ? min : val > max ? max : val;
}

function evaluateCylinder(y, strength) {
  if (y >= Y_START || strength <= 0.001) {
    return { yCyl: y, w: 1 };
  }
  const s = (Y_START - y) * strength;
  const sClamped = Math.min(s, S_MAX);
  const theta = sClamped / RADIUS;
  const depth = RADIUS * (1 - Math.cos(theta));
  const w = PERSPECTIVE / (PERSPECTIVE + depth);
  const arcScreenHeight =
    RADIUS * Math.sin(theta) + Math.max(0, s - S_MAX) * Math.cos(MAX_THETA);
  const yCyl = y + (s - arcScreenHeight);
  return { yCyl, w };
}

function computeTopFadeAlpha(yViewport, strength) {
  const u = clamp(0, (135 - yViewport) / 135, 1) * strength;
  const smoothU = u * u * (3 - 2 * u);
  return 1 - 0.84 * smoothU;
}

/**
 * Computes the GPU-composited cylindrical transform, opacity, and top-horizon blur
 * for any horizontal text/UI band spanning untransformed viewport [yTop, yBot].
 */
function computeSliceStyle(yTop, yBot, strength) {
  const h = Math.max(1, yBot - yTop);
  const topPt = evaluateCylinder(yTop, strength);
  const botPt = evaluateCylinder(yBot, strength);

  const dy = botPt.yCyl - yBot;
  const wBot = botPt.w;
  const wTop = topPt.w;

  const ratioGap = Math.max(0, wBot / Math.max(0.5, wTop) - 1);
  const sinAlpha = Math.min(0.45, (PERSPECTIVE * ratioGap) / Math.max(h, 10));
  const alphaRad = Math.asin(sinAlpha);
  const deg = (alphaRad * 180) / Math.PI;

  const targetH = Math.max(0.5, botPt.yCyl - topPt.yCyl);
  const cosAlpha = Math.max(0.5, Math.cos(alphaRad));
  const scaleY = clamp(0.68, targetH / (h * cosAlpha), 1.04);

  const yCenter = (yTop + yBot) * 0.5;
  const u = clamp(0, (135 - yCenter) / 135, 1) * strength;
  const opacity = computeTopFadeAlpha(yCenter, strength);
  const blurPx = u > 0.15 ? ((u - 0.15) / 0.85) * 2.8 : 0;

  return {
    transform: `perspective(${PERSPECTIVE}px) translate3d(0, ${dy.toFixed(
      2
    )}px, 0) scale3d(${wBot.toFixed(4)}, ${scaleY.toFixed(4)}, 1) rotateX(${deg.toFixed(
      2
    )}deg)`,
    opacity: opacity < 0.995 ? opacity.toFixed(3) : "",
    filter: blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : "",
  };
}

function clearSliceStyle(el) {
  el.style.transform = "";
  el.style.transformOrigin = "";
  el.style.opacity = "";
  el.style.filter = "";
}

function applySliceStyle(el, yTop, yBot, strength) {
  if (yTop >= Y_START || strength <= 0.001) {
    clearSliceStyle(el);
    return false;
  }
  const style = computeSliceStyle(yTop, yBot, strength);
  el.style.transformOrigin = "50% 100%";
  el.style.transform = style.transform;
  el.style.opacity = style.opacity;
  el.style.filter = style.filter;
  return true;
}

/**
 * Builds the smooth curved rounded-rectangle silhouette along the cylinder
 * for a photo of size (cw x ch) starting at viewport yTop.
 */
function traceCylinderRoundedPath(ctx, cw, ch, yTop, strength) {
  const r = Math.min(16, cw * 0.1, ch * 0.1);
  const samples = [];

  // Dense samples around top/bottom rounded corners, smooth samples along curved sides
  const cornerSteps = 7;
  for (let i = 0; i <= cornerSteps; i++) {
    samples.push((i / cornerSteps) * r);
  }
  const midSteps = 12;
  for (let i = 1; i < midSteps; i++) {
    samples.push(r + (i / midSteps) * (ch - 2 * r));
  }
  for (let i = 0; i <= cornerSteps; i++) {
    samples.push(ch - r + (i / cornerSteps) * r);
  }

  const pts = samples.map((t) => {
    const pt = evaluateCylinder(yTop + t, strength);
    const bodyLeft = (cw * (1 - pt.w)) * 0.5;
    const bodyRight = cw - bodyLeft;

    let cornerInset = 0;
    if (t < r) {
      const dyCorner = r - t;
      cornerInset = (r - Math.sqrt(Math.max(0, r * r - dyCorner * dyCorner))) * pt.w;
    } else if (t > ch - r) {
      const dyCorner = t - (ch - r);
      cornerInset = (r - Math.sqrt(Math.max(0, r * r - dyCorner * dyCorner))) * pt.w;
    }

    return {
      lx: bodyLeft + cornerInset,
      rx: bodyRight - cornerInset,
      cy: pt.yCyl - yTop,
    };
  });

  ctx.beginPath();
  ctx.moveTo(pts[0].lx, pts[0].cy);
  for (let i = 0; i < pts.length; i++) {
    ctx.lineTo(pts[i].rx, pts[i].cy);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    ctx.lineTo(pts[i].lx, pts[i].cy);
  }
  ctx.closePath();
}

/**
 * Draws one seamless, non-sliced, non-tilting cylindrical projection of imgEl
 * onto canvasEl matching CSS object-cover, rounded corners, border, and top veil fade.
 */
function renderCurvedPhoto(entry, rect, strength, isDark) {
  const { imgEl, canvasEl } = entry;
  const cw = rect.width;
  const ch = rect.height;
  const nw = imgEl.naturalWidth;
  const nh = imgEl.naturalHeight;
  if (!nw || !nh || cw < 2 || ch < 2) return false;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetPxW = Math.round(cw * dpr);
  const targetPxH = Math.round((ch + CANVAS_PAD_BOT) * dpr);

  if (entry.lastPxW !== targetPxW || entry.lastPxH !== targetPxH) {
    canvasEl.width = targetPxW;
    canvasEl.height = targetPxH;
    canvasEl.style.height = `${(ch + CANVAS_PAD_BOT).toFixed(2)}px`;
    entry.lastPxW = targetPxW;
    entry.lastPxH = targetPxH;
  }

  const ctx = canvasEl.getContext("2d");
  if (!ctx) return false;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch + CANVAS_PAD_BOT);

  // Match CSS object-cover crop
  const targetRatio = cw / ch;
  const srcRatio = nw / nh;
  let cropX = 0;
  let cropY = 0;
  let cropW = nw;
  let cropH = nh;

  if (srcRatio > targetRatio) {
    cropW = nh * targetRatio;
    cropX = (nw - cropW) * 0.5;
  } else {
    cropH = nw / targetRatio;
    cropY = (nh - cropH) * 0.5;
  }

  const yTop = rect.top;
  const yBot = rect.bottom;
  const stepCss = 2;

  ctx.save();
  traceCylinderRoundedPath(ctx, cw, ch, yTop, strength);
  ctx.clip();

  // Draw 2px micro-strips with half-pixel overlap so there are zero visible bands
  for (let row = 0; row < ch; row += stepCss) {
    const nextRow = Math.min(ch, row + stepCss + 0.6);
    const pt = evaluateCylinder(yTop + row, strength);
    const ptNext = evaluateCylinder(yTop + nextRow, strength);

    const dw = cw * pt.w;
    const dx = (cw - dw) * 0.5;
    const destY = pt.yCyl - yTop;
    const dh = Math.max(0.8, ptNext.yCyl - yTop - destY);

    const sy = cropY + (row / ch) * cropH;
    const sh = Math.max(0.5, ((nextRow - row) / ch) * cropH);

    ctx.drawImage(imgEl, cropX, sy, cropW, sh, dx, destY, dw, dh);
  }

  // Subtle curved shading near the top crest so the surface feels wrapped over a cylinder
  const topEdgeY = evaluateCylinder(yTop, strength).yCyl - yTop;
  const horizonEdgeY = Math.min(
    ch,
    Math.max(topEdgeY + 24, evaluateCylinder(Math.min(yBot, Y_START), strength).yCyl - yTop)
  );
  if (yTop < 175 && horizonEdgeY > topEdgeY) {
    const shadeGrad = ctx.createLinearGradient(0, topEdgeY, 0, horizonEdgeY);
    shadeGrad.addColorStop(0, isDark ? "rgba(0,0,0,0.22)" : "rgba(22,21,19,0.08)");
    shadeGrad.addColorStop(0.55, isDark ? "rgba(0,0,0,0.05)" : "rgba(22,21,19,0.02)");
    shadeGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shadeGrad;
    ctx.fillRect(0, topEdgeY, cw, horizonEdgeY - topEdgeY);
  }

  ctx.restore();

  // Single continuous curved hairline border around the photo silhouette
  traceCylinderRoundedPath(ctx, cw, ch, yTop, strength);
  ctx.strokeStyle = isDark
    ? "rgba(255, 255, 255, 0.10)"
    : "rgba(22, 21, 19, 0.08)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Smooth continuous alpha fade into the top frosted veil (zero strip seams)
  if (yTop < 135) {
    const botAlphaY = evaluateCylinder(Math.min(yBot, 135), strength).yCyl - yTop;
    const span = Math.max(1, botAlphaY - topEdgeY);
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const maskGrad = ctx.createLinearGradient(0, topEdgeY, 0, botAlphaY);
    const stops = [0, 0.3, 0.65, 1];
    for (let i = 0; i < stops.length; i++) {
      const f = stops[i];
      const vy = yTop + f * (Math.min(yBot, 135) - yTop);
      const eraseAmount = 1 - computeTopFadeAlpha(vy, strength);
      maskGrad.addColorStop(f, `rgba(0,0,0,${eraseAmount.toFixed(3)})`);
    }
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, topEdgeY - 2, cw, span + 6);
    ctx.restore();
  }

  return true;
}

/**
 * Coordinates one unified 60fps requestAnimationFrame scroll pass across all
 * RollerBand and RollerPhoto children so the entire feed bends smoothly along
 * a single cylindrical roller path.
 */
export function CylindricalRollerProvider({ children }) {
  const entriesRef = useRef(new Set());
  const rafRef = useRef(0);
  const reducedRef = useRef(false);

  const updateAll = useCallback(() => {
    rafRef.current = 0;

    const entries = entriesRef.current;
    if (entries.size === 0) return;

    if (reducedRef.current) {
      for (const entry of entries) {
        if (!entry.dirty) continue;
        if (entry.type === "photo") {
          if (entry.baseWrapEl) entry.baseWrapEl.style.visibility = "";
          if (entry.canvasEl) entry.canvasEl.style.display = "none";
        } else if (entry.innerEl) {
          clearSliceStyle(entry.innerEl);
        }
        entry.dirty = false;
      }
      return;
    }

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const strength = clamp(0, scrollY / SCROLL_RAMP_PX, 1);
    const isDark = document.documentElement.classList.contains("dark");

    // Phase 1: Batch-read all untransformed outer bounding boxes to avoid layout thrashing.
    const measurements = [];
    for (const entry of entries) {
      const outer = entry.outerEl;
      if (!outer) continue;
      measurements.push({ entry, rect: outer.getBoundingClientRect() });
    }

    // Phase 2: Batch-write GPU-composited transforms across text bands and curved photos.
    for (let i = 0; i < measurements.length; i++) {
      const { entry, rect } = measurements[i];
      const yTop = rect.top;
      const yBot = rect.bottom;

      if (entry.type === "photo") {
        const readyToCurve =
          strength > 0.001 &&
          yTop < Y_START &&
          yBot >= -180 &&
          rect.height >= 20 &&
          entry.imgEl?.complete &&
          entry.imgEl?.naturalWidth > 0;

        if (!readyToCurve) {
          if (entry.dirty) {
            if (entry.baseWrapEl) entry.baseWrapEl.style.visibility = "";
            if (entry.canvasEl) entry.canvasEl.style.display = "none";
            entry.dirty = false;
          }
          continue;
        }

        const drawn = renderCurvedPhoto(entry, rect, strength, isDark);
        if (drawn) {
          if (entry.baseWrapEl) entry.baseWrapEl.style.visibility = "hidden";
          if (entry.canvasEl) entry.canvasEl.style.display = "block";
          entry.dirty = true;
        }
        continue;
      }

      const inner = entry.innerEl;
      if (!inner) continue;

      if (strength <= 0.001 || yTop >= Y_START || yBot < -180) {
        if (entry.dirty) {
          clearSliceStyle(inner);
          entry.dirty = false;
        }
        continue;
      }

      applySliceStyle(inner, yTop, yBot, strength);
      entry.dirty = true;
    }
  }, []);

  const scheduleUpdate = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(updateAll);
  }, [updateAll]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedRef.current = mq.matches;
    const onMqChange = (e) => {
      reducedRef.current = e.matches;
      scheduleUpdate();
    };
    mq.addEventListener("change", onMqChange);

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    scheduleUpdate();

    return () => {
      mq.removeEventListener("change", onMqChange);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [scheduleUpdate]);

  const registerBand = useCallback(
    (outerEl, innerEl) => {
      const entry = { type: "band", outerEl, innerEl, dirty: false };
      entriesRef.current.add(entry);
      scheduleUpdate();
      return () => {
        entriesRef.current.delete(entry);
      };
    },
    [scheduleUpdate]
  );

  const registerPhoto = useCallback(
    (outerEl, baseWrapEl, imgEl, canvasEl) => {
      const entry = {
        type: "photo",
        outerEl,
        baseWrapEl,
        imgEl,
        canvasEl,
        lastPxW: 0,
        lastPxH: 0,
        dirty: false,
      };
      entriesRef.current.add(entry);
      scheduleUpdate();
      return () => {
        entriesRef.current.delete(entry);
      };
    },
    [scheduleUpdate]
  );

  return (
    <CylindricalRollerContext.Provider
      value={{ registerBand, registerPhoto, scheduleUpdate }}
    >
      {children}
    </CylindricalRollerContext.Provider>
  );
}

/**
 * Returns a callback to trigger a roller re-measurement (e.g. after lazy images load).
 */
export function useRollerRefresh() {
  const ctx = useContext(CylindricalRollerContext);
  return ctx?.scheduleUpdate ?? null;
}

/**
 * Wraps a horizontal band of page content so it follows the global cylindrical
 * roller path seamlessly alongside adjacent bands.
 */
export function RollerBand({
  children,
  className = "",
  innerClassName = "",
}) {
  const ctx = useContext(CylindricalRollerContext);
  const outerRef = useRef(null);
  const innerRef = useRef(null);

  useEffect(() => {
    if (!ctx || !outerRef.current || !innerRef.current) return undefined;
    return ctx.registerBand(outerRef.current, innerRef.current);
  }, [ctx]);

  return (
    <div ref={outerRef} className={className}>
      <div ref={innerRef} className={innerClassName}>
        {children}
      </div>
    </div>
  );
}

/**
 * Renders a photo that displays a crisp native <img> when below the top roller
 * zone, and renders a 2px-smooth continuous 2D canvas cylindrical projection
 * while rolling over the cylinder at the top of the viewport.
 */
export function RollerPhoto({ src, alt, className = "" }) {
  const ctx = useContext(CylindricalRollerContext);
  const outerRef = useRef(null);
  const baseWrapRef = useRef(null);
  const imgRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (
      !ctx ||
      !outerRef.current ||
      !baseWrapRef.current ||
      !imgRef.current ||
      !canvasRef.current
    ) {
      return undefined;
    }
    return ctx.registerPhoto(
      outerRef.current,
      baseWrapRef.current,
      imgRef.current,
      canvasRef.current
    );
  }, [ctx, src]);

  return (
    <div ref={outerRef} className="relative w-full">
      <div
        ref={baseWrapRef}
        className="w-full overflow-hidden rounded-2xl bg-[#F8F7FF] ring-1 ring-[#B8B8FF]/45 dark:bg-[#171717] dark:ring-white/[0.1]"
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading="lazy"
          onLoad={() => ctx?.scheduleUpdate?.()}
          className={className}
        />
      </div>

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ display: "none" }}
        className="pointer-events-none absolute left-0 top-0 w-full"
      />
    </div>
  );
}
