// Procedural Steve Cutts Quadrupedal Rat Rig — Pass 2 Masterpiece Anatomy
// Closely matched to frame_0130.png, frame_0165.png, and frame_0355.png:
//  - Plump pear-shaped arched rat silhouette with seamless haunch integration (NO harsh oval cut!)
//  - Ultra-dense 420+ stroke fine contour-following pen-and-ink fur cross-hatching + ruffled edge fur
//  - True planted-hind-foot rearing rig (spine pivots smoothly from hip while hind feet stay on floor!)
//  - Clean silhouette-only shadow pass (ZERO stray ink lines in cast shadow!) with multiply blend
//  - Crisp cel-shaded school uniform & strapped backpack overlay for uniformed student-rats

import { clamp, lerp, mulberry32 } from './prng.js';
import { PALETTE } from './palette.js';
import {
  drawInkPolyline,
  sampleClosedSpline,
  sampleCubic,
  drawFurHatching,
  drawDorsalTufts,
  drawInkSplatter,
} from './ink.js';

let _shadowCanvas = null;
let _shadowCtx = null;

function getShadowScratch() {
  if (!_shadowCanvas) {
    _shadowCanvas = document.createElement('canvas');
    _shadowCanvas.width = 1200;
    _shadowCanvas.height = 680;
    _shadowCtx = _shadowCanvas.getContext('2d');
  }
  return { cv: _shadowCanvas, ctx: _shadowCtx };
}

/**
 * Compute kinematic pose for rotary gallop OR crouch/rear/sniff/drop states.
 */
export function computeQuadPose(opts = {}) {
  const {
    mode = 'run',
    phase = 0,
    rearAmt = 0,
    sniffPitch = 0,
    sniffTwitch = 0,
    intensity = 1.0,
  } = opts;

  if (mode === 'run') {
    const a = phase * Math.PI * 2;
    const stretch = Math.sin(a) * intensity;
    const leap = Math.max(0, Math.sin(a - 0.15)) * intensity;
    const pitch = Math.cos(a - 0.55) * 0.20 * intensity;
    const arch = (-Math.sin(a) * 0.65 + Math.cos(a - 1.2) * 0.4) * intensity;
    const tailWave1 = Math.sin(a - 0.85) * intensity;
    const tailWave2 = Math.sin(a - 2.05) * intensity;

    return {
      rearAmt: 0,
      bodyLen: lerp(330, 398, (stretch + 1) * 0.5),
      bodyArch: 72 + arch * 28,          // Proud plump rounded rodent back arch!
      bellyDrop: 58 - stretch * 14,      // Full pear-shaped belly & haunches
      bodyPitch: pitch,
      leapY: -leap * 64,
      headPitch: pitch * 0.45 + Math.sin(a + 0.5) * 0.06 * intensity,
      earLag: -pitch * 0.4 - Math.cos(a) * 0.1 * intensity,
      whiskerSpread: -0.1 + sniffTwitch * 0.05,
      tailLift: -22 + tailWave1 * 58,
      tailMidY: -6 + tailWave2 * 70,
      tailTipY: -42 - tailWave1 * 62 + tailWave2 * 36,
      hindNear: Math.sin(a - 0.25) * 0.92 * intensity,
      hindFar: Math.sin(a - 0.55) * 0.85 * intensity,
      frontNear: Math.sin(a + 2.45) * 0.88 * intensity,
      frontFar: Math.sin(a + 2.15) * 0.80 * intensity,
      tuckFront: 0,
      sniffTwitch,
    };
  }

  const r = clamp(rearAmt, 0, 1);
  const dropPitch = mode === 'drop' ? 0.16 : 0;
  return {
    rearAmt: r,
    bodyLen: lerp(342, 336, r),
    bodyArch: lerp(82, 66, r),
    bellyDrop: lerp(62, 66, r),
    bodyPitch: lerp(0.03 + dropPitch, -0.96, r), // ~55° upright matching frame_0165.png!
    leapY: lerp(8, 0, r),
    headPitch: lerp(0.10 + sniffPitch, 0.34 + sniffPitch, r) + sniffTwitch * 0.04,
    earLag: lerp(-0.06, 0.12, r) + sniffTwitch * 0.03,
    whiskerSpread: lerp(0.1, 0.48, r) + sniffTwitch * 0.12,
    tailLift: lerp(34, 48, r),
    tailMidY: lerp(40, 52, r),
    tailTipY: lerp(26, 44, r) + sniffTwitch * 3,
    hindNear: lerp(-0.12, 0.0, r),
    hindFar: lerp(0.04, 0.1, r),
    frontNear: lerp(0.14, -0.55, r),
    frontFar: lerp(0.02, -0.45, r),
    tuckFront: r,
    sniffTwitch,
  };
}

