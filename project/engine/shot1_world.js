// Procedural Shot 1 World (F0001–F0780, 0.00s–32.46s)
// Single unbroken continuous 32.5-second Steve Cutts camera move:
//   White Void -> Lone Curious Rat -> Multiplying Stampede -> Stippled Concrete Grime Wipe (-52px/f)
//   -> Quadrupedal Uniformed Backpacked Student-Rats -> Upright Bipedal Student Sea
//   -> Foreground DoF Blur -> Murky Green Institutional Exam Station -> Oncoming Red EXAM HALL Train!

import { clamp, lerp, smoothstep, mulberry32, boilIndex6, boilIndexOn2s, fbm2D } from './prng.js';
import { PALETTE } from './palette.js';
import { createGrungeCanvas } from './ink.js';
import { computeQuadPose, drawRatQuadWithShadow } from './rat_quad.js';
import { drawBipedProfile, STUDENT_PRESETS } from './rat_biped.js';
import { getExamStationPanorama, drawOncomingExamTrain } from './bg_station.js';
import { drawHangingLedSign } from './led_signs.js';

let _concreteTile = null;
let _stippleMaskTile = null;
let _quadCrowdSpec = null;
let _bipedCrowdSpec = null;
let _fgPassBlurCache = null;

/**
 * Create a 100% seamlessly tileable concrete grime tile + organic noise-thresholded erosion mask!
 * Zero vertical seam between white void, stipple transition, and full scrolling concrete!
 */
