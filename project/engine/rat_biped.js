// Procedural Steve Cutts Upright Bipedal Student-Rat Renderer
// Supports:
//  1. Profile-right / 3/4-right trudging & platform-waiting student-rats (Shot 1)
//  2. Back-view & 3/4-back waiting platform crowd + dragged victim rat (Shot 2)
//  3. Warm-yellow-lit jammed interior rats + cork-popping escaping student-rat (Shot 2)

import { clamp, lerp, mulberry32 } from './prng.js';
import { PALETTE } from './palette.js';
import {
  drawInkPolyline,
  sampleClosedSpline,
  drawFurHatching,
  drawInkSplatter,
  drawPosterText,
} from './ink.js';

// Pre-defined authentic Steve Cutts student-rat wardrobe presets
export const STUDENT_PRESETS = [
  {
    name: 'heroPinkShirt',
    coat: PALETTE.shirtPink,
    shirt: PALETTE.shirtPink,
    tie: PALETTE.tieCrimson,
    pack: null,
    prop: 'satchel',
    glasses: false,
    scarf: null,
    fur: PALETTE.furMid,
    stained: true,
    panting: false,
  },
  {
    name: 'heroPhoneOlive',
    coat: PALETTE.blazerOlive,
    shirt: PALETTE.shirtCream,
    tie: PALETTE.tieGreen,
    pack: PALETTE.backpackOlive,
    prop: 'phone',
    glasses: false,
    scarf: null,
    fur: PALETTE.furPale,
    stained: true,
    panting: false,
  },
  {
    name: 'booksCharcoal',
    coat: PALETTE.blazerCharcoal,
    shirt: PALETTE.shirtWhite,
    tie: PALETTE.tieNavy,
    pack: PALETTE.backpackGrey,
    prop: 'books',
    glasses: true,
    scarf: null,
    fur: PALETTE.furMid,
    stained: true,
    panting: true,
  },
  {
    name: 'burgundyScarf',
    coat: PALETTE.cardiganBurgundy,
    shirt: PALETTE.shirtCream,
    tie: null,
    pack: PALETTE.backpackBrown,
    prop: 'messenger',
    glasses: false,
    scarf: PALETTE.scarfOchre,
    fur: PALETTE.furPale,
    stained: false,
    panting: false,
  },
  {
    name: 'rulerTrench',
    coat: PALETTE.sweaterMoss,
    shirt: PALETTE.shirtWhite,
    tie: PALETTE.tieCrimson,
    pack: PALETTE.backpackOlive,
    prop: 'rulerPack',
    glasses: false,
    scarf: null,
    fur: PALETTE.furMid,
    stained: true,
    panting: true,
  },
  {
    name: 'examPaperWhite',
    coat: PALETTE.shirtWhite,
    shirt: PALETTE.shirtWhite,
    tie: PALETTE.tieGreen,
    pack: PALETTE.backpackSlate,
    prop: 'examPaper',
    glasses: false,
    scarf: null,
    fur: PALETTE.furMid,
    stained: true,
    panting: true,
  },
  {
    name: 'slateVestExhausted',
    coat: PALETTE.vestTeal,
    shirt: PALETTE.shirtCream,
    tie: PALETTE.tieNavy,
    pack: PALETTE.backpackGrey,
    prop: 'none',
    glasses: true,
    scarf: null,
    fur: PALETTE.furDark,
    stained: false,
    panting: false,
  },
  {
    name: 'tweedClipboard',
    coat: PALETTE.blazerBrown,
    shirt: PALETTE.shirtCream,
    tie: PALETTE.tieMustard,
    pack: PALETTE.backpackBrown,
    prop: 'clipboard',
    glasses: false,
    scarf: null,
    fur: PALETTE.furMid,
    stained: false,
    panting: true,
  },
];

/**
 * Draw a weathered Steve Cutts profile-right upright student-rat (Shot 1 crowd & platform heroes).
 * Origin (x, y) is near upper chest / shoulder center. Scale 1.0 ≈ ~320px tall upper body.
 */
