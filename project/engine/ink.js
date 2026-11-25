// Procedural Hand-Inked Pen, Fur Cross-Hatching, Watercolor Wash & Grunge Engine
// Gives 100%-code graphics authentic Steve Cutts organic pen-and-ink + grimy texture DNA.

import { mulberry32, valueNoise2D, fbm2D, clamp, lerp } from './prng.js';
import { PALETTE } from './palette.js';

/**
 * Draw an organic, hand-inked polyline/curve with nib wobble & subtle width variation.
 * Points: array of [x, y].
 */
export function drawInkPolyline(ctx, pts, opts = {}) {
  if (!pts || pts.length < 2) return;
  const {
    color = PALETTE.ink,
    width = 2.4,
    wobble = 0.85,
    seed = 1,
    closed = false,
    taperStart = false,
    taperEnd = false,
    alpha = 1.0,
  } = opts;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha *= alpha;

  const n = closed ? pts.length : pts.length - 1;
  // Subdivide and perturb vertices deterministically
  const dense = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % pts.length];
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.min(8, Math.ceil(dist / 14)));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const x = p0[0] + dx * t;
      const y = p0[1] + dy * t;
      const nx = (valueNoise2D(x * 0.035 + seed * 7.3, y * 0.035 + seed * 3.1, seed) - 0.5) * 2 * wobble;
      const ny = (valueNoise2D(x * 0.035 + seed * 11.7, y * 0.035 + seed * 5.9, seed + 19) - 0.5) * 2 * wobble;
      dense.push([x + nx, y + ny]);
    }
  }
  if (!closed) {
    const last = pts[pts.length - 1];
    dense.push([last[0], last[1]]);
  }

  // Primary ink contour
  if (!taperStart && !taperEnd) {
    ctx.beginPath();
    ctx.moveTo(dense[0][0], dense[0][1]);
    for (let i = 1; i < dense.length; i++) {
      ctx.lineTo(dense[i][0], dense[i][1]);
    }
    if (closed) ctx.closePath();
    ctx.lineWidth = width;
    ctx.stroke();

    // Secondary subtle nib-pressure accent pass (adds authentic hand-drawn weight variation)
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < dense.length - 1; i++) {
      const p = dense[i];
      const q = dense[(i + 1) % dense.length];
      const pressure = valueNoise2D(i * 0.35 + seed, seed * 2.1, seed + 77);
      if (pressure > 0.52) {
        if (!started) {
          ctx.moveTo(p[0], p[1]);
          started = true;
        }
        ctx.lineTo(q[0], q[1]);
      } else {
        started = false;
      }
    }
    ctx.lineWidth = width * 1.38;
    ctx.globalAlpha *= 0.65;
    ctx.stroke();
  } else {
    // Variable tapered stroke (whiskers, fur tufts, claws, creases)
    const total = dense.length - 1;
    for (let i = 0; i < total; i++) {
      const t = i / Math.max(1, total - 1);
      let mult = 1.0;
      if (taperStart) mult *= Math.min(1, t * 3.5 + 0.15);
      if (taperEnd) mult *= Math.min(1, (1 - t) * 3.0 + 0.12);
      ctx.beginPath();
      ctx.moveTo(dense[i][0], dense[i][1]);
      ctx.lineTo(dense[i + 1][0], dense[i + 1][1]);
      ctx.lineWidth = Math.max(0.5, width * mult);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Sample a cubic Bezier curve into N points.
 */
export function sampleCubic(p0, p1, p2, p3, steps = 12) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
    const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
    out.push([x, y]);
  }
  return out;
}

/**
 * Sample a smooth closed Catmull-Rom spline through control points.
 */
export function sampleClosedSpline(ctrl, segSteps = 8) {
  const n = ctrl.length;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % n];
    const p3 = ctrl[(i + 2) % n];
    for (let s = 0; s < segSteps; s++) {
      const t = s / segSteps;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1[0] +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y =
        0.5 *
        (2 * p1[1] +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      pts.push([x, y]);
    }
  }
  return pts;
}