function getConcreteGrimeTile() {
  if (_concreteTile) return { concrete: _concreteTile, stipple: _stippleMaskTile };

  const W = 1920;
  const H = 1080;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  const rng = mulberry32(2026);

  ctx.fillStyle = '#c8cabd';
  ctx.fillRect(0, 0, W, H);

  // Seamless horizontally-wrapped watercolor mottling (drawn at x and x±W so wrap seam = 0!)
  for (let i = 0; i < 160; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 65 + rng() * 145;
    const col = rng() < 0.55 ? '#8e9682' : rng() < 0.8 ? '#a8ae9c' : '#dedfd5';
    const alpha = 0.08 + rng() * 0.1;
    for (const dx of [-W, 0, W]) {
      const cx = x + dx;
      if (cx + r < 0 || cx - r > W) continue;
      const g = ctx.createRadialGradient(cx, y, 4, cx, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Dense fine concrete grit & stipple spatter (2-4px isotropic grain matching Analyst 2!)
  for (let i = 0; i < 42000; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const n = fbm2D((x / W) * 14, (y / H) * 8, 3, 444);
    if (rng() > n + 0.25) continue;
    const sz = 1.2 + Math.pow(rng(), 2.1) * 3.8;
    const pick = rng();
    ctx.fillStyle = pick < 0.32 ? '#343c2e' : pick < 0.72 ? '#78826b' : '#dfe0d4';
    ctx.globalAlpha = 0.25 + rng() * 0.52;
    ctx.fillRect(x, y, sz, sz * (0.75 + rng() * 0.5));
  }
  ctx.globalAlpha = 1;
  _concreteTile = cv;

  // Seamless 900x1080 leading erosion wipe mask (pure #FFFFFF on left -> organic stipple dissolve -> transparent on right!)
  // Drawn OVER the scrolling concrete so there is NEVER a seam between concrete & stipple!
  const sw = 900;
  const sc = document.createElement('canvas');
  sc.width = sw;
  sc.height = H;
  const sctx = sc.getContext('2d');
  const rng2 = mulberry32(8192);

  // Solid white left side smoothly feathering out to transparent right side
  const gMask = sctx.createLinearGradient(0, 0, sw, 0);
  gMask.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  gMask.addColorStop(0.32, 'rgba(255, 255, 255, 0.98)');
  gMask.addColorStop(0.62, 'rgba(255, 255, 255, 0.55)');
  gMask.addColorStop(0.86, 'rgba(255, 255, 255, 0.12)');
  gMask.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  sctx.fillStyle = gMask;
  sctx.fillRect(0, 0, sw, H);

  // Punch organic grit holes through the white cover & scatter leading dark specks onto the white void!
  for (let i = 0; i < 36000; i++) {
    const u = rng2();
    const x = u * sw;
    const y = rng2() * H;
    const n = fbm2D(x * 0.018, y * 0.018, 3, 717);
    const prob = smoothstep(0.10, 0.88, u) + (n - 0.5) * 0.48;
    if (rng2() > prob) continue;
    const sz = 1.2 + Math.pow(rng2(), 1.9) * (2.6 + u * 4.0);
    if (u < 0.72) {
      // Dark concrete speckles appearing inside the white void ahead of wipe
      sctx.fillStyle = rng2() < 0.45 ? '#3b4435' : '#858e7a';
      sctx.globalAlpha = clamp(0.25 + u * 0.55, 0.15, 0.82);
      sctx.fillRect(x, y, sz, sz);
    } else {
      // Punch tiny transparent holes near right tail so concrete blends seamlessly
      sctx.clearRect(x, y, sz * 1.4, sz * 1.4);
    }
  }
  sctx.globalAlpha = 1;
  _stippleMaskTile = sc;
  return { concrete: _concreteTile, stipple: _stippleMaskTile };
}

/**
 * Build deterministic cast of 44 quadrupedal rats (wild + uniformed/backpacked student-rats + dark under-pack)
 * following Analyst 2's exact escalation timeline (F0219, F0277, F0290, F0314, F0320 1st clothed, F0338, F0372, F0377+ mass surge!).
 */
function getQuadCrowdSpec() {
  if (_quadCrowdSpec) return _quadCrowdSpec;
  const rng = mulberry32(55123);

  const uniformCatalog = [
    { shirtColor: PALETTE.shirtWhite, tieColor: PALETTE.tieNavy, blazerColor: '#6c8375', trouserColor: '#444343', backpackColor: PALETTE.backpackOlive, hasPencil: true, hasBooks: false, hasGlasses: false },
    { shirtColor: PALETTE.shirtCream, tieColor: PALETTE.tieCrimson, blazerColor: null, trouserColor: '#444343', backpackColor: PALETTE.backpackBrown, hasPencil: false, hasBooks: true, hasGlasses: false },
    { shirtColor: PALETTE.shirtWhite, tieColor: PALETTE.tieNavy, blazerColor: '#56696e', trouserColor: '#3a3d3c', backpackColor: PALETTE.backpackSlate, hasPencil: true, hasBooks: false, hasGlasses: true },
    { shirtColor: PALETTE.shirtCream, tieColor: PALETTE.tieGreen, blazerColor: null, trouserColor: '#444343', backpackColor: PALETTE.backpackOlive, hasPencil: true, hasBooks: false, hasGlasses: false },
    { shirtColor: PALETTE.shirtWhite, tieColor: PALETTE.tieMustard, blazerColor: '#4b5548', trouserColor: '#363a35', backpackColor: PALETTE.backpackGrey, hasPencil: false, hasBooks: true, hasGlasses: true },
    { shirtColor: PALETTE.shirtCream, tieColor: PALETTE.tiePurple, blazerColor: null, trouserColor: '#444343', backpackColor: PALETTE.backpackBrown, hasPencil: true, hasBooks: false, hasGlasses: false },
  ];

  const rats = [];

  rats.push(
    { id: 2, enterF: 219, y: 188, scale: 0.88, drift: 12.5, phaseOff: 0.25, cycleF: 6.8, uniform: null, fur: PALETTE.furMid, detail: 0.92, layer: 1 },
    { id: 3, enterF: 277, y: 315, scale: 0.93, drift: 13.8, phaseOff: 0.62, cycleF: 6.5, uniform: null, fur: PALETTE.furMid, detail: 0.9, layer: 1 },
    { id: 4, enterF: 290, y: 885, scale: 1.09, drift: 15.0, phaseOff: 0.11, cycleF: 6.6, uniform: null, fur: PALETTE.furMid, detail: 0.95, layer: 1 },
    { id: 5, enterF: 314, y: 695, scale: 1.02, drift: 14.5, phaseOff: 0.48, cycleF: 6.4, uniform: null, fur: PALETTE.furMid, detail: 0.88, layer: 1 },
    { id: 6, enterF: 320, y: 155, scale: 0.88, drift: 18.0, phaseOff: 0.82, cycleF: 6.7, uniform: uniformCatalog[0], fur: '#7d8c7b', detail: 0.32, layer: 1 },
    { id: 7, enterF: 338, y: 635, scale: 1.00, drift: 19.5, phaseOff: 0.37, cycleF: 6.5, uniform: uniformCatalog[1], fur: '#a3a697', detail: 0.32, layer: 1 },
    { id: 8, enterF: 366, y: 395, scale: 0.96, drift: 18.0, phaseOff: 0.74, cycleF: 6.3, uniform: null, fur: PALETTE.furMid, detail: 0.85, layer: 1 },
    { id: 9, enterF: 372, y: 830, scale: 1.07, drift: 20.5, phaseOff: 0.19, cycleF: 6.6, uniform: uniformCatalog[2], fur: '#9ba192', detail: 0.32, layer: 1 }
  );

  for (let i = 0; i < 42; i++) {
    const frac = i / 41;
    const enterF = Math.round(lerp(377, 444, frac) + (rng() - 0.5) * 8);
    const y = lerp(55, 1030, ((i * 0.6180339887) % 1));
    const scale = lerp(0.84, 1.12, clamp(y / 1080, 0, 1)) * (0.94 + rng() * 0.12);
    const isDarkUnder = i % 3 === 0;
    const isUniformed = !isDarkUnder && i % 4 !== 1;
    rats.push({
      id: 10 + i,
      enterF,
      y,
      scale,
      drift: 18 + rng() * 9,
      phaseOff: rng(),
      cycleF: 6.1 + rng() * 1.1,
      uniform: isUniformed ? uniformCatalog[i % uniformCatalog.length] : null,
      fur: isDarkUnder ? '#343931' : isUniformed ? (i % 2 === 0 ? '#a1a496' : '#7b8a78') : PALETTE.furMid,
      furHighlight: isDarkUnder ? '#434a3e' : PALETTE.furHighlight,
      furShadow: isDarkUnder ? '#1f241d' : PALETTE.furShadow,
      detail: isDarkUnder ? 0.2 : isUniformed ? 0.3 : 0.82,
      layer: isDarkUnder ? 0 : isUniformed ? 1 : 2,
    });
  }

  _quadCrowdSpec = rats;
  return rats;
}

/**
 * Build ultra-dense shoulder-to-shoulder sea of 190 overlapping upright bipedal student-rats
 * so ZERO empty green gaps show between commuters (matching frame_0580.png)!
 */
function getBipedCrowdSpec() {
  if (_bipedCrowdSpec) return _bipedCrowdSpec;
  const rng = mulberry32(99104);
  const crowd = [];

  const rows = [
    { y: 55, scale: 0.78, count: 24 },
    { y: 165, scale: 0.82, count: 24 },
    { y: 280, scale: 0.88, count: 23 },
    { y: 405, scale: 0.94, count: 23 },
    { y: 535, scale: 1.00, count: 22 },
    { y: 670, scale: 1.08, count: 21 },
    { y: 810, scale: 1.15, count: 20 },
    { y: 965, scale: 1.24, count: 19 },
  ];

  let idx = 0;
  for (let ri = 0; ri < rows.length; ri++) {
    const row = rows[ri];
    for (let c = 0; c < row.count; c++) {
      const worldX = -120 + (c / row.count) * 4300 + (ri % 2) * 85 + (rng() - 0.5) * 95;
      const preset = STUDENT_PRESETS[(idx + Math.floor(rng() * 5)) % STUDENT_PRESETS.length];
      crowd.push({
        id: idx++,
        worldX,
        y: row.y + (rng() - 0.5) * 48,
        scale: row.scale * (0.93 + rng() * 0.16),
        preset,
        phaseOff: rng(),
        walkSpeed: 0.085 + rng() * 0.03,
        headTilt: (rng() - 0.5) * 0.16,
      });
    }
  }
  crowd.sort((a, b) => a.y - b.y);
  _bipedCrowdSpec = crowd;
  return crowd;
}

/**
 * Pre-render oversized Gaussian-blurred foreground passing student-rats (F0649–F0715)!
 */
function getForegroundPassingBlurCanvas() {
  if (_fgPassBlurCache) return _fgPassBlurCache;
  const cv = document.createElement('canvas');
  cv.width = 2400;
  cv.height = 540;
  const ctx = cv.getContext('2d');
  ctx.filter = 'blur(9px)';

  const figs = [
    { x: 350, y: 260, p: STUDENT_PRESETS[1], s: 1.75 },
    { x: 980, y: 235, p: STUDENT_PRESETS[3], s: 1.85 },
    { x: 1620, y: 255, p: STUDENT_PRESETS[4], s: 1.80 },
    { x: 2150, y: 270, p: STUDENT_PRESETS[2], s: 1.72 },
  ];
  for (const f of figs) {
    drawBipedProfile(ctx, f.x, f.y, {
      scale: f.s,
      preset: f.p,
      walkPhase: 0.2,
      boilSeed: 700,
      detail: 0.4,
    });
  }
  _fgPassBlurCache = cv;
  return cv;
}

function heroRunPhase(frameNum) {
  if (frameNum < 196) {
    const t = clamp((frameNum - 108) / 24, 0, 1);
    return t * 2.15;
  }
  let ph = 0;
  for (let f = 196; f <= frameNum; f++) {
    const rate = lerp(1 / 12.0, 1 / 6.5, smoothstep(196, 236, f));
    ph += rate;
  }
  return ph;
}

function computeQuadScreenX(rat, frameNum) {
  let x = 2240;
  for (let f = rat.enterF; f <= frameNum; f++) {
    const brake = 1 - smoothstep(470, 486, f);
    x -= rat.drift * brake;
  }
  if (frameNum > 522) {
    const sweepT = frameNum - 522;
    x -= sweepT * 31.5;
  }
  return x;
}

/**
 * Dense shoulder-to-shoulder Exam Station waiting platform crowd (exact surging wedge matching frame_0730.png!).
 */
function drawExamStationPlatformCrowd(ctx, panShiftX, frameNum) {
  const boil = boilIndexOn2s(frameNum);
  const creepX = smoothstep(733, 780, frameNum) * 18;

  ctx.save();
  ctx.translate(panShiftX + creepX, 0);

  // Far recessed platform ranks packed tightly along edge (receding toward tunnel vanishing point!)
  const farRanks = [
    { x: 40, y: 465, s: 0.64, p: 6 }, { x: 145, y: 472, s: 0.65, p: 4 }, { x: 255, y: 468, s: 0.66, p: 5 },
    { x: 360, y: 478, s: 0.68, p: 2 }, { x: 470, y: 470, s: 0.68, p: 3 }, { x: 575, y: 482, s: 0.68, p: 7 },
    { x: 685, y: 474, s: 0.66, p: 1 }, { x: 790, y: 484, s: 0.64, p: 6 }, { x: 895, y: 478, s: 0.60, p: 4 },
    { x: 990, y: 482, s: 0.56, p: 5 }, { x: 1080, y: 476, s: 0.50, p: 2 }, { x: 1165, y: 468, s: 0.44, p: 7 },
    { x: 1228, y: 458, s: 0.38, p: 3 },
  ];
  for (let i = 0; i < farRanks.length; i++) {
    const w = farRanks[i];
    drawBipedProfile(ctx, w.x, w.y, {
      scale: w.s,
      preset: STUDENT_PRESETS[w.p],
      walkPhase: frameNum * 0.04 + i * 0.6,
      boilSeed: 810 + i * 11 + boil,
      detail: 0.5,
      headTilt: -0.06,
      isHero: true,
    });
  }

  // Dense mid-back rank
  const midBack = [
    { x: 75, y: 565, s: 0.86, p: 3 }, { x: 225, y: 558, s: 0.88, p: 6 }, { x: 380, y: 568, s: 0.90, p: 5 },
    { x: 530, y: 560, s: 0.90, p: 2 }, { x: 685, y: 572, s: 0.88, p: 4 }, { x: 840, y: 565, s: 0.84, p: 7 },
    { x: 985, y: 572, s: 0.78, p: 1 }, { x: 1110, y: 565, s: 0.70, p: 3 },
  ];
  for (let i = 0; i < midBack.length; i++) {
    const w = midBack[i];
    drawBipedProfile(ctx, w.x, w.y, {
      scale: w.s,
      preset: STUDENT_PRESETS[w.p],
      walkPhase: frameNum * 0.036 + i * 0.5,
      boilSeed: 850 + i * 13 + boil,
      detail: 0.72,
      headTilt: -0.08,
      isHero: true,
    });
  }

  // Dense mid-front rank leaning right toward the tracks!
  const midFront = [
    { x: 85, y: 695, s: 1.18, p: 7 }, { x: 295, y: 680, s: 1.22, p: 5 },
    { x: 520, y: 690, s: 1.18, p: 2 }, { x: 765, y: 685, s: 1.10, p: 4 },
    { x: 970, y: 680, s: 0.98, p: 6 },
  ];
  for (let i = 0; i < midFront.length; i++) {
    const w = midFront[i];
    drawBipedProfile(ctx, w.x, w.y, {
      scale: w.s,
      preset: STUDENT_PRESETS[w.p],
      walkPhase: frameNum * 0.034 + i * 0.8,
      boilSeed: 880 + i * 17 + boil,
      detail: 0.86,
      headTilt: -0.10,
      isHero: true,
    });
  }

  // Foreground HERO Waiting Student-Rats (direct homage to F0730's iconic foreground duo!)
  drawBipedProfile(ctx, 255, 855, {
    scale: 1.62,
    preset: STUDENT_PRESETS[1],
    walkPhase: frameNum * 0.03,
    boilSeed: 910 + boil,
    detail: 1.0,
    headTilt: -0.14,
    isHero: true,
  });

  drawBipedProfile(ctx, 685, 825, {
    scale: 1.66,
    preset: STUDENT_PRESETS[0],
    walkPhase: frameNum * 0.03 + 0.4,
    boilSeed: 940 + boil,
    detail: 1.0,
    headTilt: -0.12,
    isHero: true,
  });

  ctx.restore();
}

/**
 * Master Shot 1 Frame Renderer (F0001–F0780, 0.00s–32.46s).
 */
export function renderShot1(ctx, frameNum) {
  // =========================================================================
  // PHASE 1: PURE #FFFFFF VOID (F0001–F0107)
  // =========================================================================
  ctx.fillStyle = PALETTE.white;
  ctx.fillRect(0, 0, 1920, 1080);

  if (frameNum <= 107) return;

  // =========================================================================
  // PHASE 2: SEAMLESS CONCRETE GRIME SCROLLING EROSION WIPE (F0314–F0660)
  // =========================================================================
  if (frameNum >= 314 && frameNum < 660) {
    const { concrete, stipple } = getConcreteGrimeTile();
    // Rigid leftward ground scroll dx = -52 px/frame (exact Analyst 2 measurement!)
    const scrollX = -((frameNum - 314) * 52) % 1920;
    // Draw full seamless scrolling concrete underneath first!
    ctx.drawImage(concrete, scrollX, 0);
    ctx.drawImage(concrete, scrollX + 1920, 0);

    // Overlay seamless white-void cover + organic stipple dissolve edge sliding left!
    // Leading specks enter x=1920 at F0314, white clears x=0 by F0388!
    const maskLeftX = 1850 - (frameNum - 314) * 44;
    if (maskLeftX + 900 > 0) {
      if (maskLeftX > 0) {
        ctx.fillStyle = PALETTE.white;
        ctx.fillRect(0, 0, Math.min(1920, maskLeftX + 4), 1080);
      }
      ctx.drawImage(stipple, maskLeftX, 0);
    }

    // Progressive olive-charcoal gloom curve (F0375 -> F0465 matching Analyst 2 exact RGB progression!)
    if (frameNum >= 365) {
      const gloom = smoothstep(365, 465, frameNum);
      ctx.fillStyle = `rgba(38, 46, 32, ${gloom * 0.72})`;
      ctx.fillRect(0, 0, 1920, 1080);
    }
  }

  // =========================================================================
  // PHASE 3: EXAM STATION PANORAMA BACKGROUND (pans in smoothly F0650–F0733, locks F0733–F0780!)
  // =========================================================================
  let stationPanX = 1920; // screen X of right-half 1920x1080 locked station origin (0 when locked!)
  if (frameNum >= 648) {
    // Smooth rightward pan across 3840px panorama, decelerating cleanly to hard lock on F0733 (Analyst 3!)
    const pt = clamp((frameNum - 648) / (733 - 648), 0, 1);
    const eased = 1 - Math.pow(1 - pt, 1.55); // smooth deceleration lock-in F0729-F0733!
    stationPanX = lerp(3840, 0, eased);

    const pano = getExamStationPanorama();
    ctx.drawImage(pano, stationPanX - 1920, 0);
  }

  // =========================================================================
  // PHASE 4: QUADRUPEDAL RATS (Hero Rat 1 + Pack + Uniformed Student-Rats, F0108–F0588!)
  // =========================================================================
  if (frameNum <= 590) {
    // Compute Hero Rat 1 state & pose (exact Analyst 1 frame timeline!)
    let heroX = 1025;
    let heroY = 568;
    let heroPose;
    let heroBoil = frameNum;
    let heroHeadBoil = frameNum;
    let heroPhase = 0;

    if (frameNum <= 134) {
      // Entry run from far-left (F0108 whiskers enter x=0 -> stops smoothly at x=1025 on F0133-134!)
      const t = clamp((frameNum - 108) / 26, 0, 1);
      const easeStop = 1 - Math.pow(1 - t, 1.85);
      heroX = lerp(-245, 1025, easeStop);
      heroPhase = heroRunPhase(frameNum);
      const vig = clamp(1.0 - smoothstep(126, 134, frameNum) * 0.92, 0.08, 1);
      heroPose = computeQuadPose({ mode: 'run', phase: heroPhase, intensity: vig });
    } else if (frameNum <= 152) {
      // Stopped crouched ground-sniff (6-frame ping-pong torso boil A,A,B,C,C,B + 1s head/whisker!)
      heroBoil = 200 + boilIndex6(frameNum);
      heroHeadBoil = frameNum;
      const dip = Math.sin(((frameNum - 135) / 18) * Math.PI) * 0.08;
      heroPose = computeQuadPose({
        mode: 'idle',
        rearAmt: 0,
        sniffPitch: 0.1 + dip,
        sniffTwitch: Math.sin(frameNum * 1.4),
      });
    } else if (frameNum <= 166) {
      // Smooth continuous rearing up onto hind legs (~60° upright!)
      const r = smoothstep(153, 166, frameNum);
      heroPose = computeQuadPose({ mode: 'rear', rearAmt: r, sniffPitch: lerp(0.05, -0.22, r) });
    } else if (frameNum <= 185) {
      // Upright sniffing: 3 subtle downward-stepped sniff beats (F0167-0173 high, F0174-0179 mid, F0180-0185 alert!)
      heroBoil = 300 + boilIndex6(frameNum);
      heroHeadBoil = frameNum;
      let stepPitch = -0.24;
      if (frameNum >= 174 && frameNum <= 179) stepPitch = -0.06;
      else if (frameNum >= 180) stepPitch = 0.12;
      heroPose = computeQuadPose({
        mode: 'rear',
        rearAmt: frameNum >= 180 ? 0.86 : 0.96,
        sniffPitch: stepPitch,
        sniffTwitch: Math.sin(frameNum * 1.9),
      });
    } else if (frameNum <= 191) {
      // Abrupt 6-frame forward drop onto all fours!
      const dropT = smoothstep(186, 191, frameNum);
      heroPose = computeQuadPose({ mode: 'drop', rearAmt: lerp(0.86, 0, dropT), sniffPitch: 0.18 });
    } else if (frameNum <= 195) {
      // 4-frame coiled takeoff anticipation
      const coilT = (frameNum - 192) / 3;
      heroPose = computeQuadPose({ mode: 'idle', rearAmt: 0, sniffPitch: lerp(0.14, -0.05, coilT) });
      heroY = 568 + 8 * (1 - coilT);
    } else {
      // Camera-tracked accelerating gallop!
      heroPhase = heroRunPhase(frameNum);
      heroX = 1025 + Math.sin(heroPhase * Math.PI * 2) * 20;
      if (frameNum > 522) heroX -= (frameNum - 522) * 31.5; // swept off-left by bipedal wave!
      heroPose = computeQuadPose({ mode: 'run', phase: heroPhase, intensity: 1.0 });
    }

    // Build sorted draw list (Hero Rat 1 + active crowd rats) painter's-algorithm sorted by Y!
    const drawList = [];
    if (heroX > -520) {
      drawList.push({
        isHero: true,
        x: heroX,
        y: heroY,
        scale: 1.0,
        pose: heroPose,
        phase: heroPhase,
        boilSeed: heroBoil,
        headBoilSeed: heroHeadBoil,
        fur: PALETTE.furMid,
        furHighlight: PALETTE.furHighlight,
        furShadow: PALETTE.furShadow,
        uniform: null,
        detail: 1.0,
        layer: 2,
      });
    }

    if (frameNum >= 219) {
      const crowd = getQuadCrowdSpec();
      for (const r of crowd) {
        if (frameNum < r.enterF) continue;
        const rx = computeQuadScreenX(r, frameNum);
        if (rx < -580 || rx > 2400) continue;
        const ph = (r.phaseOff + (frameNum - r.enterF) / r.cycleF) % 1;
        drawList.push({
          isHero: false,
          x: rx,
          y: r.y,
          scale: r.scale,
          pose: computeQuadPose({ mode: 'run', phase: ph, intensity: 0.96 }),
          phase: ph,
          boilSeed: r.id * 17 + boilIndexOn2s(frameNum),
          headBoilSeed: r.id * 17 + frameNum,
          fur: r.fur,
          furHighlight: r.furHighlight || PALETTE.furHighlight,
          furShadow: r.furShadow || PALETTE.furShadow,
          uniform: r.uniform,
          detail: r.detail,
          layer: r.layer,
        });
      }
    }

    // Sort back-to-front: dark under-pack layer first, then by Y baseline (top=far -> bottom=near)
    drawList.sort((a, b) => (a.layer - b.layer) * 100 + (a.y - b.y));

    // Shadow fades smoothly once dense crowd covers ground (~F0415-F0445, Analyst 2!)
    const shadowAlpha = frameNum < 405 ? 0.88 : (1 - smoothstep(405, 445, frameNum)) * 0.88;

    for (const item of drawList) {
      // Use multiply blend mode for ground shadows when over concrete grime!
      ctx.save();
      drawRatQuadWithShadow(ctx, item.x, item.y, {
        scale: item.scale,
        pose: item.pose,
        phase: item.phase,
        boilSeed: item.boilSeed,
        headBoilSeed: item.headBoilSeed,
        furTone: item.fur,
        furHighlight: item.furHighlight,
        furShadow: item.furShadow,
        uniform: item.uniform,
        detailLevel: item.detail,
        drawShadow: shadowAlpha > 0.05 && item.layer >= 1,
        shadowAlpha,
      });
      ctx.restore();
    }
  }

  // =========================================================================
  // PHASE 5: ENDLESS BIPEDAL STUDENT-RAT SEA SWEEPING IN (F0533–F0712)
  // =========================================================================
  if (frameNum >= 532 && frameNum <= 718) {
    const crowd = getBipedCrowdSpec();
    const boil = boilIndexOn2s(frameNum);
    // Wave front enters right edge x=1920 at F0533, sweeps briskly leftward across screen (~34 px/f)
    // and exits left cleanly as the station platform hero crowd takes over around F0705!
    const waveFrontX = 1920 - (frameNum - 532) * 34.5;
    // Gradual camera pull-back zoom-out across F0540-F0645 (exact Analyst 3 observation!)
    const zoomScale = lerp(1.18, 0.88, smoothstep(540, 645, frameNum));

    // Smooth feathered olive crowd backing (no hard left seam!)
    if (frameNum >= 555 && frameNum < 670) {
      const a = smoothstep(555, 580, frameNum) * (1 - smoothstep(648, 668, frameNum));
      const gEdge = ctx.createLinearGradient(waveFrontX - 60, 0, waveFrontX + 260, 0);
      gEdge.addColorStop(0, 'rgba(38, 48, 32, 0)');
      gEdge.addColorStop(1, `rgba(38, 48, 32, ${a * 0.85})`);
      ctx.fillStyle = gEdge;
      ctx.fillRect(0, 0, 1920, 1080);
    }

    ctx.save();
    for (const r of crowd) {
      const sx = waveFrontX + r.worldX * zoomScale;
      if (sx < -260 || sx > 2180) continue;
      // Clip crowd wave cleanly before the station tracks once station enters!
      if (frameNum >= 695 && sx > stationPanX + 1060) continue;
      drawBipedProfile(ctx, sx, r.y, {
        scale: r.scale * zoomScale,
        preset: r.preset,
        walkPhase: (r.phaseOff + frameNum * r.walkSpeed) % 1,
        boilSeed: 2000 + r.id * 7 + boil,
        detail: 0.62,
        headTilt: r.headTilt,
      });
    }
    ctx.restore();
  }

  // =========================================================================
  // PHASE 6: LOCKED EXAM STATION HERO CROWD + 3 HANGING LED SIGNS + ONCOMING RED TRAIN (F0695–F0780)
  // =========================================================================
  if (frameNum >= 692) {
    // 1. Oncoming weathered red "EXAM HALL" train rushing down the twin steel rails (F0711–F0780)!
    // Scales smoothly in 1-point perspective: w=180px (F0715) -> 376px (F0756) -> 608px (F0780) (Analysts 3 & 4!)
    if (frameNum >= 711) {
      const tApproach = clamp((frameNum - 711) / (780 - 711), 0, 1);
      // True 1/(z0 - v*t) perspective acceleration!
      const z = lerp(3.4, 0.98, tApproach);
      const trainW = 595 / z;
      // Tracks along 1-point perspective tunnel axis toward right-center camera
      const trainCx = stationPanX + lerp(1378, 1502, Math.pow(tApproach, 1.35));
      const trainCy = lerp(488, 435, Math.pow(tApproach, 1.25));
      drawOncomingExamTrain(ctx, trainCx, trainCy, trainW, boilIndexOn2s(frameNum));
    }

    // 2. Waiting Exam Station Platform Student-Rat Crowd (left platform wedge!)
    drawExamStationPlatformCrowd(ctx, stationPanX, frameNum);

    // 3. Three perspective-receding Hanging Ceiling LED Displays (enter F0696, F0702, F0706!)
    // Slight foreground parallax against arched ceiling during pan (Analyst 3!)
    const scrollPx = (frameNum - 690) * 14.5;
    const ledSigns = [
      // Farthest / smallest (enters F0706)
      { x: 1030, y: 245, w: 235, h: 66, par: 1.04 },
      // Middle (enters F0702)
      { x: 820, y: 175, w: 345, h: 98, par: 1.12 },
      // Nearest / largest (enters F0696)
      { x: 505, y: 42, w: 545, h: 152, par: 1.24 },
    ];
    for (const ls of ledSigns) {
      const lx = ls.x + stationPanX * ls.par;
      if (lx > 1980 || lx + ls.w < -80) continue;
      drawHangingLedSign(ctx, lx, ls.y, {
        w: ls.w,
        h: ls.h,
        topText: 'EXAM IN  3 MIN:',
        scrollText: 'memorizing, memorizing, memorizing, memorizing, ',
        scrollOffsetPx: scrollPx * (ls.w / 545),
        hangHeight: 90,
      });
    }
  }

  // =========================================================================
  // PHASE 7: EXTREME FOREGROUND GAUSSIAN-BLURRED PASSING RATS (F0649–F0715, Analyst 3!)
  // =========================================================================
  if (frameNum >= 649 && frameNum <= 716) {
    const fgBlur = getForegroundPassingBlurCanvas();
    const ft = (frameNum - 649) / (716 - 649);
    const fx = lerp(1940, -2420, ft);
    ctx.drawImage(fgBlur, fx, 595);
  }
}