/**
 * Draw delicate tapered rodent lower leg & clawed foot (merges seamlessly out of furry body!).
 * Strictly respects silhouetteOnly=true with ZERO ink strokes inside cast shadow!
 */
function drawRatLimb(ctx, rootX, rootY, angle, isHind, isFar, tuckAmt, scale, seed, furCol, pawCol, silhouetteOnly) {
  ctx.save();
  ctx.translate(rootX, rootY);

  const inkCol = isFar ? '#22281f' : PALETTE.ink;
  const fillFur = silhouetteOnly ? PALETTE.groundShadow : (isFar ? PALETTE.furShadow : furCol);
  const fillPaw = silhouetteOnly ? PALETTE.groundShadow : (isFar ? '#6b665d' : pawCol);
  const s = scale;

  let kneeX, kneeY, ankleX, ankleY, footX, footY;

  if (isHind) {
    // Grounded planted stance or dynamic gallop kick!
    const thighLen = 40 * s;
    const shinLen = 42 * s;
    const footLen = 42 * s;
    const a1 = 1.82 + angle * 0.78;
    kneeX = Math.cos(a1) * thighLen;
    kneeY = Math.sin(a1) * thighLen;
    const a2 = a1 + 0.72 - angle * 0.42;
    ankleX = kneeX + Math.cos(a2) * shinLen;
    ankleY = kneeY + Math.sin(a2) * shinLen;
    const a3 = 0.04 + angle * 0.25;
    footX = ankleX + Math.cos(a3) * footLen;
    footY = ankleY + Math.sin(a3) * footLen;

    // Lower furry haunch-to-ankle wedge (open upper join so NO ugly oval cuts across torso!)
    const legPts = [
      [-18 * s, -12 * s],
      [14 * s, -8 * s],
      [kneeX + 9 * s, kneeY - 2 * s],
      [ankleX + 4 * s, ankleY - 2 * s],
      [ankleX - 5 * s, ankleY + 4 * s],
      [kneeX - 11 * s, kneeY + 7 * s],
    ];
    ctx.beginPath();
    ctx.moveTo(legPts[0][0], legPts[0][1]);
    for (let i = 1; i < legPts.length; i++) ctx.lineTo(legPts[i][0], legPts[i][1]);
    ctx.closePath();
    ctx.fillStyle = fillFur;
    ctx.fill();

    if (!silhouetteOnly) {
      // Stroke ONLY outer silhouette edges (back & front of leg), leaving upper hip seamlessly blended!
      drawInkPolyline(ctx, [legPts[1], legPts[2], legPts[3]], { color: inkCol, width: 1.9 * s, wobble: 0.45 * s, seed });
      drawInkPolyline(ctx, [legPts[0], legPts[5], legPts[4]], { color: inkCol, width: 2.0 * s, wobble: 0.45 * s, seed: seed + 5 });
    }
  } else {
    // Delicate spindly rodent front leg & tiny curled forepaws!
    if (tuckAmt > 0.25) {
      const t = clamp((tuckAmt - 0.25) / 0.75, 0, 1);
      kneeX = lerp(4, 16, t) * s;
      kneeY = lerp(28, 12, t) * s;
      ankleX = lerp(24, 46, t) * s;
      ankleY = lerp(40, 10, t) * s;
      footX = ankleX + 18 * s;
      footY = ankleY + 7 * s;
    } else {
      const a1 = 1.48 - angle * 0.75;
      kneeX = Math.cos(a1) * 32 * s;
      kneeY = Math.sin(a1) * 32 * s;
      const a2 = a1 - 0.52 - angle * 0.32;
      ankleX = kneeX + Math.cos(a2) * 32 * s;
      ankleY = kneeY + Math.sin(a2) * 32 * s;
      const a3 = 0.18 - angle * 0.35;
      footX = ankleX + Math.cos(a3) * 20 * s;
      footY = ankleY + Math.sin(a3) * 20 * s;
    }

    const armPts = [
      [-10 * s, -6 * s],
      [10 * s, -4 * s],
      [kneeX + 6 * s, kneeY],
      [ankleX + 4 * s, ankleY - 2 * s],
      [ankleX - 3 * s, ankleY + 4 * s],
      [kneeX - 7 * s, kneeY + 5 * s],
    ];
    ctx.beginPath();
    ctx.moveTo(armPts[0][0], armPts[0][1]);
    for (let i = 1; i < armPts.length; i++) ctx.lineTo(armPts[i][0], armPts[i][1]);
    ctx.closePath();
    ctx.fillStyle = fillFur;
    ctx.fill();

    if (!silhouetteOnly) {
      drawInkPolyline(ctx, [armPts[1], armPts[2], armPts[3]], { color: inkCol, width: 1.75 * s, wobble: 0.35 * s, seed: seed + 13 });
      drawInkPolyline(ctx, [armPts[0], armPts[5], armPts[4]], { color: inkCol, width: 1.85 * s, wobble: 0.35 * s, seed: seed + 17 });
    }
  }

  // Slender paw & toes
  const pawPts = [
    [ankleX - 3 * s, ankleY - 2 * s],
    [lerp(ankleX, footX, 0.55), lerp(ankleY, footY, 0.55) - 3.5 * s],
    [footX, footY],
    [footX - 3 * s, footY + 4 * s],
    [ankleX - 4 * s, ankleY + 5 * s],
  ];
  ctx.beginPath();
  ctx.moveTo(pawPts[0][0], pawPts[0][1]);
  for (let i = 1; i < pawPts.length; i++) ctx.lineTo(pawPts[i][0], pawPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fillPaw;
  ctx.fill();

  if (!silhouetteOnly) {
    drawInkPolyline(ctx, pawPts, { color: inkCol, width: 1.5 * s, wobble: 0.3 * s, seed: seed + 29, closed: true });
    for (let t = 0; t < 3; t++) {
      const ty = (t - 1) * 2.8 * s;
      const tx = footX + (t === 1 ? 6.5 : 4.0) * s;
      drawInkPolyline(ctx, [[footX - 1 * s, footY + ty * 0.5], [tx, footY + ty + 2.5 * s]], {
        color: inkCol,
        width: 1.1 * s,
        wobble: 0.2 * s,
        seed: seed + 41 + t,
        taperEnd: true,
      });
    }
  }
  ctx.restore();
}

/**
 * Draw long segmented taupe rat tail with fine cross-ringed ink ticks.
 */
function drawRatTail(ctx, baseX, baseY, pose, scale, seed, silhouetteOnly = false) {
  const s = scale;
  const p0 = [baseX, baseY];
  const p1 = [baseX - 118 * s, baseY + pose.tailLift * s];
  const p2 = [baseX - 255 * s, baseY + pose.tailMidY * s];
  const p3 = [baseX - 385 * s, baseY + pose.tailTipY * s];

  const spine = sampleCubic(p0, p1, p2, p3, 28);
  const topPts = [];
  const botPts = [];
  const n = spine.length;

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = spine[i];
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(n - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const halfW = (11.5 * Math.pow(1 - t, 1.35) + 0.85) * s;
    topPts.push([p[0] + nx * halfW, p[1] + ny * halfW]);
    botPts.push([p[0] - nx * halfW, p[1] - ny * halfW]);
  }

  const outline = [...topPts, ...botPts.slice().reverse()];

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(outline[0][0], outline[0][1]);
  for (let i = 1; i < outline.length; i++) ctx.lineTo(outline[i][0], outline[i][1]);
  ctx.closePath();

  if (silhouetteOnly) {
    ctx.fillStyle = PALETTE.groundShadow;
    ctx.fill();
    ctx.restore();
    return;
  }

  const grad = ctx.createLinearGradient(p0[0], p0[1] - 18 * s, p0[0], p0[1] + 22 * s);
  grad.addColorStop(0, PALETTE.tailLight);
  grad.addColorStop(0.55, PALETTE.tailBase);
  grad.addColorStop(1, PALETTE.tailShadow);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = Math.max(0.7, 0.95 * s);
  const rings = 34;
  for (let r = 1; r < rings; r++) {
    const idx = Math.floor((r / rings) * (n - 1));
    ctx.globalAlpha = 0.36 + (1 - r / rings) * 0.25;
    ctx.beginPath();
    ctx.moveTo(topPts[idx][0], topPts[idx][1]);
    ctx.lineTo(botPts[idx][0], botPts[idx][1]);
    ctx.stroke();
  }
  ctx.restore();

  drawInkPolyline(ctx, topPts, { color: PALETTE.ink, width: 1.75 * s, wobble: 0.35 * s, seed: seed + 3, taperEnd: true });
  drawInkPolyline(ctx, botPts, { color: PALETTE.ink, width: 1.95 * s, wobble: 0.35 * s, seed: seed + 7, taperEnd: true });
  ctx.restore();
}

/**
 * School uniform + strapped heavy backpack overlay for quadrupedal running student-rats!
 */
function drawQuadUniform(ctx, bodyBox, uniform, scale, seed, phase) {
  const s = scale;
  const {
    shirtColor = PALETTE.shirtWhite,
    tieColor = PALETTE.tieCrimson,
    trouserColor = PALETTE.trouserDark,
    blazerColor = null,
    backpackColor = PALETTE.backpackOlive,
    hasGlasses = false,
    hasPencil = true,
    hasBooks = false,
  } = uniform;

  const { rumpX, chestX, topY, botY, headX, headY } = bodyBox;
  const midX = lerp(rumpX, chestX, 0.5);
  const torsoTop = topY + 2 * s;
  const torsoBot = botY + 2 * s;

  ctx.save();

  // 1. Dark school trousers hugging haunches
  const shortPts = sampleClosedSpline([
    [rumpX - 8 * s, lerp(torsoTop, torsoBot, 0.32)],
    [lerp(rumpX, midX, 0.72), torsoTop + 6 * s],
    [lerp(rumpX, midX, 0.8), torsoBot + 2 * s],
    [rumpX + 18 * s, torsoBot + 14 * s],
    [rumpX - 18 * s, torsoBot - 6 * s],
  ], 5);
  ctx.beginPath();
  ctx.moveTo(shortPts[0][0], shortPts[0][1]);
  for (let i = 1; i < shortPts.length; i++) ctx.lineTo(shortPts[i][0], shortPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = trouserColor;
  ctx.fill();
  drawInkPolyline(ctx, shortPts, { width: 2.1 * s, wobble: 0.55 * s, seed: seed + 201, closed: true });

  // 2. Crisp cel-shaded school shirt or blazer
  const mainTopCol = blazerColor || shirtColor;
  const shirtPts = sampleClosedSpline([
    [lerp(rumpX, midX, 0.65), torsoTop + 3 * s],
    [lerp(midX, chestX, 0.65), torsoTop + 5 * s],
    [chestX + 24 * s, lerp(torsoTop, torsoBot, 0.34)],
    [chestX + 10 * s, torsoBot - 2 * s],
    [lerp(rumpX, midX, 0.72), torsoBot + 2 * s],
  ], 6);

  ctx.beginPath();
  ctx.moveTo(shirtPts[0][0], shirtPts[0][1]);
  for (let i = 1; i < shirtPts.length; i++) ctx.lineTo(shirtPts[i][0], shirtPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = mainTopCol;
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(20, 26, 18, 0.20)';
  ctx.fillRect(rumpX - 40 * s, lerp(torsoTop, torsoBot, 0.68), 420 * s, 120 * s);

  // Diagonal school tie streaming backward along flank (signature F0355/F0450 look!)
  const tieFlap = Math.sin(phase * Math.PI * 2) * 7 * s;
  const tiePts = [
    [chestX + 14 * s, lerp(torsoTop, torsoBot, 0.56)],
    [midX + 28 * s, lerp(torsoTop, torsoBot, 0.62) + tieFlap],
    [midX - 30 * s, lerp(torsoTop, torsoBot, 0.48) + tieFlap * 1.2],
    [midX - 46 * s, lerp(torsoTop, torsoBot, 0.60) + tieFlap * 1.1],
    [midX - 24 * s, lerp(torsoTop, torsoBot, 0.72) + tieFlap],
    [chestX + 10 * s, lerp(torsoTop, torsoBot, 0.68)],
  ];
  ctx.beginPath();
  ctx.moveTo(tiePts[0][0], tiePts[0][1]);
  for (let i = 1; i < tiePts.length; i++) ctx.lineTo(tiePts[i][0], tiePts[i][1]);
  ctx.closePath();
  ctx.fillStyle = tieColor;
  ctx.fill();
  drawInkPolyline(ctx, tiePts, { width: 1.7 * s, wobble: 0.35 * s, seed: seed + 219, closed: true });
  ctx.restore();

  drawInkPolyline(ctx, shirtPts, { width: 2.3 * s, wobble: 0.6 * s, seed: seed + 207, closed: true });
  drawInkPolyline(
    ctx,
    [[lerp(rumpX, midX, 0.67), torsoTop + 5 * s], [lerp(rumpX, midX, 0.75), torsoBot + 2 * s]],
    { color: PALETTE.inkDark, width: 3.8 * s, wobble: 0.4 * s, seed: seed + 213 }
  );

  // 3. Heavy Oversized School Backpack strapped flush on dorsal back!
  const packBounce = Math.sin(phase * Math.PI * 2 - 0.8) * 4.5 * s;
  const px = midX - 24 * s;
  const py = torsoTop - 36 * s + packBounce;
  const pw = 104 * s;
  const ph = 58 * s;

  drawInkPolyline(ctx, [[px + pw * 0.75, py + ph * 0.75], [px + pw * 0.90, torsoBot - 4 * s]], { color: '#2b2821', width: 5.0 * s, seed: seed + 231 });
  drawInkPolyline(ctx, [[px + pw * 0.25, py + ph * 0.80], [px + pw * 0.14, torsoBot - 2 * s]], { color: '#2b2821', width: 4.5 * s, seed: seed + 233 });

  if (hasPencil) {
    ctx.save();
    ctx.translate(px + pw * 0.72, py + 4 * s);
    ctx.rotate(-0.46);
    ctx.fillStyle = '#d8b848';
    ctx.fillRect(0, -30 * s, 8 * s, 36 * s);
    ctx.fillStyle = '#c89e82';
    ctx.beginPath();
    ctx.moveTo(0, -30 * s);
    ctx.lineTo(4 * s, -40 * s);
    ctx.lineTo(8 * s, -30 * s);
    ctx.closePath();
    ctx.fill();
    drawInkPolyline(ctx, [[0, 6 * s], [0, -30 * s], [4 * s, -40 * s], [8 * s, -30 * s], [8 * s, 6 * s]], { width: 1.4 * s, seed: seed + 241 });
    ctx.restore();
  }
  if (hasBooks) {
    const bCols = ['#6c4740', '#485d50'];
    for (let b = 0; b < 2; b++) {
      const by = py - (b + 1) * 14 * s;
      const bPts = [[px + 10 * s, by], [px + pw - 8 * s, by - 2 * s], [px + pw - 8 * s, by + 12 * s], [px + 10 * s, by + 14 * s]];
      ctx.beginPath();
      ctx.moveTo(bPts[0][0], bPts[0][1]);
      for (let i = 1; i < 4; i++) ctx.lineTo(bPts[i][0], bPts[i][1]);
      ctx.closePath();
      ctx.fillStyle = bCols[b];
      ctx.fill();
      drawInkPolyline(ctx, bPts, { width: 1.5 * s, seed: seed + 250 + b, closed: true });
    }
  }

  const packPts = sampleClosedSpline([
    [px, py + ph * 0.78],
    [px + 6 * s, py + 8 * s],
    [px + pw * 0.45, py - 4 * s],
    [px + pw - 4 * s, py + 12 * s],
    [px + pw, py + ph * 0.78],
    [px + pw * 0.5, py + ph * 0.94],
  ], 5);
  ctx.beginPath();
  ctx.moveTo(packPts[0][0], packPts[0][1]);
  for (let i = 1; i < packPts.length; i++) ctx.lineTo(packPts[i][0], packPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = backpackColor;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(15, 20, 12, 0.22)';
  ctx.fillRect(px - 10 * s, py + ph * 0.55, pw + 20 * s, ph * 0.5);
  drawInkPolyline(ctx, [[px + 4 * s, py + ph * 0.42], [px + pw * 0.5, py + ph * 0.54], [px + pw - 4 * s, py + ph * 0.40]], { width: 1.9 * s, seed: seed + 261 });
  ctx.restore();
  drawInkPolyline(ctx, packPts, { width: 2.2 * s, wobble: 0.55 * s, seed: seed + 259, closed: true });

  if (hasGlasses) {
    const gx = headX + 44 * s;
    const gy = headY - 12 * s;
    ctx.save();
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2.0 * s;
    ctx.fillStyle = 'rgba(215, 228, 212, 0.26)';
    ctx.beginPath();
    ctx.arc(gx, gy, 14 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx - 14 * s, gy - 2 * s);
    ctx.lineTo(headX - 8 * s, headY - 26 * s);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Core procedural rat renderer with planted-foot rearing support & ultra-dense Steve Cutts fur hatching.
 */
export function drawRatQuad(ctx, x, y, opts = {}) {
  const {
    scale = 1.0,
    pose = computeQuadPose({ mode: 'run', phase: 0 }),
    boilSeed = 1,
    headBoilSeed = null,
    furTone = PALETTE.furMid,
    furHighlight = PALETTE.furHighlight,
    furShadow = PALETTE.furShadow,
    uniform = null,
    phase = 0,
    silhouetteOnly = false,
    detailLevel = 1.0,
  } = opts;

  const s = scale;
  const hSeed = headBoilSeed !== null ? headBoilSeed : boilSeed;
  const r = pose.rearAmt;

  ctx.save();
  ctx.translate(x, y + pose.leapY * s);

  const halfL = (pose.bodyLen * 0.5) * s;
  const rumpX = -halfL * 0.85;
  const chestX = halfL * 0.58;
  const pivotX = rumpX + 22 * s;
  const pivotY = 44 * s;

  // 1. Grounded Tail + Far Hind Leg (stay grounded on floor when rearing up, matching frame_0165.png!)
  ctx.save();
  if (r < 0.01) {
    ctx.translate(pivotX, pivotY);
    ctx.rotate(pose.bodyPitch);
    ctx.translate(-pivotX, -pivotY);
  }
  const tailBaseX = rumpX - 18 * s;
  const tailBaseY = lerp(22, 52, r) * s;
  drawRatTail(ctx, tailBaseX, tailBaseY, pose, s, boilSeed + 11, silhouetteOnly);
  drawRatLimb(ctx, pivotX + 12 * s, pivotY - 4 * s, pose.hindFar, true, true, 0, s * 0.94, boilSeed + 31, furTone, PALETTE.pawBase, silhouetteOnly);
  ctx.restore();

  // 2. Rotated Spine / Torso / Head / Front Legs group (pivots cleanly from hip!)
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(pose.bodyPitch);
  ctx.translate(-pivotX, -pivotY);

  const archY = -pose.bodyArch * s;
  const bellyY = pose.bellyDrop * s;

  // Far front leg
  drawRatLimb(ctx, chestX - 12 * s, 32 * s, pose.frontFar, false, true, pose.tuckFront, s * 0.92, boilSeed + 37, furTone, PALETTE.pawBase, silhouetteOnly);

  // Unified plump pear-shaped rat torso + neck + pointed wedge snout!
  const headX = chestX + 12 * s;
  const headY = -2 * s;
  const hp = pose.headPitch;
  const cosH = Math.cos(hp);
  const sinH = Math.sin(hp);
  const rotH = (lx, ly) => [headX + lx * cosH - ly * sinH, headY + lx * sinH + ly * cosH];

  const snoutTip = rotH(144 * s, 8 * s);
  const noseBridge = rotH(74 * s, -26 * s);
  const crown = rotH(16 * s, -44 * s);
  const chin = rotH(78 * s, 32 * s);
  const throat = rotH(12 * s, 44 * s);

  const bodyCtrl = [
    [rumpX - 24 * s, 26 * s],                       // lower rump / tail base
    [rumpX - 18 * s, archY + 34 * s],               // rounded rear haunch
    [lerp(rumpX, chestX, 0.28), archY - 8 * s],     // high plump dorsal peak!
    [lerp(rumpX, chestX, 0.70), archY + 8 * s],     // shoulder descent
    crown,
    noseBridge,
    snoutTip,
    chin,
    throat,
    [chestX - 6 * s, bellyY - 6 * s],               // chest underside
    [lerp(rumpX, chestX, 0.36), bellyY + 12 * s],   // full pear-shaped belly!
    [rumpX + 16 * s, bellyY + 14 * s],              // muscular rear haunch belly!
  ];

  const bodyPts = sampleClosedSpline(bodyCtrl, detailLevel > 0.7 ? 7 : 4);

  // Far ear
  const farEarCtr = rotH(26 * s, -48 * s);
  ctx.save();
  ctx.translate(farEarCtr[0], farEarCtr[1]);
  ctx.rotate(hp - 0.32 + pose.earLag);
  ctx.beginPath();
  ctx.ellipse(0, 0, 16 * s, 21 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = silhouetteOnly ? PALETTE.groundShadow : PALETTE.earOuter;
  ctx.fill();
  if (!silhouetteOnly) {
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8 * s;
    ctx.stroke();
  }
  ctx.restore();

  // Main body fill + ultra-dense Steve Cutts fur cross-hatching!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bodyPts[0][0], bodyPts[0][1]);
  for (let i = 1; i < bodyPts.length; i++) ctx.lineTo(bodyPts[i][0], bodyPts[i][1]);
  ctx.closePath();

  if (silhouetteOnly) {
    ctx.fillStyle = PALETTE.groundShadow;
    ctx.fill();
    ctx.restore();
  } else {
    const gBody = ctx.createLinearGradient(0, archY - 20 * s, 0, bellyY + 24 * s);
    gBody.addColorStop(0, furHighlight);
    gBody.addColorStop(0.24, furTone);
    gBody.addColorStop(0.72, furTone);
    gBody.addColorStop(1, furShadow);
    ctx.fillStyle = gBody;
    ctx.fill();

    ctx.save();
    ctx.clip();
    if (detailLevel > 0.38) {
      const hatchBounds = {
        x0: rumpX - 35 * s,
        y0: archY - 40 * s,
        x1: snoutTip[0] + 15 * s,
        y1: bellyY + 35 * s,
      };
      // Pass 1: Dense ultra-fine wispy contour-following fur strokes (~380 strokes on hero!)
      drawFurHatching(ctx, hatchBounds, {
        seed: boilSeed * 37 + 19,
        density: 2.35 * detailLevel,
        strokeLen: 9.2 * s,
        lineWidth: Math.max(0.65, 0.85 * s),
        bellyBias: 0.78,
        crossHatchBelly: detailLevel > 0.55,
        flowAngleFn: (fx, fy) => {
          const t = clamp((fx - rumpX) / Math.max(1, snoutTip[0] - rumpX), 0, 1);
          const dorsalSlope = lerp(0.58, -0.18, t);
          return Math.PI + dorsalSlope + ((fy - archY) / (135 * s)) * 0.22;
        },
      });
      // Pass 2: Deep dark belly/haunch rim shading wash
      const bShadow = ctx.createLinearGradient(0, bellyY - 28 * s, 0, bellyY + 22 * s);
      bShadow.addColorStop(0, 'rgba(30, 38, 26, 0)');
      bShadow.addColorStop(1, 'rgba(26, 33, 23, 0.48)');
      ctx.fillStyle = bShadow;
      ctx.fillRect(hatchBounds.x0, bellyY - 28 * s, hatchBounds.x1 - hatchBounds.x0, 65 * s);
    }
    ctx.restore();

    // Organic hand-inked outer body contour
    drawInkPolyline(ctx, bodyPts, {
      color: PALETTE.ink,
      width: 2.15 * s,
      wobble: 0.7 * s,
      seed: boilSeed + 5,
      closed: true,
    });

    // Ruffled outward dorsal & haunch fur tufts (gives authentic fuzzy Steve Cutts silhouette!)
    if (detailLevel > 0.45) {
      drawDorsalTufts(ctx, bodyPts, {
        seed: boilSeed * 17 + 3,
        count: Math.floor(46 * detailLevel),
        len: 6.8 * s,
        lineWidth: 1.0 * s,
      });
    }

    // Dusty-rose nose tip
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(snoutTip[0] - 4 * s, snoutTip[1], 6.5 * s, 4.2 * s, hp + 0.1, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.noseTip;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.3 * s;
    ctx.stroke();
    ctx.restore();

    // Mouth crease
    drawInkPolyline(ctx, [rotH(116 * s, 17 * s), rotH(86 * s, 24 * s)], { color: PALETTE.ink, width: 1.2 * s, seed: hSeed + 83 });

    // Solid black almond-bead eye + subtle lid crease
    const eyePos = rotH(64 * s, -8 * s);
    ctx.save();
    ctx.translate(eyePos[0], eyePos[1]);
    ctx.rotate(hp);
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.0 * s, 6.8 * s, -0.1, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.eyeBlack;
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.15 * s;
    ctx.beginPath();
    ctx.arc(0, 1 * s, 10.2 * s, -2.55, -0.55);
    ctx.stroke();
    ctx.restore();

    // Near Ear (dusty pink-beige inner ear + shadow bowl)
    const nearEarCtr = rotH(4 * s, -36 * s);
    ctx.save();
    ctx.translate(nearEarCtr[0], nearEarCtr[1]);
    ctx.rotate(hp - 0.42 + pose.earLag);
    ctx.beginPath();
    ctx.ellipse(0, 0, 21 * s, 26 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.earInner;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(3 * s, 4 * s, 12 * s, 16 * s, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.earCrease;
    ctx.fill();
    const earRing = [];
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * Math.PI * 2;
      earRing.push([Math.cos(ang) * 21 * s, Math.sin(ang) * 26 * s]);
    }
    drawInkPolyline(ctx, earRing, { color: PALETTE.ink, width: 1.9 * s, wobble: 0.45 * s, seed: hSeed + 61, closed: true });
    ctx.restore();

    // 4 ultra-fine tapered whiskers
    const wBase = rotH(136 * s, 9 * s);
    const wAngles = [-0.42, -0.12, 0.18, 0.44];
    for (let wi = 0; wi < 4; wi++) {
      const wa = hp + wAngles[wi] + pose.whiskerSpread * (wi - 1.5) * 0.18;
      const wLen = (36 + (wi % 2) * 14) * s;
      const midW = [wBase[0] + Math.cos(wa) * wLen * 0.55, wBase[1] + Math.sin(wa) * wLen * 0.55 - 3 * s];
      const endW = [wBase[0] + Math.cos(wa + 0.15) * wLen, wBase[1] + Math.sin(wa + 0.15) * wLen + 3 * s];
      drawInkPolyline(ctx, [wBase, midW, endW], { color: PALETTE.ink, width: 1.05 * s, wobble: 0.3 * s, seed: hSeed + 91 + wi, taperEnd: true, alpha: 0.85 });
    }
  }

  // Optional School Uniform + Backpack overlay
  if (uniform && !silhouetteOnly) {
    drawQuadUniform(ctx, { rumpX, chestX, topY: archY, botY: bellyY, headX, headY }, uniform, s, boilSeed, phase);
  }

  // Near front leg
  drawRatLimb(ctx, chestX - 2 * s, 32 * s, pose.frontNear, false, false, pose.tuckFront, s, boilSeed + 59, furTone, PALETTE.pawBase, silhouetteOnly);
  ctx.restore(); // end spine rotation

  // 3. Near Hind Leg (stays firmly planted on ground plane when rearing upright!)
  ctx.save();
  if (r < 0.01) {
    ctx.translate(pivotX, pivotY);
    ctx.rotate(pose.bodyPitch);
    ctx.translate(-pivotX, -pivotY);
  }
  drawRatLimb(ctx, pivotX - 2 * s, pivotY + 2 * s, pose.hindNear, true, false, 0, s, boilSeed + 51, furTone, PALETTE.pawBase, silhouetteOnly);
  ctx.restore();

  ctx.restore();
}

/**
 * Draw quadrupedal rat WITH clean pose-projected flattened olive cast shadow (multiply blend!).
 */
export function drawRatQuadWithShadow(ctx, x, y, opts = {}) {
  const {
    scale = 1.0,
    pose = computeQuadPose({ mode: 'run', phase: 0 }),
    shadowAlpha = 0.88,
    drawShadow = true,
  } = opts;

  if (drawShadow && shadowAlpha > 0.02) {
    const { cv, ctx: sctx } = getShadowScratch();
    sctx.clearRect(0, 0, cv.width, cv.height);

    const ox = 640;
    const oy = 380;
    drawRatQuad(sctx, ox, oy, {
      ...opts,
      pose: { ...pose, leapY: 0 },
      silhouetteOnly: true,
      detailLevel: 0.35,
    });

    // Horizontal feather fade toward tail on left
    sctx.save();
    sctx.globalCompositeOperation = 'destination-in';
    const fadeG = sctx.createLinearGradient(ox - 520 * scale, 0, ox - 80 * scale, 0);
    fadeG.addColorStop(0, 'rgba(0,0,0,0)');
    fadeG.addColorStop(0.55, 'rgba(0,0,0,0.65)');
    fadeG.addColorStop(1, 'rgba(0,0,0,1)');
    sctx.fillStyle = fadeG;
    sctx.fillRect(0, 0, cv.width, cv.height);
    sctx.restore();

    const floorY = y + 116 * scale;
    const airFactor = clamp(-pose.leapY / 64, 0, 1);

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha *= shadowAlpha * (1 - airFactor * 0.22);
    if (pose.rearAmt > 0.1) {
      // Plump down-right diagonal cast shadow anchored at planted hind feet (matches frame_0165.png!)
      const r = pose.rearAmt;
      const footLocalX = ox - 115 * scale;
      const footLocalY = oy + 115 * scale;
      ctx.translate(x - 105 * scale, floorY + 8 * scale);
      ctx.transform(lerp(1.0, 0.88, r), 0.04 * r, lerp(0.52, -0.65, r), lerp(0.25, -0.52, r), 0, 0);
      ctx.drawImage(cv, -footLocalX, -footLocalY);
    } else {
      ctx.translate(x + (10 + airFactor * 10) * scale, floorY + 8 * scale);
      ctx.transform(1, 0, 0.52, 0.25, 0, 0);
      ctx.drawImage(cv, -ox, -oy - 110 * scale);
    }
    ctx.restore();
  }

  drawRatQuad(ctx, x, y, opts);
}