/**
 * Fill + hand-inked outline for an arbitrary polygon/spline.
 */
export function fillAndInkShape(ctx, pts, fillStyle, inkOpts = {}) {
  if (!pts || pts.length < 3) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  ctx.restore();
  drawInkPolyline(ctx, pts, { closed: true, ...inkOpts });
}

/**
 * Draw dense, contour-following directional fur cross-hatching inside the currently clipped path.
 * Matches Steve Cutts's exact pen-and-ink fur texture: sparse on top highlight, dense dark belly/haunches.
 */
export function drawFurHatching(ctx, bounds, opts = {}) {
  const {
    x0, y0, x1, y1,
  } = bounds;
  const {
    flowAngleFn = () => 0.15,
    density = 1.0,
    strokeLen = 11,
    seed = 42,
    inkColor = PALETTE.ink,
    lineWidth = 1.1,
    bellyBias = 0.65,
    crossHatchBelly = true,
  } = opts;

  const rng = mulberry32(seed);
  const w = x1 - x0;
  const h = y1 - y0;
  const count = Math.floor((w * h) / 260 * density);

  ctx.save();
  ctx.strokeStyle = inkColor;
  ctx.lineCap = 'round';

  // Primary directional fur strokes
  for (let i = 0; i < count; i++) {
    const rx = x0 + rng() * w;
    const ry = y0 + rng() * h;
    const ny = (ry - y0) / Math.max(1, h); // 0 = dorsal top, 1 = belly bottom
    // Sparser along top highlight ridge, denser along mid & belly
    if (ny < 0.25 && rng() < 0.45) continue;

    const ang = flowAngleFn(rx, ry) + (rng() - 0.5) * 0.36;
    const len = strokeLen * (0.6 + rng() * 0.85) * (0.75 + ny * 0.35);
    const curve = (rng() - 0.5) * 3.2;

    const mx = rx + Math.cos(ang) * len * 0.5 - Math.sin(ang) * curve;
    const my = ry + Math.sin(ang) * len * 0.5 + Math.cos(ang) * curve;
    const ex = rx + Math.cos(ang) * len;
    const ey = ry + Math.sin(ang) * len;

    ctx.globalAlpha = clamp(0.32 + ny * bellyBias * 0.65 + rng() * 0.18, 0.2, 0.92);
    ctx.lineWidth = lineWidth * (0.75 + ny * 0.55);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
  }

  // Secondary cross-hatching along deep shadowed belly & under-neck
  if (crossHatchBelly) {
    const crossCount = Math.floor(count * 0.38);
    for (let i = 0; i < crossCount; i++) {
      const rx = x0 + rng() * w;
      const ny = 0.55 + rng() * 0.45;
      const ry = y0 + ny * h;
      const ang = flowAngleFn(rx, ry) + 0.65 + (rng() - 0.5) * 0.4;
      const len = strokeLen * (0.5 + rng() * 0.65);
      ctx.globalAlpha = clamp((ny - 0.5) * 1.45, 0.12, 0.78);
      ctx.lineWidth = lineWidth * 0.95;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + Math.cos(ang) * len, ry + Math.sin(ang) * len);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draw hand-inked fur tufts bursting organically along the dorsal outline ridge.
 */
export function drawDorsalTufts(ctx, pts, opts = {}) {
  const { seed = 101, count = 24, len = 7, color = PALETTE.ink, lineWidth = 1.25 } = opts;
  const rng = mulberry32(seed);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const idx = Math.floor(rng() * (pts.length - 1));
    const p = pts[idx];
    const q = pts[(idx + 1) % pts.length];
    const tx = q[0] - p[0];
    const ty = q[1] - p[1];
    const d = Math.hypot(tx, ty) || 1;
    // Outward normal (assuming clockwise path -> left normal is outward top)
    const nx = ty / d;
    const ny = -tx / d;
    if (ny > 0.25) continue; // only dorsal/upper back tufts
    const l = len * (0.55 + rng() * 0.85);
    const sweep = -0.35 + (rng() - 0.5) * 0.4; // sweep backward
    const ax = (tx / d) * sweep + nx * 0.75;
    const ay = (ty / d) * sweep + ny * 0.75;
    const al = Math.hypot(ax, ay) || 1;
    ctx.globalAlpha = 0.55 + rng() * 0.35;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(p[0] + (ax / al) * l, p[1] + (ay / al) * l);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw dirty ink splatters & fabric stains (like the hero's pink shirt in F0730).
 */
export function drawInkSplatter(ctx, x0, y0, w, h, opts = {}) {
  const { count = 45, seed = 99, color = PALETTE.inkDark, maxR = 2.8, alpha = 0.38 } = opts;
  const rng = mulberry32(seed);
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = x0 + rng() * w;
    const y = y0 + rng() * h;
    const r = 0.5 + Math.pow(rng(), 2.2) * maxR;
    ctx.globalAlpha = alpha * (0.4 + rng() * 0.6);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + rng() * 0.8), rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Create a cached procedural tileable grunge/speckle concrete canvas (used in Shot 1 erosion & Shot 2 walls).
 */
export function createGrungeCanvas(width, height, opts = {}) {
  const {
    seed = 777,
    baseColor = null,
    speckleCount = 4500,
    blotchCount = 140,
    scratchCount = 120,
    darkTone = '#2a3324',
    midTone = '#68735b',
    lightTone = '#b6bca8',
  } = opts;

  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const ctx = cv.getContext('2d');
  const rng = mulberry32(seed);

  if (baseColor) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, width, height);
  }

  // Soft watercolor grime blotches
  for (let i = 0; i < blotchCount; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const rx = 25 + rng() * 140;
    const ry = 20 + rng() * 110;
    const g = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
    const col = rng() < 0.55 ? darkTone : rng() < 0.8 ? midTone : lightTone;
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.06 + rng() * 0.14;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Stippled concrete/chalkboard grit speckles
  for (let i = 0; i < speckleCount; i++) {
    const x = rng() * width;
    const y = rng() * height;
    const n = fbm2D(x * 0.012, y * 0.012, 3, seed);
    if (rng() > n + 0.15) continue;
    const r = 0.6 + Math.pow(rng(), 2.4) * 3.8;
    ctx.fillStyle = rng() < 0.5 ? darkTone : rng() < 0.85 ? midTone : lightTone;
    ctx.globalAlpha = 0.18 + rng() * 0.45;
    ctx.fillRect(x, y, r, r * (0.7 + rng() * 0.8));
  }

  // Scratches & distressed concrete cracks
  ctx.strokeStyle = darkTone;
  ctx.lineCap = 'round';
  for (let i = 0; i < scratchCount; i++) {
    let x = rng() * width;
    let y = rng() * height;
    const segs = 3 + Math.floor(rng() * 5);
    let ang = rng() * Math.PI * 2;
    ctx.globalAlpha = 0.1 + rng() * 0.22;
    ctx.lineWidth = 0.6 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < segs; s++) {
      ang += (rng() - 0.5) * 0.8;
      x += Math.cos(ang) * (8 + rng() * 24);
      y += Math.sin(ang) * (8 + rng() * 24);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.globalAlpha = 1.0;
  return cv;
}

/**
 * Draw hand-lettered satirical poster text with bold dark outline & organic wobble.
 */
export function drawPosterText(ctx, text, x, y, opts = {}) {
  const {
    font = '900 44px "Liberation Sans", "DejaVu Sans", sans-serif',
    fill = '#e6cf52',
    stroke = '#1b2119',
    strokeWidth = 5,
    align = 'center',
    baseline = 'middle',
    skewX = 0,
    skewY = 0,
    scaleX = 1,
    scaleY = 1,
    letterSpacing = 0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.transform(scaleX, skewY, skewX, scaleY, 0, 0);
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = 'round';
  if (letterSpacing && 'letterSpacing' in ctx) {
    ctx.letterSpacing = `${letterSpacing}px`;
  }
  if (strokeWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.strokeText(text, 0, 0);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