export function drawBipedProfile(ctx, x, y, opts = {}) {
  const {
    scale = 1.0,
    preset = STUDENT_PRESETS[0],
    walkPhase = 0,
    boilSeed = 1,
    detail = 0.8,
    headTilt = 0,
    dimTint = null,
    isHero = false,
  } = opts;

  const s = scale;
  const bob = Math.sin(walkPhase * Math.PI * 2) * (isHero ? 3.5 : 8.5) * s;
  const sway = Math.cos(walkPhase * Math.PI * 2) * 0.032;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(sway);

  // 1. Heavy Backpack behind torso
  if (preset.pack) {
    const px = -104 * s;
    const py = -22 * s;
    const pw = 66 * s;
    const ph = 115 * s;

    // Wooden ruler & pencil poking out of backpack!
    if (preset.prop === 'rulerPack' || preset.prop === 'examPaper') {
      ctx.save();
      ctx.translate(px + 28 * s, py + 8 * s);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#c8b45a';
      ctx.fillRect(0, -52 * s, 14 * s, 60 * s);
      drawInkPolyline(ctx, [[0, 8 * s], [0, -52 * s], [14 * s, -52 * s], [14 * s, 8 * s]], { width: 1.7 * s, seed: boilSeed + 7 });
      // Ruler ticks
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.1 * s;
      for (let tk = 0; tk < 6; tk++) {
        ctx.beginPath();
        ctx.moveTo(0, (-44 + tk * 8) * s);
        ctx.lineTo(6 * s, (-44 + tk * 8) * s);
        ctx.stroke();
      }
      ctx.restore();
    }

    const packPts = sampleClosedSpline([
      [px + 8 * s, py],
      [px + pw, py + 12 * s],
      [px + pw - 2 * s, py + ph - 8 * s],
      [px + 12 * s, py + ph + 4 * s],
      [px - 8 * s, py + ph * 0.65],
      [px - 4 * s, py + 18 * s],
    ], 4);
    ctx.beginPath();
    ctx.moveTo(packPts[0][0], packPts[0][1]);
    for (let i = 1; i < packPts.length; i++) ctx.lineTo(packPts[i][0], packPts[i][1]);
    ctx.closePath();
    ctx.fillStyle = preset.pack;
    ctx.fill();
    // Pocket fold
    drawInkPolyline(ctx, [[px - 2 * s, py + ph * 0.48], [px + pw * 0.72, py + ph * 0.56]], { width: 2.0 * s, seed: boilSeed + 13 });
    drawInkPolyline(ctx, packPts, { width: 2.5 * s, wobble: 0.7 * s, seed: boilSeed + 11, closed: true });
  }

  // 2. Curved segmented tail curling out behind legs
  if (detail > 0.45) {
    const tPts = [
      [-65 * s, 128 * s],
      [-105 * s, 145 * s],
      [-132 * s, 175 * s],
      [-148 * s, 210 * s],
    ];
    drawInkPolyline(ctx, tPts, { color: PALETTE.tailBase, width: 11 * s, wobble: 0.4 * s, seed: boilSeed + 17, taperEnd: true });
    drawInkPolyline(ctx, tPts, { color: PALETTE.ink, width: 2.2 * s, wobble: 0.5 * s, seed: boilSeed + 19, taperEnd: true });
  }

  // 3. Hunched Torso / Uniform Jacket / Shirt
  const torsoPts = sampleClosedSpline([
    [-58 * s, -22 * s],   // hunched upper back
    [10 * s, -36 * s],    // neck/collar front
    [54 * s, 16 * s],     // protruding chest/belly
    [50 * s, 134 * s],    // lower front hem
    [-68 * s, 142 * s],   // lower back hem
    [-76 * s, 48 * s],    // mid-back curve
  ], 5);

  ctx.beginPath();
  ctx.moveTo(torsoPts[0][0], torsoPts[0][1]);
  for (let i = 1; i < torsoPts.length; i++) ctx.lineTo(torsoPts[i][0], torsoPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = preset.coat;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Hard-edged cel shadow down back of coat
  ctx.fillStyle = 'rgba(18, 24, 16, 0.24)';
  ctx.fillRect(-90 * s, -40 * s, 58 * s, 200 * s);
  ctx.fillRect(-90 * s, 108 * s, 170 * s, 50 * s);

  // Grime splatters on uniform (signature F0730 pink shirt grime!)
  if (preset.stained && detail > 0.5) {
    drawInkSplatter(ctx, -60 * s, -10 * s, 110 * s, 130 * s, {
      count: isHero ? 36 : 14,
      seed: boilSeed + 23,
      alpha: 0.28,
      maxR: 2.6 * s,
    });
  }

  // Collar + School Tie
  if (preset.tie) {
    const tiePts = [
      [26 * s, -22 * s],
      [44 * s, 6 * s],
      [48 * s, 82 * s],
      [35 * s, 96 * s],
      [24 * s, 78 * s],
      [22 * s, 4 * s],
    ];
    ctx.beginPath();
    ctx.moveTo(tiePts[0][0], tiePts[0][1]);
    for (let i = 1; i < tiePts.length; i++) ctx.lineTo(tiePts[i][0], tiePts[i][1]);
    ctx.closePath();
    ctx.fillStyle = preset.tie;
    ctx.fill();
    drawInkPolyline(ctx, tiePts, { width: 1.9 * s, seed: boilSeed + 31, closed: true });
  }

  // Shirt collar triangle
  drawInkPolyline(
    ctx,
    [
      [-10 * s, -32 * s],
      [26 * s, -2 * s],
      [40 * s, -26 * s],
    ],
    { width: 2.3 * s, seed: boilSeed + 33 }
  );

  // Backpack shoulder strap across chest
  if (preset.pack) {
    drawInkPolyline(
      ctx,
      [
        [-38 * s, -28 * s],
        [-14 * s, 32 * s],
        [-48 * s, 82 * s],
      ],
      { color: '#2b2d26', width: 7.5 * s, wobble: 0.4 * s, seed: boilSeed + 39 }
    );
  }

  // Wrinkle hatch marks along jacket folds
  drawInkPolyline(ctx, [[-26 * s, 52 * s], [6 * s, 62 * s]], { width: 1.4 * s, seed: boilSeed + 41 });
  drawInkPolyline(ctx, [[-18 * s, 94 * s], [22 * s, 98 * s]], { width: 1.4 * s, seed: boilSeed + 43 });
  ctx.restore();

  drawInkPolyline(ctx, torsoPts, { width: 2.8 * s, wobble: 0.75 * s, seed: boilSeed + 29, closed: true });

  // Optional cozy scarf around neck
  if (preset.scarf) {
    const scPts = sampleClosedSpline([
      [-34 * s, -24 * s],
      [30 * s, -26 * s],
      [36 * s, 2 * s],
      [-28 * s, 6 * s],
    ], 4);
    ctx.beginPath();
    ctx.moveTo(scPts[0][0], scPts[0][1]);
    for (let i = 1; i < scPts.length; i++) ctx.lineTo(scPts[i][0], scPts[i][1]);
    ctx.closePath();
    ctx.fillStyle = preset.scarf;
    ctx.fill();
    drawInkPolyline(ctx, scPts, { width: 2.2 * s, seed: boilSeed + 47, closed: true });
  }

  // 4. Rat Head (iconic long pointed Steve Cutts snout, solid black bead eye, dense fur hatching!)
  ctx.save();
  ctx.translate(4 * s, -48 * s);
  ctx.rotate(headTilt + Math.sin(walkPhase * Math.PI * 2 + 0.6) * 0.03);

  // Far ear
  ctx.save();
  ctx.translate(6 * s, -52 * s);
  ctx.rotate(0.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, 20 * s, 25 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.earOuter;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2 * s;
  ctx.stroke();
  ctx.restore();

  const jawDrop = preset.panting ? 12 * s : 0;
  const headPts = sampleClosedSpline([
    [-44 * s, 14 * s],         // back of neck/skull
    [-36 * s, -36 * s],        // crown behind ear
    [16 * s, -48 * s],         // forehead brow
    [82 * s, -34 * s],         // nasal bridge
    [136 * s, -12 * s],        // pointed snout tip
    [118 * s, 8 * s],          // upper lip
    [76 * s, 14 * s + jawDrop], // jaw/mouth
    [28 * s, 32 * s],          // cheek/throat
  ], 5);

  ctx.beginPath();
  ctx.moveTo(headPts[0][0], headPts[0][1]);
  for (let i = 1; i < headPts.length; i++) ctx.lineTo(headPts[i][0], headPts[i][1]);
  ctx.closePath();
  const gHead = ctx.createLinearGradient(0, -52 * s, 0, 34 * s);
  gHead.addColorStop(0, PALETTE.furHighlight);
  gHead.addColorStop(0.45, preset.fur);
  gHead.addColorStop(1, PALETTE.furShadow);
  ctx.fillStyle = gHead;
  ctx.fill();

  // Dense directional snout/cheek fur cross-hatching!
  ctx.save();
  ctx.clip();
  if (detail > 0.35) {
    drawFurHatching(
      ctx,
      { x0: -48 * s, y0: -52 * s, x1: 138 * s, y1: 38 * s },
      {
        seed: boilSeed * 13 + 7,
        density: (isHero ? 2.4 : 1.35) * detail,
        strokeLen: 8.8 * s,
        lineWidth: Math.max(0.65, 0.85 * s),
        bellyBias: 0.62,
        crossHatchBelly: isHero,
        flowAngleFn: () => Math.PI - 0.14,
      }
    );
  }
  ctx.restore();

  drawInkPolyline(ctx, headPts, { width: 2.5 * s, wobble: 0.65 * s, seed: boilSeed + 53, closed: true });

  // Open stressed/panting mouth + little rodent incisors
  if (preset.panting) {
    ctx.fillStyle = '#3a2224';
    ctx.beginPath();
    ctx.moveTo(106 * s, 4 * s);
    ctx.lineTo(74 * s, 6 * s);
    ctx.lineTo(84 * s, 18 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dcd7c0';
    ctx.fillRect(98 * s, 4 * s, 7 * s, 8 * s);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.2 * s;
    ctx.strokeRect(98 * s, 4 * s, 7 * s, 8 * s);
  } else {
    drawInkPolyline(ctx, [[112 * s, 5 * s], [74 * s, 12 * s]], { width: 1.6 * s, seed: boilSeed + 57 });
    ctx.fillStyle = '#d9d3bc';
    ctx.fillRect(102 * s, 6 * s, 6 * s, 7 * s);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.2 * s;
    ctx.strokeRect(102 * s, 6 * s, 6 * s, 7 * s);
  }

  // Nose tip
  ctx.fillStyle = PALETTE.noseTip;
  ctx.beginPath();
  ctx.ellipse(133 * s, -12 * s, 6.5 * s, 4.5 * s, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();

  // Solid BLACK BEAD EYE + tired under-eye bags (NO cartoon white sclera!)
  ctx.fillStyle = PALETTE.eyeBlack;
  ctx.beginPath();
  ctx.ellipse(46 * s, -22 * s, 9.2 * s, 8.0 * s, -0.1, 0, Math.PI * 2);
  ctx.fill();
  drawInkPolyline(ctx, [[34 * s, -30 * s], [58 * s, -26 * s]], { width: 1.7 * s, seed: boilSeed + 61 });
  drawInkPolyline(ctx, [[36 * s, -10 * s], [54 * s, -11 * s]], { width: 1.2 * s, alpha: 0.65, seed: boilSeed + 63 });

  // Optional round wire spectacles perched over the bead eye
  if (preset.glasses) {
    ctx.save();
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2.3 * s;
    ctx.fillStyle = 'rgba(218, 232, 214, 0.25)';
    ctx.beginPath();
    ctx.arc(46 * s, -21 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30 * s, -23 * s);
    ctx.lineTo(-14 * s, -30 * s);
    ctx.stroke();
    ctx.restore();
  }

  // Near ear (dusty pink interior!)
  ctx.save();
  ctx.translate(-22 * s, -44 * s);
  ctx.rotate(-0.48);
  ctx.beginPath();
  ctx.ellipse(0, 0, 24 * s, 30 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.earInner;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4 * s, 4 * s, 13 * s, 18 * s, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.earCrease;
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.2 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 24 * s, 30 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Whiskers
  for (let wi = 0; wi < 3; wi++) {
    const wa = -0.25 + wi * 0.28;
    drawInkPolyline(
      ctx,
      [[124 * s, -5 * s + wi * 3 * s], [154 * s, -5 * s + Math.sin(wa) * 28 * s]],
      { width: 1.05 * s, seed: boilSeed + 71 + wi, taperEnd: true, alpha: 0.78 }
    );
  }
  ctx.restore(); // end head

  // Helper: proper hand-inked clothed sleeve polygon (replaces thin stick lines!)
  const drawClothedSleeve = (p0, p1, p2, w0, w1, seedOff) => {
    const sleevePts = sampleClosedSpline([
      [p0[0] - w0, p0[1]],
      [p0[0] + w0, p0[1]],
      [p1[0] + w0 * 0.85, p1[1] - w0 * 0.3],
      [p2[0] + w1, p2[1] - w1 * 0.4],
      [p2[0] - w1 * 0.6, p2[1] + w1],
      [p1[0] - w0 * 0.85, p1[1] + w0 * 0.85],
    ], 4);
    ctx.beginPath();
    ctx.moveTo(sleevePts[0][0], sleevePts[0][1]);
    for (let i = 1; i < sleevePts.length; i++) ctx.lineTo(sleevePts[i][0], sleevePts[i][1]);
    ctx.closePath();
    ctx.fillStyle = preset.coat;
    ctx.fill();
    drawInkPolyline(ctx, sleevePts, { width: 2.3 * s, wobble: 0.55 * s, seed: boilSeed + seedOff, closed: true });
    // Rolled cuff & elbow crease
    drawInkPolyline(ctx, [[p1[0] - w0 * 0.4, p1[1]], [p1[0] + w0 * 0.4, p1[1] + 5 * s]], { width: 1.5 * s, seed: boilSeed + seedOff + 2 });
  };

  // 5. Forearm + Education Props (briefcase/satchel, glowing phone, tall textbook stack, exam F sheet!)
  const armSwing = Math.sin(walkPhase * Math.PI * 2) * 8 * s;
  if (preset.prop === 'satchel') {
    const sx = 20 * s;
    const sy = 96 * s + armSwing * 0.4;
    const sw = 108 * s;
    const sh = 76 * s;
    drawClothedSleeve([-12 * s, 14 * s], [22 * s, 66 * s], [66 * s, 90 * s], 18 * s, 12 * s, 81);
    const casePts = [[sx, sy + 6 * s], [sx + sw, sy - 6 * s], [sx + sw - 4 * s, sy + sh - 4 * s], [sx - 4 * s, sy + sh + 8 * s]];
    ctx.beginPath();
    ctx.moveTo(casePts[0][0], casePts[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(casePts[i][0], casePts[i][1]);
    ctx.closePath();
    ctx.fillStyle = PALETTE.backpackGrey;
    ctx.fill();
    ctx.save();
    ctx.clip();
    drawInkSplatter(ctx, sx, sy, sw, sh, { count: 26, seed: boilSeed + 87, alpha: 0.35, maxR: 2.5 * s });
    ctx.restore();
    drawInkPolyline(ctx, casePts, { width: 2.6 * s, seed: boilSeed + 85, closed: true });
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.arc(sx + sw * 0.5, sy, 14 * s, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = PALETTE.pawBase;
    ctx.beginPath();
    ctx.ellipse(sx + sw * 0.5, sy - 8 * s, 13 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (preset.prop === 'phone') {
    drawClothedSleeve([-18 * s, 22 * s], [22 * s, 72 * s], [76 * s, 54 * s], 17 * s, 11 * s, 91);
    ctx.save();
    ctx.translate(92 * s, 44 * s);
    ctx.rotate(0.45);
    ctx.fillStyle = PALETTE.phoneBody;
    ctx.fillRect(-16 * s, -28 * s, 32 * s, 54 * s);
    ctx.fillStyle = PALETTE.phoneGlow;
    ctx.fillRect(-12 * s, -22 * s, 24 * s, 40 * s);
    ctx.fillStyle = '#3f6e99';
    ctx.fillRect(-12 * s, -22 * s, 24 * s, 8 * s);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.0 * s;
    ctx.strokeRect(-16 * s, -28 * s, 32 * s, 54 * s);
    ctx.restore();
  } else if (preset.prop === 'books') {
    const bx = 34 * s;
    const by = 48 * s + armSwing * 0.3;
    const bCols = ['#5f4944', '#4d6150', '#8d8152', '#4c5766'];
    for (let bi = 0; bi < 4; bi++) {
      const yOff = by - bi * 19 * s;
      const bw = (84 + (bi % 2) * 8) * s;
      const bh = 18 * s;
      ctx.fillStyle = bCols[bi];
      ctx.fillRect(bx, yOff, bw, bh);
      ctx.fillStyle = '#d4d0ba';
      ctx.fillRect(bx + 6 * s, yOff + 4 * s, bw - 12 * s, bh - 8 * s);
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.0 * s;
      ctx.strokeRect(bx, yOff, bw, bh);
    }
    drawClothedSleeve([-14 * s, 20 * s], [16 * s, 68 * s], [84 * s, 68 * s], 16 * s, 11 * s, 97);
  } else if (preset.prop === 'examPaper') {
    drawClothedSleeve([-16 * s, 22 * s], [22 * s, 66 * s], [66 * s, 56 * s], 15 * s, 10 * s, 101);
    ctx.save();
    ctx.translate(82 * s, 52 * s + armSwing * 0.4);
    ctx.rotate(0.24);
    ctx.fillStyle = '#dcdcd0';
    ctx.fillRect(-24 * s, -34 * s, 48 * s, 64 * s);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.0 * s;
    ctx.strokeRect(-24 * s, -34 * s, 48 * s, 64 * s);
    ctx.strokeStyle = '#9e2e2b';
    ctx.lineWidth = 2.0 * s;
    ctx.beginPath();
    ctx.arc(8 * s, -12 * s, 11 * s, 0, Math.PI * 2);
    ctx.stroke();
    drawPosterText(ctx, 'F', 8 * s, -11 * s, { font: `bold ${Math.round(16 * s)}px "Liberation Sans", sans-serif`, fill: '#9e2e2b', strokeWidth: 0 });
    ctx.strokeStyle = '#555b52';
    ctx.lineWidth = 1.4 * s;
    for (let li = 0; li < 4; li++) {
      ctx.beginPath();
      ctx.moveTo(-16 * s, (4 + li * 7) * s);
      ctx.lineTo(14 * s, (4 + li * 7) * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Optional atmospheric distance tint (for deep background crowd plane)
  if (dimTint) {
    ctx.fillStyle = dimTint;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.arc(0, 20 * s, 130 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw a waiting platform student-rat viewed from BEHIND or 3/4-BACK (Shot 2 waiting crowd!).
 * Matches frame_0865.png & frame_1120.png: olive-grey hatched back of head, two flaring dusty-pink ears,
 * slumped dark blazer/coat/scarf/backpack, optional glowing phone or turned snout profile!
 */
export function drawBipedBackView(ctx, x, y, opts = {}) {
  const {
    scale = 1.0,
    coatColor = PALETTE.blazerCharcoal,
    furColor = PALETTE.furMid,
    scarfColor = null,
    backpackColor = null,
    turnDir = 0,          // -1 = looking left, 0 = straight back, +1 = looking right
    holdPhone = false,
    glasses = false,
    boilSeed = 1,
    detail = 0.9,
    breathe = 0,          // subtle vertical idle bob
    isBlurredFg = false,
  } = opts;

  const s = scale;
  ctx.save();
  ctx.translate(x, y + breathe * s);

  // 1. Slumped shoulders & coat torso
  const torsoPts = sampleClosedSpline([
    [-112 * s, 195 * s],
    [-106 * s, 72 * s],
    [-64 * s, 20 * s],
    [0, 12 * s],
    [64 * s, 20 * s],
    [106 * s, 72 * s],
    [112 * s, 195 * s],
  ], 4);

  ctx.beginPath();
  ctx.moveTo(torsoPts[0][0], torsoPts[0][1]);
  for (let i = 1; i < torsoPts.length; i++) ctx.lineTo(torsoPts[i][0], torsoPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = coatColor;
  ctx.fill();

  if (!isBlurredFg) {
    // Coat collar rim & backpack straps
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(12, 18, 12, 0.25)';
    ctx.fillRect(-120 * s, 120 * s, 240 * s, 90 * s);
    // White shirt collar peeking above coat
    ctx.fillStyle = PALETTE.shirtCream;
    ctx.beginPath();
    ctx.ellipse(0, 18 * s, 54 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4 * s;
    ctx.stroke();

    // Backpack strapped on back
    if (backpackColor) {
      const bpPts = sampleClosedSpline([
        [-62 * s, 46 * s],
        [62 * s, 46 * s],
        [72 * s, 178 * s],
        [-72 * s, 178 * s],
      ], 4);
      ctx.beginPath();
      ctx.moveTo(bpPts[0][0], bpPts[0][1]);
      for (let i = 1; i < bpPts.length; i++) ctx.lineTo(bpPts[i][0], bpPts[i][1]);
      ctx.closePath();
      ctx.fillStyle = backpackColor;
      ctx.fill();
      drawInkPolyline(ctx, [[-56 * s, 96 * s], [0, 110 * s], [56 * s, 96 * s]], { width: 2.3 * s, seed: boilSeed + 19 });
      drawInkPolyline(ctx, bpPts, { width: 2.8 * s, seed: boilSeed + 17, closed: true });
    }
    ctx.restore();
    drawInkPolyline(ctx, torsoPts, { width: 3.1 * s, wobble: 0.75 * s, seed: boilSeed + 3, closed: true });
  }

  // Optional cozy scarf wrapped around neck
  if (scarfColor && !isBlurredFg) {
    const scPts = sampleClosedSpline([
      [-66 * s, 14 * s],
      [0, 28 * s],
      [66 * s, 14 * s],
      [72 * s, 46 * s],
      [0, 62 * s],
      [-72 * s, 46 * s],
    ], 4);
    ctx.beginPath();
    ctx.moveTo(scPts[0][0], scPts[0][1]);
    for (let i = 1; i < scPts.length; i++) ctx.lineTo(scPts[i][0], scPts[i][1]);
    ctx.closePath();
    ctx.fillStyle = scarfColor;
    ctx.fill();
    drawInkPolyline(ctx, scPts, { width: 2.4 * s, seed: boilSeed + 23, closed: true });
  }

  // Optional glowing smartphone held at left/right side (like burgundy-coat rat in F0865!)
  if (holdPhone && !isBlurredFg) {
    ctx.save();
    ctx.translate(-92 * s, 72 * s);
    ctx.rotate(-0.55);
    ctx.fillStyle = PALETTE.phoneBody;
    ctx.fillRect(-15 * s, -26 * s, 30 * s, 50 * s);
    ctx.fillStyle = PALETTE.phoneGlow;
    ctx.fillRect(-11 * s, -21 * s, 22 * s, 38 * s);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.0 * s;
    ctx.strokeRect(-15 * s, -26 * s, 30 * s, 50 * s);
    ctx.restore();
  }

  // 2. Rounded Ears flaring out from sides of head
  const drawEar = (ex, ey, rot, rx, ry) => {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = isBlurredFg ? '#565c52' : PALETTE.earOuter;
    ctx.fill();
    if (!isBlurredFg) {
      // Pinkish inner rim visible when slightly turned
      ctx.beginPath();
      ctx.ellipse(turnDir * 4 * s, 2 * s, rx * 0.58, ry * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.earInner;
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.6 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawEar(-62 * s + turnDir * 14 * s, -64 * s, -0.42, 26 * s, 31 * s);
  drawEar(62 * s + turnDir * 14 * s, -64 * s, 0.42, 26 * s, 31 * s);

  // 3. Head shape (either straight back dome or turned 3/4 profile snout!)
  let headPts;
  if (Math.abs(turnDir) < 0.25) {
    headPts = sampleClosedSpline([
      [-58 * s, 18 * s],
      [-62 * s, -34 * s],
      [-32 * s, -72 * s],
      [32 * s, -72 * s],
      [62 * s, -34 * s],
      [58 * s, 18 * s],
      [0, 26 * s],
    ], 5);
  } else {
    const dir = Math.sign(turnDir);
    const amt = Math.abs(turnDir);
    headPts = sampleClosedSpline([
      [-52 * s * dir, 18 * s],
      [-54 * s * dir, -40 * s],
      [-10 * s * dir, -72 * s],
      [(44 + 40 * amt) * s * dir, -48 * s],
      [(72 + 76 * amt) * s * dir, -24 * s],  // protruding snout profile!
      [(58 + 52 * amt) * s * dir, 2 * s],
      [20 * s * dir, 24 * s],
    ], 5);
  }

  ctx.beginPath();
  ctx.moveTo(headPts[0][0], headPts[0][1]);
  for (let i = 1; i < headPts.length; i++) ctx.lineTo(headPts[i][0], headPts[i][1]);
  ctx.closePath();
  const gH = ctx.createLinearGradient(0, -76 * s, 0, 26 * s);
  gH.addColorStop(0, isBlurredFg ? '#5e6659' : PALETTE.furHighlight);
  gH.addColorStop(0.45, isBlurredFg ? '#3a4136' : furColor);
  gH.addColorStop(1, isBlurredFg ? '#20261d' : PALETTE.furShadow);
  ctx.fillStyle = gH;
  ctx.fill();

  if (!isBlurredFg) {
    ctx.save();
    ctx.clip();
    if (detail > 0.4) {
      drawFurHatching(
        ctx,
        { x0: -95 * s, y0: -78 * s, x1: 125 * s, y1: 30 * s },
        {
          seed: boilSeed * 19 + 5,
          density: 1.05 * detail,
          strokeLen: 12 * s,
          lineWidth: Math.max(0.8, 1.15 * s),
          bellyBias: 0.45,
          crossHatchBelly: false,
          flowAngleFn: (fx) => Math.PI * 0.5 + (fx / (120 * s)) * 0.25,
        }
      );
    }
    ctx.restore();
    drawInkPolyline(ctx, headPts, { width: 2.9 * s, wobble: 0.7 * s, seed: boilSeed + 31, closed: true });

    // If turned enough to show profile cheek, draw solid black bead eye & whiskers!
    if (Math.abs(turnDir) >= 0.35) {
      const dir = Math.sign(turnDir);
      const amt = Math.abs(turnDir);
      const ex = (34 + 26 * amt) * s * dir;
      const ey = -34 * s;
      ctx.fillStyle = PALETTE.eyeBlack;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 8.5 * s, 7.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      if (glasses) {
        ctx.strokeStyle = PALETTE.inkDark;
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.arc(ex, ey, 14 * s, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Whiskers
      const wx = (68 + 68 * amt) * s * dir;
      for (let wi = 0; wi < 3; wi++) {
        drawInkPolyline(
          ctx,
          [
            [wx, -20 * s + wi * 4 * s],
            [wx + 28 * s * dir, -24 * s + wi * 9 * s],
          ],
          { width: 1.1 * s, seed: boilSeed + 41 + wi, taperEnd: true, alpha: 0.8 }
        );
      }
    }
  }

  ctx.restore();
}

/**
 * Draw a warm-yellow-lit squashed interior student-rat (supports front, left-profile & right-profile
 * for dense claustrophobic sardine crowding matching frame_0865.png!).
 */
export function drawInteriorSquashedRat(ctx, x, y, opts = {}) {
  const {
    scale = 1.0,
    tilt = 0,
    facing = 0, // -1 = profile left, 0 = front squished, +1 = profile right
    boilSeed = 1,
    stressed = true,
    glasses = false,
    coatColor = PALETTE.blazerOlive,
    tieColor = PALETTE.tieNavy,
    mouthOpen = false,
  } = opts;

  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Hunched squeezed shoulders & uniform blazer
  const shPts = sampleClosedSpline([
    [-70 * s, 145 * s],
    [-68 * s, 48 * s],
    [-34 * s, 14 * s],
    [34 * s, 14 * s],
    [68 * s, 48 * s],
    [70 * s, 145 * s],
  ], 4);
  ctx.beginPath();
  ctx.moveTo(shPts[0][0], shPts[0][1]);
  for (let i = 1; i < shPts.length; i++) ctx.lineTo(shPts[i][0], shPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = coatColor;
  ctx.fill();
  drawInkPolyline(ctx, shPts, { width: 2.4 * s, seed: boilSeed + 2, closed: true });

  // Shirt collar V + tie + jacket lapels
  ctx.fillStyle = '#ddd6ae';
  ctx.beginPath();
  ctx.moveTo(-20 * s, 18 * s);
  ctx.lineTo(20 * s, 18 * s);
  ctx.lineTo(0, 74 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.0 * s;
  ctx.stroke();

  ctx.fillStyle = tieColor;
  ctx.beginPath();
  ctx.moveTo(-5 * s, 26 * s);
  ctx.lineTo(5 * s, 26 * s);
  ctx.lineTo(8 * s, 84 * s);
  ctx.lineTo(0, 96 * s);
  ctx.lineTo(-8 * s, 84 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (facing !== 0) {
    // Profile squished rat pressed sideways in the sardine crowd (gives frame_0865's authentic organic variety!)
    const dir = Math.sign(facing);
    ctx.save();
    ctx.scale(dir, 1);

    // Back & front ears
    for (const [ex, ey] of [[-24, -46], [-4, -52]]) {
      ctx.fillStyle = '#d3c699';
      ctx.beginPath();
      ctx.ellipse(ex * s, ey * s, 18 * s, 24 * s, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bc9f84';
      ctx.beginPath();
      ctx.ellipse(ex * s + 2 * s, ey * s + 2 * s, 10 * s, 14 * s, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 2.1 * s;
      ctx.beginPath();
      ctx.ellipse(ex * s, ey * s, 18 * s, 24 * s, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }

    const pPts = sampleClosedSpline([
      [-42 * s, 18 * s],
      [-40 * s, -36 * s],
      [10 * s, -48 * s],
      [76 * s, -24 * s],
      [112 * s, -4 * s],
      [94 * s, 14 * s],
      [48 * s, 22 * s],
      [6 * s, 32 * s],
    ], 5);
    ctx.beginPath();
    ctx.moveTo(pPts[0][0], pPts[0][1]);
    for (let i = 1; i < pPts.length; i++) ctx.lineTo(pPts[i][0], pPts[i][1]);
    ctx.closePath();
    ctx.fillStyle = PALETTE.furWarmLit;
    ctx.fill();
    ctx.save();
    ctx.clip();
    drawFurHatching(ctx, { x0: -45 * s, y0: -50 * s, x1: 115 * s, y1: 35 * s }, {
      seed: boilSeed * 13,
      density: 1.5,
      strokeLen: 7.5 * s,
      lineWidth: 0.85 * s,
      crossHatchBelly: false,
      flowAngleFn: () => Math.PI - 0.1,
    });
    ctx.restore();
    drawInkPolyline(ctx, pPts, { width: 2.3 * s, wobble: 0.55 * s, seed: boilSeed + 9, closed: true });

    // Solid black bead eye + stressed crease
    ctx.fillStyle = PALETTE.eyeBlack;
    ctx.beginPath();
    ctx.ellipse(38 * s, -18 * s, 7.2 * s, 6.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    drawInkPolyline(ctx, [[26 * s, -28 * s], [50 * s, -22 * s]], { width: 1.6 * s, seed: boilSeed + 15 });
    if (glasses) {
      ctx.strokeStyle = PALETTE.inkDark;
      ctx.lineWidth = 2.0 * s;
      ctx.beginPath();
      ctx.arc(38 * s, -18 * s, 13 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (mouthOpen) {
      ctx.fillStyle = '#3a221d';
      ctx.beginPath();
      ctx.moveTo(86 * s, 6 * s);
      ctx.lineTo(54 * s, 8 * s);
      ctx.lineTo(62 * s, 20 * s);
      ctx.closePath();
      ctx.fill();
    }
    // Nose tip
    ctx.fillStyle = '#b99c8c';
    ctx.beginPath();
    ctx.ellipse(110 * s, -4 * s, 6 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();
    return;
  }

  // Front-facing elongated wedge rat face (warm incandescent yellow!)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 42 * s, -42 * s);
    ctx.rotate(side * 0.42);
    ctx.fillStyle = '#d4c89b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ba9e86';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 10 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.1 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const facePts = sampleClosedSpline([
    [-38 * s, -38 * s],
    [0, -52 * s],
    [38 * s, -38 * s],
    [42 * s, 2 * s],
    [18 * s, 50 * s],
    [0, 60 * s],
    [-18 * s, 50 * s],
    [-42 * s, 2 * s],
  ], 5);
  ctx.beginPath();
  ctx.moveTo(facePts[0][0], facePts[0][1]);
  for (let i = 1; i < facePts.length; i++) ctx.lineTo(facePts[i][0], facePts[i][1]);
  ctx.closePath();
  ctx.fillStyle = PALETTE.furWarmLit;
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawFurHatching(
    ctx,
    { x0: -44 * s, y0: -54 * s, x1: 44 * s, y1: 62 * s },
    { seed: boilSeed * 11, density: 1.55, strokeLen: 7.5 * s, lineWidth: 0.85 * s, crossHatchBelly: false, flowAngleFn: () => Math.PI * 0.5 }
  );
  ctx.restore();
  drawInkPolyline(ctx, facePts, { width: 2.3 * s, wobble: 0.55 * s, seed: boilSeed + 7, closed: true });

  // Solid black bead eyes (squished/exhausted!)
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.eyeBlack;
    ctx.beginPath();
    ctx.ellipse(side * 16 * s, -8 * s, 5.5 * s, stressed ? 6.8 * s : 4.5 * s, side * 0.15, 0, Math.PI * 2);
    ctx.fill();
    drawInkPolyline(ctx, [[side * 7 * s, -22 * s], [side * 26 * s, -16 * s]], { width: 1.5 * s, seed: boilSeed + side * 5 });
    if (glasses) {
      ctx.strokeStyle = PALETTE.inkDark;
      ctx.lineWidth = 1.9 * s;
      ctx.beginPath();
      ctx.arc(side * 16 * s, -8 * s, 11.5 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (glasses) {
    ctx.beginPath();
    ctx.moveTo(-4.5 * s, -8 * s);
    ctx.lineTo(4.5 * s, -8 * s);
    ctx.stroke();
  }

  // Nose & whiskers & gasping mouth
  ctx.fillStyle = '#b99c8c';
  ctx.beginPath();
  ctx.ellipse(0, 42 * s, 7.5 * s, 4.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();

  if (mouthOpen) {
    ctx.fillStyle = '#3a2320';
    ctx.beginPath();
    ctx.ellipse(0, 52 * s, 9 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Hero Cork-Popping Escaping Student-Rat (Pass 2 organic Steve Cutts anatomy matching frame_0865.png & frame_0909.png!)
 * Bulging peach-cream shirt belly popping out of unbuttoned grey blazer, lavender-purple tie, heavy olive backpack,
 * long hatched screaming rat snout with yellow buck teeth, and flailing briefcase!
 */
export function drawCorkPopStudentRat(ctx, x, y, opts = {}) {
  const {
    scale = 1.0,
    state = 'scream',
    t = 0,
    boilSeed = 1,
  } = opts;

  const s = scale;
  ctx.save();
  ctx.translate(x, y);

  let rot = 0;
  let armAngL = -0.5;
  let armAngR = 0.5;
  let mouthOpen = 0.25;
  let headAngle = 0;
  let bellyPuff = 0;

  if (state === 'squeeze') {
    rot = Math.sin(t * Math.PI * 6) * 0.07;
    armAngL = 0.85 + Math.sin(t * 14) * 0.25;
    armAngR = -0.85 - Math.sin(t * 14) * 0.25;
    mouthOpen = 0.45 + Math.sin(t * 10) * 0.2;
    bellyPuff = 0.35;
  } else if (state === 'scream') {
    rot = Math.sin(t * Math.PI * 10) * 0.09;
    armAngL = 1.25 + Math.sin(t * 22) * 0.28;
    armAngR = -1.2 + Math.cos(t * 22) * 0.28;
    mouthOpen = 1.0;
    headAngle = 0.28 + Math.sin(t * 24) * 0.1;
    bellyPuff = 1.0;
  } else if (state === 'tumble') {
    rot = -t * Math.PI * 1.9;
    armAngL = 2.25;
    armAngR = -2.15;
    mouthOpen = 1.0;
    bellyPuff = 0.7;
  } else if (state === 'dazed') {
    rot = Math.sin(t * Math.PI * 2) * 0.05;
    headAngle = Math.sin(t * Math.PI * 3) * 0.18;
    armAngL = 0.35;
    armAngR = -0.35;
    mouthOpen = 0.18;
    bellyPuff = 0.25;
  } else if (state === 'dragBack') {
    rot = 0.25 + t * 0.35;
    armAngL = 2.1;
    armAngR = -1.7;
    mouthOpen = 1.0;
  }

  ctx.rotate(rot);

  // 1. Bulky dark olive student backpack behind blazer
  const bpPts = sampleClosedSpline([
    [-25 * s, -40 * s],
    [54 * s, -34 * s],
    [66 * s, 72 * s],
    [-10 * s, 76 * s],
  ], 4);
  ctx.beginPath();
  ctx.moveTo(bpPts[0][0], bpPts[0][1]);
  for (let i = 1; i < bpPts.length; i++) ctx.lineTo(bpPts[i][0], bpPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = PALETTE.backpackOlive;
  ctx.fill();
  drawInkPolyline(ctx, bpPts, { width: 2.5 * s, seed: boilSeed + 3, closed: true });

  // 2. Unbuttoned dark-olive school blazer flanks wrapping around bulging peach-cream shirt belly!
  const bellyR = 46 * s + bellyPuff * 16 * s;
  const shirtPts = sampleClosedSpline([
    [-34 * s, -36 * s],
    [28 * s, -34 * s],
    [42 * s, 26 * s],
    [32 * s, 96 * s],
    [-38 * s, 94 * s],
    [-bellyR, 28 * s], // puffing out toward left-front like frame_0880.png!
  ], 5);
  ctx.beginPath();
  ctx.moveTo(shirtPts[0][0], shirtPts[0][1]);
  for (let i = 1; i < shirtPts.length; i++) ctx.lineTo(shirtPts[i][0], shirtPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = '#e6c89e'; // exact warm peach-cream shirt from Analyst 4!
  ctx.fill();
  drawInkPolyline(ctx, shirtPts, { width: 2.5 * s, seed: boilSeed + 11, closed: true });

  // Open grey-olive blazer panels on left & right sides
  const coatR = sampleClosedSpline([
    [16 * s, -34 * s],
    [48 * s, -22 * s],
    [56 * s, 92 * s],
    [24 * s, 96 * s],
    [26 * s, 24 * s],
  ], 4);
  ctx.beginPath();
  ctx.moveTo(coatR[0][0], coatR[0][1]);
  for (let i = 1; i < coatR.length; i++) ctx.lineTo(coatR[i][0], coatR[i][1]);
  ctx.closePath();
  ctx.fillStyle = '#60634e';
  ctx.fill();
  drawInkPolyline(ctx, coatR, { width: 2.4 * s, seed: boilSeed + 15, closed: true });

  // Lavender-purple tie (#7b7391, exact Analyst 4 hex!) whipping dynamically with belly/tumble!
  const tieWhip = state === 'tumble' ? -1.4 : 0;
  ctx.save();
  ctx.translate(-12 * s, -28 * s);
  ctx.rotate(tieWhip);
  const tiePts = [
    [-6 * s, 0],
    [7 * s, 0],
    [14 * s, 82 * s],
    [1 * s, 102 * s],
    [-12 * s, 82 * s],
  ];
  ctx.beginPath();
  ctx.moveTo(tiePts[0][0], tiePts[0][1]);
  for (let i = 1; i < tiePts.length; i++) ctx.lineTo(tiePts[i][0], tiePts[i][1]);
  ctx.closePath();
  ctx.fillStyle = '#7b7391';
  ctx.fill();
  drawInkPolyline(ctx, tiePts, { width: 2.1 * s, seed: boilSeed + 19, closed: true });
  ctx.restore();

  // Dark trousers & skinny kicking legs during cork-pop tumble!
  if (state === 'tumble') {
    for (const side of [-1, 1]) {
      drawInkPolyline(
        ctx,
        [[side * 16 * s, 92 * s], [side * 28 * s, 134 * s], [side * 14 * s, 158 * s]],
        { color: '#45483a', width: 16 * s, seed: boilSeed + 25 + side }
      );
      drawInkPolyline(
        ctx,
        [[side * 16 * s, 92 * s], [side * 28 * s, 134 * s], [side * 14 * s, 158 * s]],
        { color: PALETTE.ink, width: 2.2 * s, seed: boilSeed + 27 + side }
      );
    }
  }

  // Thick sleeved blazer arms + frantic grasping paws!
  const drawSleeve = (sx, sy, ang) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);
    const armPoly = sampleClosedSpline([
      [-10 * s, -8 * s],
      [10 * s, -8 * s],
      [9 * s, 68 * s],
      [-9 * s, 68 * s],
    ], 3);
    ctx.beginPath();
    ctx.moveTo(armPoly[0][0], armPoly[0][1]);
    for (let i = 1; i < armPoly.length; i++) ctx.lineTo(armPoly[i][0], armPoly[i][1]);
    ctx.closePath();
    ctx.fillStyle = '#60634e';
    ctx.fill();
    drawInkPolyline(ctx, armPoly, { width: 2.2 * s, seed: boilSeed + 31, closed: true });
    // Little frantic paw + splayed fingers
    ctx.fillStyle = '#d3c9a2';
    ctx.beginPath();
    ctx.ellipse(0, 76 * s, 10 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.9 * s;
    ctx.stroke();
    ctx.restore();
  };
  drawSleeve(-34 * s, -12 * s, armAngL);
  drawSleeve(36 * s, -10 * s, armAngR);

  // 3. Organic Expressive Screaming Pale Warm-Lit Rat Head (long pointed hatched snout facing LEFT!)
  ctx.save();
  ctx.translate(-6 * s, -58 * s);
  ctx.rotate(headAngle);

  // Rounded ears splayed back in panic
  for (const [ex, ey, er] of [[24, -34, 0.35], [46, -26, 0.52]]) {
    ctx.save();
    ctx.translate(ex * s, ey * s);
    ctx.rotate(er);
    ctx.fillStyle = '#dfd4a8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 19 * s, 25 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8a692';
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 11 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.1 * s;
    ctx.beginPath();
    ctx.ellipse(0, 0, 19 * s, 25 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Long expressive tapered rat snout & wide-open screaming jaw!
  const hPts = sampleClosedSpline([
    [40 * s, 24 * s],
    [38 * s, -28 * s],
    [-8 * s, -38 * s],
    [-64 * s, -26 * s],
    [-112 * s, -10 * s], // long pointed rat snout!
    [-90 * s, 4 * s],
    [-46 * s, 10 * s + mouthOpen * 26 * s],
    [10 * s, 30 * s],
  ], 5);
  ctx.beginPath();
  ctx.moveTo(hPts[0][0], hPts[0][1]);
  for (let i = 1; i < hPts.length; i++) ctx.lineTo(hPts[i][0], hPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = PALETTE.furWarmLit;
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawFurHatching(ctx, { x0: -115 * s, y0: -42 * s, x1: 45 * s, y1: 36 * s }, {
    seed: boilSeed * 29,
    density: 1.85,
    strokeLen: 8.5 * s,
    lineWidth: 0.85 * s,
    crossHatchBelly: false,
    flowAngleFn: () => 0.12,
  });
  ctx.restore();
  drawInkPolyline(ctx, hPts, { width: 2.4 * s, wobble: 0.55 * s, seed: boilSeed + 37, closed: true });

  // Screaming dark throat & exposed yellow buck teeth (signature frame_0880.png gag!)
  if (mouthOpen > 0.15) {
    ctx.fillStyle = '#421b1d';
    ctx.beginPath();
    ctx.moveTo(-88 * s, -1 * s);
    ctx.lineTo(-32 * s, -4 * s);
    ctx.lineTo(-38 * s, (8 + mouthOpen * 24) * s);
    ctx.lineTo(-76 * s, (4 + mouthOpen * 16) * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1.8 * s;
    ctx.stroke();
    // Prominent yellow-ivory buck teeth
    ctx.fillStyle = '#ece4ba';
    ctx.fillRect(-84 * s, -1 * s, 9 * s, 11 * s);
    ctx.strokeRect(-84 * s, -1 * s, 9 * s, 11 * s);
  }

  // Nose tip + whiskers
  ctx.fillStyle = '#c4a696';
  ctx.beginPath();
  ctx.ellipse(-109 * s, -10 * s, 6.5 * s, 4.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();

  // Panicked eye (clenched shut during peak scream, wide bead otherwise!)
  if (state === 'scream' && t > 0.35) {
    drawInkPolyline(ctx, [[-34 * s, -18 * s], [-16 * s, -13 * s], [-32 * s, -8 * s]], { width: 2.3 * s, seed: boilSeed + 41 });
  } else {
    ctx.fillStyle = PALETTE.eyeBlack;
    ctx.beginPath();
    ctx.ellipse(-24 * s, -15 * s, 7.5 * s, 7.0 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}
