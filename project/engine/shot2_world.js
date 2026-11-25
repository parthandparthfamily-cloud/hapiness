// Procedural Shot 2 World (F0781–F1232, 32.50s–51.33s)
// Exact 1920x1080 coordinates & choreography derived from forensic 1,232-frame study:
//  1. Opposite Institutional Station Wall (3-panel: manic Fleischer mascot poster, dark LED wall, stenciled "education" concrete wall)
//  2. Diagonal Pastel-Neon Pop-Art Escalator & Education-Industry Billboards (revealed during F1157-F1232 crane pan UP!)
//  3. Overcrowded Warm-Yellow Exam Train Interior + Weathered Sliding-Door Exterior + Horizontal Motion Blur
//  4. Full 7-beat physical-comedy doorway gag (cork-popping student-rat -> boarding student-rat -> doors slam pinching tail -> departure!)
//  5. Multi-depth Waiting Student-Rat Platform Crowd (crisp midground + head-turn reaction + σ=3..6px Gaussian DoF foreground silhouettes!)
//  6. Dual Angled Overhead Corner LED Marquee Signs ("EXAM IN  3 mins" / "calling at Memorize, Test, Memorize...")

import { clamp, lerp, smoothstep, mulberry32, boilIndexOn2s } from './prng.js';
import { PALETTE } from './palette.js';
import {
  drawInkPolyline,
  sampleClosedSpline,
  createGrungeCanvas,
  drawInkSplatter,
  drawPosterText,
} from './ink.js';
import {
  drawBipedBackView,
  drawInteriorSquashedRat,
  drawCorkPopStudentRat,
} from './rat_biped.js';
import { drawFleischerSmileyRat } from './bg_station.js';
import { drawHangingLedSign, drawOppositeWallLedTitle } from './led_signs.js';

let _oppositeWallCache = null;
let _trainCarCache = null;
let _leftDoorCache = null;
let _rightDoorCache = null;
let _interiorCache = null;
let _escalatorCache = null;
let _blurScratch = null;
let _fgBlurCanvasL = null;
let _fgBlurCanvasR = null;

/**
 * 1. Build & cache Opposite Institutional Station Wall (1920x1320 tall so crane-up pan has headroom!)
 * Layout mirrors frame_1120.png:
 *   Left (x=0..560): Giant manic 1930s Fleischer cartoon rat mascot poster "YOU'LL NEVER THINK THE SAME AGAIN!"
 *   Center (x=560..1380): Dark matte grimy olive-slate LED display wall (#202e1e)
 *   Right (x=1380..1920): Stained concrete wall with dark stenciled graduation-cap / stripes "education" mural
 */
function getOppositeWallCanvas() {
  if (_oppositeWallCache) return _oppositeWallCache;

  const W = 1920;
  const H = 1320; // Extra 240px top industrial ceiling/conduit structure revealed on upward crane pan!
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  // Top industrial ceiling pipes/girders above wall (y=0..240)
  ctx.fillStyle = '#3c4936';
  ctx.fillRect(0, 0, W, 240);
  // Horizontal conduit pipes & mechanical boxes (matches upper industrial structure in F1220!)
  for (let p = 0; p < 5; p++) {
    const py = 55 + p * 34;
    ctx.fillStyle = p % 2 === 0 ? '#505c47' : '#313c2c';
    ctx.fillRect(0, py, W, 18);
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, py, W, 18);
  }
  // Junction boxes along pipes
  for (const bx of [540, 1120, 1480, 1690]) {
    ctx.fillStyle = '#5c6654';
    ctx.fillRect(bx, 90, 95, 72);
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, 90, 95, 72);
  }

  // Offset y0 = 240 corresponds to screen y = 0 before upward crane pan!
  const y0 = 240;

  // --- LEFT PANEL (x=0..558): Vintage Fleischer Mascot Poster ---
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0, 558, 1080);
  ctx.clip();
  const lpGrad = ctx.createLinearGradient(0, y0, 558, y0 + 900);
  lpGrad.addColorStop(0, '#41553b');
  lpGrad.addColorStop(0.45, '#596b4d');
  lpGrad.addColorStop(1, '#2f3d28');
  ctx.fillStyle = lpGrad;
  ctx.fillRect(0, y0, 558, 1080);

  // Subtle retro sunburst stripes behind mascot
  ctx.fillStyle = 'rgba(218, 198, 110, 0.08)';
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(220, y0 + 460);
    const a1 = i * 0.78;
    ctx.lineTo(220 + Math.cos(a1) * 900, y0 + 460 + Math.sin(a1) * 900);
    ctx.lineTo(220 + Math.cos(a1 + 0.35) * 900, y0 + 460 + Math.sin(a1 + 0.35) * 900);
    ctx.closePath();
    ctx.fill();
  }

  // Vintage top-right poster copy (direct homage to "YOU WON'T BE QUITE THE SAME EVER AGAIN!" in F1120!)
  const lines = ["YOU'LL", 'NEVER THINK', 'THE SAME', 'EVER AGAIN!'];
  for (let li = 0; li < lines.length; li++) {
    drawPosterText(ctx, lines[li], 412, y0 + 78 + li * 34, {
      font: '900 28px "Liberation Sans", sans-serif',
      fill: '#a6a574',
      stroke: '#1e2419',
      strokeWidth: 3.2,
      scaleX: 0.9,
    });
  }

  // Giant grinning 1930s Fleischer cartoon rat mascot wearing graduation cap & holding giant A+ star!
  drawFleischerSmileyRat(ctx, 255, y0 + 440, 210, { withGradCap: true, yellowStyle: false });

  // Poster border frame
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 6;
  ctx.strokeRect(2, y0 + 2, 554, 1076);
  ctx.restore();

  // --- CENTER PANEL (x=558..1382): Dark Matte Olive-Slate LED Title Wall ---
  const cGrad = ctx.createLinearGradient(558, y0, 1382, y0 + 1080);
  cGrad.addColorStop(0, PALETTE.titleWallDark);
  cGrad.addColorStop(0.5, PALETTE.titleWallBg);
  cGrad.addColorStop(1, '#182216');
  ctx.fillStyle = cGrad;
  ctx.fillRect(558, y0, 824, 1080);
  ctx.strokeStyle = '#121810';
  ctx.lineWidth = 5;
  ctx.strokeRect(558, y0, 824, 1080);

  // --- RIGHT PANEL (x=1382..1920): Stained Concrete Wall + Stenciled "education" Corporate Parody Mural ---
  const rGrad = ctx.createLinearGradient(1382, y0, 1920, y0 + 1080);
  rGrad.addColorStop(0, '#6a765c');
  rGrad.addColorStop(0.55, '#56624a');
  rGrad.addColorStop(1, '#394431');
  ctx.fillStyle = rGrad;
  ctx.fillRect(1382, y0, 538, 1080);

  // Dark stenciled striped graduation-mortarboard parody logo (exact visual echo of Adidas-stripes mural in F1120!)
  ctx.save();
  ctx.translate(1740, y0 + 360);
  ctx.fillStyle = 'rgba(20, 28, 18, 0.82)';
  // Giant mortarboard diamond silhouette sliced by 3 horizontal corporate stripes!
  ctx.beginPath();
  ctx.moveTo(0, -145);
  ctx.lineTo(210, -45);
  ctx.lineTo(0, 55);
  ctx.lineTo(-210, -45);
  ctx.closePath();
  ctx.fill();
  // Cap base
  ctx.fillRect(-105, 18, 210, 80);
  // 3 horizontal concrete knock-out stripes (exact Adidas trefoil parody texture!)
  ctx.fillStyle = '#5c684f';
  for (const sy of [-25, 18, 56]) {
    ctx.fillRect(-230, sy, 460, 16);
  }
  ctx.restore();

  // Bold stenciled lowercase "education" lettering along wall (exact homage to "happiness" in F1120!)
  drawPosterText(ctx, 'education', 1690, y0 + 558, {
    font: '900 112px "Liberation Sans", sans-serif',
    fill: 'rgba(18, 26, 16, 0.84)',
    strokeWidth: 0,
    scaleX: 0.92,
  });

  // Scratched graffiti scribble underneath
  drawInkPolyline(
    ctx,
    [
      [1465, y0 + 625],
      [1495, y0 + 595],
      [1520, y0 + 640],
      [1545, y0 + 605],
      [1578, y0 + 635],
    ],
    { color: '#1b2418', width: 3.5, seed: 711, alpha: 0.65 }
  );

  // Heavy authentic concrete grunge & soot stain overlay across entire opposite wall!
  const grunge = createGrungeCanvas(W, H, {
    seed: 912,
    speckleCount: 8500,
    blotchCount: 220,
    scratchCount: 200,
    darkTone: '#151e12',
    midTone: '#445039',
    lightTone: '#869277',
  });
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.56;
  ctx.drawImage(grunge, 0, 0);
  ctx.restore();

  _oppositeWallCache = cv;
  return cv;
}

/**
 * 2. Build & cache Diagonal Pastel-Neon Pop-Art Escalator & Education-Industry Billboards!
 * Slices diagonally upward from bottom-left to top-right (~-26° angle), matching F1173-F1232!
 * Features bright neon pink/cyan/yellow/orange satirical education ads & uniformed rats ascending above!
 */
function getNeonEscalatorCanvas() {
  if (_escalatorCache) return _escalatorCache;

  const W = 2400;
  const H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');

  // Everything drawn in rotated diagonal escalator coordinates (-23.5° slope climbing left -> right!)
  ctx.save();
  ctx.translate(-120, 990);
  ctx.rotate(-0.405); // ~ -23.2° matches exact diagonal angle of F1220!

  const L = 2700;

  // --- UPPER LEVEL BACKGROUND WALL & GIANT BILLBOARDS BEHIND ESCALATOR RIDERS ---
  ctx.fillStyle = '#c4ccc0';
  ctx.fillRect(0, -560, L, 560);

  // Giant Billboard 1 (far-left upper): Muscle-Rat vs Exhausted-Rat "DIPLOMA / POUR TOUS" satire (echoes perfume ad in F1220!)
  ctx.save();
  ctx.fillStyle = PALETTE.neonWhite;
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(120, -490, 560, 315, 22);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, 'PRESTIGE', 400, -432, { font: '900 48px "Liberation Serif", serif', fill: '#a88e3a', stroke: '#231e12', strokeWidth: 3 });
  drawPosterText(ctx, 'BUY', 400, -356, { font: '900 32px "Liberation Sans", sans-serif', fill: '#222620', strokeWidth: 0 });
  drawPosterText(ctx, 'YOUR', 400, -314, { font: '900 32px "Liberation Sans", sans-serif', fill: '#222620', strokeWidth: 0 });
  drawPosterText(ctx, 'FUTURE', 400, -272, { font: '900 34px "Liberation Sans", sans-serif', fill: '#9c3632', strokeWidth: 0 });
  // Gold diploma scroll icon on left
  ctx.fillStyle = '#e5cf68';
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(168, -395, 118, 165, 16);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, 'A+', 227, -312, { font: '900 66px "Liberation Sans", sans-serif', fill: '#9e322e', stroke: '#1c1814', strokeWidth: 4 });
  // Stacked debt coins on right
  ctx.fillStyle = '#73826e';
  for (let c = 0; c < 4; c++) {
    ctx.beginPath();
    ctx.ellipse(575, -245 - c * 28, 52, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  drawPosterText(ctx, '$$$', 575, -365, { font: '900 44px "Liberation Sans", sans-serif', fill: '#557548', stroke: '#1a2216', strokeWidth: 3 });
  ctx.restore();

  // Giant Billboard 2 (center-upper): Hand-inked uniformed student-rats ascending the moving escalator!
  ctx.save();
  for (let r = 0; r < 11; r++) {
    const rx = 735 + r * 140;
    const ry = -165;
    const coatCols = [PALETTE.blazerOlive, PALETTE.blazerCharcoal, PALETTE.cardiganBurgundy, PALETTE.blazerSlate, PALETTE.blazerBrown];
    const packCols = [PALETTE.backpackOlive, PALETTE.backpackBrown, PALETTE.backpackGrey, PALETTE.backpackSlate];
    const coat = coatCols[r % coatCols.length];
    const pack = packCols[r % packCols.length];

    // Trousered legs & shoes planted on diagonal escalator step
    ctx.fillStyle = '#333830';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 3.2;
    ctx.fillRect(rx - 22, ry - 92, 18, 66);
    ctx.strokeRect(rx - 22, ry - 92, 18, 66);
    ctx.fillRect(rx + 6, ry - 92, 18, 66);
    ctx.strokeRect(rx + 6, ry - 92, 18, 66);
    ctx.fillStyle = '#1f231e';
    ctx.beginPath();
    ctx.roundRect(rx - 24, ry - 30, 28, 18, 6);
    ctx.roundRect(rx + 4, ry - 30, 28, 18, 6);
    ctx.fill();
    ctx.stroke();

    // Bulging backpack
    ctx.fillStyle = pack;
    ctx.beginPath();
    ctx.roundRect(rx - 66, ry - 188, 42, 86, 12);
    ctx.fill();
    ctx.stroke();

    // Slumped school uniform blazer torso
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.roundRect(rx - 30, ry - 185, 62, 102, 14);
    ctx.fill();
    ctx.stroke();

    // Long pointed olive-grey rat head & dusty pink ear looking blankly up the escalator!
    ctx.fillStyle = PALETTE.earInner;
    ctx.beginPath();
    ctx.ellipse(rx - 8, ry - 222, 14, 18, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.furMid;
    ctx.beginPath();
    ctx.moveTo(rx - 26, ry - 185);
    ctx.quadraticCurveTo(rx - 24, ry - 224, rx + 10, ry - 218);
    ctx.lineTo(rx + 62, ry - 196);
    ctx.lineTo(rx + 36, ry - 180);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Solid black bead eye
    ctx.fillStyle = PALETTE.eyeBlack;
    ctx.beginPath();
    ctx.arc(rx + 24, ry - 204, 5, 0, Math.PI * 2);
    ctx.fill();
    // Glowing smartphone in hand for half of escalator riders!
    if (r % 2 === 0) {
      ctx.fillStyle = PALETTE.phoneGlow;
      ctx.fillRect(rx + 36, ry - 152, 16, 26);
      ctx.strokeRect(rx + 36, ry - 152, 16, 26);
    }
  }
  ctx.restore();

  // --- ESCALATOR HANDRAIL & GLASS BALUSTRADE STRIP ---
  ctx.fillStyle = '#94b598';
  ctx.fillRect(0, -165, L, 165);
  ctx.fillStyle = '#384136';
  ctx.fillRect(0, -178, L, 22);
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 5;
  ctx.strokeRect(0, -178, L, 22);

  // --- SQUARE HANGING POP-ART SIGNS MOUNTED ABOVE THE MAIN NEON STRIP (matches F1220!) ---
  const drawMiniCard = (x, y, w, h, bgCol, drawContent) => {
    ctx.save();
    ctx.fillStyle = PALETTE.neonWhite;
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bgCol;
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 12, w - 24, h - 24, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    drawContent(x + w * 0.5, y + h * 0.5, w - 24, h - 24);
    ctx.restore();
  };

  drawMiniCard(130, -140, 200, 215, PALETTE.neonYellow, (cx, cy) => {
    drawPosterText(ctx, 'EDUCATION', cx, cy - 35, { font: '900 32px "Liberation Serif", serif', fill: '#191d16', strokeWidth: 0, scaleX: 0.72 });
    ctx.strokeStyle = '#191d16';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx - 22, cy + 42, 30, 0.4, Math.PI * 2 - 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 22, cy + 42, 30, Math.PI + 0.4, Math.PI - 0.4);
    ctx.stroke();
  });

  drawMiniCard(352, -140, 200, 215, PALETTE.neonPink, (cx, cy) => {
    ctx.fillStyle = PALETTE.neonCyan;
    ctx.beginPath();
    ctx.moveTo(cx - 88, cy + 12);
    ctx.lineTo(cx + 88, cy - 38);
    ctx.lineTo(cx + 88, cy + 95);
    ctx.lineTo(cx - 88, cy + 95);
    ctx.closePath();
    ctx.fill();
    drawPosterText(ctx, 'BE THE BEST', cx, cy - 58, { font: '900 28px "Liberation Sans", sans-serif', fill: '#222620', strokeWidth: 0, scaleX: 0.85 });
    ctx.fillStyle = PALETTE.neonYellow;
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - 32, cy - 26, 64, 52, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(cx - 8, cy + 26, 16, 22);
    ctx.fillRect(cx - 28, cy + 48, 56, 12);
    ctx.strokeRect(cx - 28, cy + 48, 56, 12);
    drawPosterText(ctx, '#1', cx, cy + 2, { font: '900 32px "Liberation Sans", sans-serif', fill: '#d64e58', strokeWidth: 0 });
  });

  drawMiniCard(574, -140, 200, 215, PALETTE.neonWhite, (cx, cy) => {
    ctx.fillStyle = PALETTE.neonOrange;
    ctx.beginPath();
    ctx.arc(cx, cy - 15, 72, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 72, cy + 12, 144, 22);
    drawPosterText(ctx, 'GENIUS', cx, cy - 12, { font: '900 36px "Liberation Sans", sans-serif', fill: '#fff8e8', stroke: '#c95c1e', strokeWidth: 4, scaleX: 0.9 });
    drawPosterText(ctx, '5 MINS', cx, cy + 54, { font: '900 26px "Liberation Sans", sans-serif', fill: '#c94c26', strokeWidth: 0 });
    ctx.fillStyle = '#8a3228';
    ctx.fillRect(cx - 36, cy + 76, 52, 8);
    ctx.beginPath();
    ctx.moveTo(cx + 16, cy + 68);
    ctx.lineTo(cx + 38, cy + 80);
    ctx.lineTo(cx + 16, cy + 92);
    ctx.closePath();
    ctx.fill();
  });

  // --- MAIN BRIGHT POP-ART NEON BILLBOARD BANNER STRIP ALONG ESCALATOR SIDE (y=0..185) ---
  const stripH = 185;
  ctx.fillStyle = PALETTE.neonWhite;
  ctx.fillRect(0, 0, L, stripH);

  ctx.fillStyle = PALETTE.neonYellow;
  ctx.fillRect(0, 0, 310, stripH);
  ctx.fillStyle = PALETTE.neonCyan;
  ctx.fillRect(310, 0, 290, stripH);
  drawPosterText(ctx, 'EDUCATION', 130, 34, { font: '900 28px "Liberation Sans", sans-serif', fill: '#1b2019', strokeWidth: 0 });
  ctx.fillStyle = PALETTE.neonPink;
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(185, 118, 125, 48, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.neonLime;
  ctx.beginPath();
  ctx.ellipse(185, 102, 74, 24, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, "YOU'RE BETTER", 455, 46, { font: '900 26px "Liberation Sans", sans-serif', fill: '#1b2019', strokeWidth: 0, scaleX: 0.9 });
  drawPosterText(ctx, 'THAN BOOKS!', 455, 92, { font: 'italic 900 38px "Liberation Serif", serif', fill: '#1c2426', strokeWidth: 0, scaleX: 0.85 });

  ctx.fillStyle = PALETTE.neonHotPink;
  ctx.fillRect(600, 0, 520, stripH);
  const bx = 770;
  ctx.fillStyle = PALETTE.neonOrange;
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(bx, 85, 82, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.neonLime;
  ctx.fillRect(bx - 88, 86, 176, 18);
  ctx.strokeRect(bx - 88, 86, 176, 18);
  ctx.fillStyle = '#5a3a28';
  ctx.fillRect(bx - 82, 104, 164, 24);
  ctx.strokeRect(bx - 82, 104, 164, 24);
  ctx.fillStyle = PALETTE.neonOrange;
  ctx.beginPath();
  ctx.roundRect(bx - 84, 128, 168, 28, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.neonYellow;
  ctx.beginPath();
  ctx.ellipse(985, 92, 92, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, '100%', 985, 52, { font: '900 44px "Liberation Sans", sans-serif', fill: '#6e2820', strokeWidth: 0 });
  drawPosterText(ctx, 'ROTE', 985, 96, { font: '900 42px "Liberation Sans", sans-serif', fill: '#6e2820', strokeWidth: 0 });
  drawPosterText(ctx, 'FACTS', 985, 136, { font: '900 32px "Liberation Sans", sans-serif', fill: '#6e2820', strokeWidth: 0 });

  ctx.fillStyle = PALETTE.neonCyan;
  ctx.fillRect(1120, 0, 600, stripH);
  ctx.fillStyle = PALETTE.neonYellow;
  for (let r = 0; r < 6; r++) {
    ctx.beginPath();
    ctx.moveTo(1320, 185);
    ctx.lineTo(1120 + r * 110, 0);
    ctx.lineTo(1175 + r * 110, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.translate(1285, 135);
  ctx.rotate(-0.32);
  ctx.fillStyle = PALETTE.neonBlue;
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.roundRect(-55, -80, 110, 155, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c8d2d8';
  ctx.beginPath();
  ctx.ellipse(0, -76, 54, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, 'DEBT', 0, 10, { font: '900 38px "Liberation Sans", sans-serif', fill: PALETTE.neonYellow, stroke: '#1b2028', strokeWidth: 4 });
  ctx.restore();

  drawPosterText(ctx, 'GPA 4.0★', 1530, 88, {
    font: '900 72px "Liberation Sans", sans-serif',
    fill: PALETTE.neonYellow,
    stroke: '#2b3248',
    strokeWidth: 7,
    scaleX: 0.85,
  });

  ctx.fillStyle = PALETTE.neonOrange;
  ctx.fillRect(1720, 0, 950, stripH);
  ctx.fillStyle = PALETTE.neonPurple;
  ctx.fillRect(1720, 0, 950, 32);
  ctx.fillStyle = PALETTE.neonBlue;
  ctx.fillRect(1720, stripH - 32, 950, 32);
  drawPosterText(ctx, 'GRADUATE!', 2120, 96, {
    font: '900 118px "Liberation Sans", sans-serif',
    fill: PALETTE.neonWhite,
    stroke: '#40263a',
    strokeWidth: 8,
    scaleX: 0.9,
  });

  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, L, stripH);
  ctx.fillStyle = '#475243';
  ctx.fillRect(0, stripH, L, 24);
  ctx.strokeRect(0, stripH, L, 24);

  ctx.restore();
  _escalatorCache = cv;
  return cv;
}

/**
 * 3. Build & cache Warm Mustard-Yellow Overcrowded Student-Rat Train Interior (1920x860)
 * ZERO empty yellow wall gaps — 120+ densely overlapping squished rats facing left, front, and right!
 */
function getTrainInteriorCanvas() {
  if (_interiorCache) return _interiorCache;

  const W = 1920;
  const H = 860;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  const rng = mulberry32(31415);

  const g = ctx.createLinearGradient(0, 80, 0, H);
  g.addColorStop(0, '#968f5d');
  g.addColorStop(0.5, '#b8b07b');
  g.addColorStop(1, '#68633e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const coats = ['#5b5f42', '#4c5139', '#6b6747', '#444b3c', '#746c49', '#5a4e40'];
  const ties = [PALETTE.tieCrimson, PALETTE.tieNavy, PALETTE.tieGreen, PALETTE.tieMustard, PALETTE.tiePurple];

  // 7 densely packed overlapping rows spanning y=135..660 so ZERO empty wall peeks through!
  const rows = [
    { y: 145, count: 20, scale: 1.08 },
    { y: 215, count: 20, scale: 1.15 },
    { y: 290, count: 19, scale: 1.20 },
    { y: 370, count: 19, scale: 1.24 },
    { y: 455, count: 18, scale: 1.28 },
    { y: 545, count: 18, scale: 1.32 },
    { y: 645, count: 17, scale: 1.36 },
  ];

  for (let ri = 0; ri < rows.length; ri++) {
    const row = rows[ri];
    for (let i = 0; i < row.count; i++) {
      const rx = 20 + (i / (row.count - 1)) * 1880 + (ri % 2) * 38 + (rng() - 0.5) * 42;
      const ry = row.y + (rng() - 0.5) * 26;
      const faceRoll = rng();
      const facing = faceRoll < 0.36 ? -1 : faceRoll < 0.72 ? 1 : 0;
      drawInteriorSquashedRat(ctx, rx, ry, {
        scale: row.scale * (0.9 + rng() * 0.22),
        tilt: (rng() - 0.5) * 0.52,
        facing,
        boilSeed: 100 + ri * 40 + i,
        stressed: rng() < 0.8,
        glasses: rng() < 0.34,
        coatColor: coats[Math.floor(rng() * coats.length)],
        tieColor: ties[Math.floor(rng() * ties.length)],
        mouthOpen: rng() < 0.35,
      });
    }
  }

  // Warm sickly incandescent wash + deep ceiling shadow
  const tint = ctx.createLinearGradient(0, 100, 0, 620);
  tint.addColorStop(0, 'rgba(55, 52, 20, 0.32)');
  tint.addColorStop(0.28, 'rgba(225, 214, 130, 0.16)');
  tint.addColorStop(1, 'rgba(42, 40, 18, 0.26)');
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, W, H);

  _interiorCache = cv;
  return cv;
}

/**
 * 4. Build & cache Static Weathered Khaki-Olive Train Carriage Exterior (with transparent cutouts for side windows & doorway!)
 * Exact coordinates measured by Frame Analyst 4:
 *   Roof shadow: y=0..44, Fascia: y=44..102
 *   Doorway cutout: x=638..1270, y=102..834
 *   Side windows cutout: x=0..532 & x=1380..1920, y=140..514 (r=38)
 *   5 horizontal corrugation grooves: y=580, 592, 608, 621, 634
 */
function getTrainExteriorCaches() {
  if (_trainCarCache) return { car: _trainCarCache, leftDoor: _leftDoorCache, rightDoor: _rightDoorCache };

  const W = 1920;
  const H = 850;
  const grunge = createGrungeCanvas(W, H, {
    seed: 604,
    speckleCount: 5200,
    blotchCount: 150,
    scratchCount: 130,
    darkTone: '#1b2214',
    midTone: '#494e36',
    lightTone: '#8a8966',
  });

  // --- MAIN CARRIAGE BODY ---
  const car = document.createElement('canvas');
  car.width = W;
  car.height = H;
  const ctx = car.getContext('2d');

  // Khaki-olive metal body (#797553)
  ctx.fillStyle = '#757252';
  ctx.fillRect(0, 44, W, H - 44);

  // Roofline shadow band (y=0..44) & upper fascia (y=44..102)
  ctx.fillStyle = '#2e3425';
  ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = '#64664a';
  ctx.fillRect(0, 44, W, 58);

  // Grime multiply pass on carriage body
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.55;
  ctx.drawImage(grunge, 0, 0);
  ctx.restore();

  // Heavy horizontal fascia seam + 5 lower corrugation grooves (exact Analyst 4 y-coords!)
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(W, 44);
  ctx.moveTo(0, 102);
  ctx.lineTo(W, 102);
  ctx.stroke();

  for (const gy of [580, 592, 608, 621, 634]) {
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Push-button control plates flanking doorway (x=585..619 & x=1286..1324)
  for (const [bx, by] of [[585, 450], [1286, 466]]) {
    ctx.fillStyle = '#60644a';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2.8;
    ctx.fillRect(bx, by, 36, 84);
    ctx.strokeRect(bx, by, 36, 84);
    for (const cy of [by + 24, by + 58]) {
      ctx.fillStyle = '#434836';
      ctx.beginPath();
      ctx.arc(bx + 18, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Cut out transparent openings for side windows & central doorway!
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.roundRect(-40, 140, 572, 374, 38); // Left side window (x=0..532)
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(1380, 140, 580, 374, 38); // Right side window (x=1380..1920)
  ctx.fill();
  ctx.fillRect(638, 102, 632, 748); // Center doorway opening
  ctx.restore();

  // Re-ink dark rubber gasket borders around side windows & doorway frame
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-40, 140, 572, 374, 38);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(1380, 140, 580, 374, 38);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeRect(638, 102, 632, 748);

  // --- INDIVIDUAL SLIDING PLUG DOORS (Left & Right, darker olive #4f5339 with heavy top/seam soot!) ---
  const buildDoor = (isLeft) => {
    const dw = 324;
    const dh = 736;
    const dc = document.createElement('canvas');
    dc.width = dw;
    dc.height = dh;
    const dctx = dc.getContext('2d');

    dctx.fillStyle = PALETTE.doorMetalMid;
    dctx.fillRect(0, 0, dw, dh);

    // Top-edge & center-seam charcoal soot gradient (exact Analyst 4 grime recipe!)
    const topSoot = dctx.createLinearGradient(0, 0, 0, 130);
    topSoot.addColorStop(0, 'rgba(26, 33, 18, 0.72)');
    topSoot.addColorStop(1, 'rgba(26, 33, 18, 0)');
    dctx.fillStyle = topSoot;
    dctx.fillRect(0, 0, dw, 130);

    const seamX = isLeft ? dw : 0;
    const seamSoot = dctx.createLinearGradient(seamX, 0, isLeft ? dw - 75 : 75, 0);
    seamSoot.addColorStop(0, 'rgba(22, 28, 16, 0.58)');
    seamSoot.addColorStop(1, 'rgba(22, 28, 16, 0)');
    dctx.fillStyle = seamSoot;
    dctx.fillRect(0, 0, dw, dh);

    // Grime speckle & drip texture
    dctx.save();
    dctx.globalCompositeOperation = 'multiply';
    dctx.globalAlpha = 0.52;
    dctx.drawImage(grunge, isLeft ? 636 : 960, 102, dw, dh, 0, 0, dw, dh);
    dctx.restore();

    // 5 matching horizontal corrugation grooves on door (offset from y=102!)
    for (const gy of [580, 592, 608, 621, 634]) {
      dctx.strokeStyle = PALETTE.inkDark;
      dctx.lineWidth = 2.6;
      dctx.beginPath();
      dctx.moveTo(0, gy - 102);
      dctx.lineTo(dw, gy - 102);
      dctx.stroke();
    }

    // Cut out transparent rounded door window (232x326, r=26)
    const wx = isLeft ? 43 : 50;
    const wy = 64;
    const ww = 232;
    const wh = 326;
    dctx.save();
    dctx.globalCompositeOperation = 'destination-out';
    dctx.fillStyle = '#000';
    dctx.beginPath();
    dctx.roundRect(wx, wy, ww, wh, 26);
    dctx.fill();
    dctx.restore();

    // Double-inked rubber gasket frame around door window + outer steel door frame
    dctx.strokeStyle = PALETTE.inkDark;
    dctx.lineWidth = 8;
    dctx.beginPath();
    dctx.roundRect(wx, wy, ww, wh, 26);
    dctx.stroke();
    dctx.lineWidth = 5;
    dctx.strokeRect(2, 2, dw - 4, dh - 4);

    // Thick rubber gasket strip on meeting edge
    dctx.fillStyle = '#252b1f';
    dctx.fillRect(isLeft ? dw - 8 : 0, 0, 8, dh);

    return dc;
  };

  _trainCarCache = car;
  _leftDoorCache = buildDoor(true);
  _rightDoorCache = buildDoor(false);
  return { car: _trainCarCache, leftDoor: _leftDoorCache, rightDoor: _rightDoorCache };
}

/**
 * Compute exact train horizontal position & velocity across Shot 2 (F0781–F1085)
 * matching Analyst 4's exact arrival deceleration (stops F0803) and departure acceleration (starts F0999)!
 */
export function getShot2TrainKinematics(frameNum) {
  if (frameNum < 803) {
    const t = clamp((frameNum - 781) / 22, 0, 1);
    const remain = 1920 * Math.pow(1 - t, 1.72);
    const prevT = clamp((frameNum - 782) / 22, 0, 1);
    const prevRemain = 1920 * Math.pow(1 - prevT, 1.72);
    return {
      visible: true,
      x: -remain,
      vx: Math.max(0, prevRemain - remain),
      doorOpenFrac: 0,
      hasTail: false,
      rearEdgeX: -9999,
    };
  }

  if (frameNum <= 998) {
    let doorOpenFrac = 0;
    if (frameNum >= 809 && frameNum <= 820) {
      doorOpenFrac = smoothstep(808, 820, frameNum);
    } else if (frameNum > 820 && frameNum <= 978) {
      doorOpenFrac = 1.0;
    } else if (frameNum >= 979 && frameNum <= 987) {
      doorOpenFrac = clamp(1 - (frameNum - 978) / 9, 0, 1);
    }
    return {
      visible: true,
      x: 0,
      vx: 0,
      doorOpenFrac,
      hasTail: frameNum >= 965,
      rearEdgeX: -9999,
    };
  }

  // Exact Analyst 5 departure velocity integration:
  // F0999 (4 px/f) -> F1009 (69 px/f) -> F1025 (125 px/f) -> F1050 (169 px/f) -> F1072+ (188 px/f cruise)
  // Rear edge of coupled multi-car train sweeps across x=0 (F1075) -> x=1920 (F1084), 100% clear on F1085!
  let cumX = 0;
  let vx = 0;
  for (let f = 999; f <= frameNum; f++) {
    const dt = f - 998;
    vx = 188 * (1 - Math.exp(-dt / 21.5));
    cumX += vx;
  }
  // Calibrate total coupled train length behind car 0 so rear edge enters x=0 exactly on F1075!
  // Compute cumX at F1074.5 (~9840 px) -> rearEdgeX = cumX - 9840!
  let cumAt1074 = 0;
  for (let f = 999; f <= 1074; f++) {
    cumAt1074 += 188 * (1 - Math.exp(-(f - 998) / 21.5));
  }
  const rearEdgeX = cumX - cumAt1074;

  return {
    visible: frameNum <= 1084,
    x: cumX,
    vx,
    doorOpenFrac: 0,
    hasTail: true,
    rearEdgeX,
  };
}

/**
 * Draw the pinched ringed tail clamped in the closing center door seam (F0965–F1018)!
 */
function drawPinchedTail(ctx, seamX, seamY, frameNum, trainVx) {
  ctx.save();
  let p0, p1, p2, p3;
  if (frameNum < 984) {
    const t = clamp((frameNum - 965) / 18, 0, 1);
    p0 = [lerp(seamX - 60, seamX, t), seamY + 12];
    p1 = [p0[0] - 85, seamY - 115];
    p2 = [p0[0] - 185, seamY - 140];
    p3 = [p0[0] - 295, seamY - 65];
  } else if (frameNum <= 998) {
    const droop = smoothstep(988, 996, frameNum);
    p0 = [seamX, seamY];
    p1 = [seamX - 95, lerp(seamY - 105, seamY - 15, droop)];
    p2 = [seamX - 210, lerp(seamY - 120, seamY + 18, droop)];
    p3 = [seamX - 340, lerp(seamY - 185, seamY - 125, droop)];
  } else {
    const whip = clamp(trainVx / 55, 0, 1);
    const flutter = Math.sin(frameNum * 1.4) * 12 * whip;
    p0 = [seamX, seamY];
    p1 = [seamX - 115, seamY - 8 + flutter * 0.4];
    p2 = [seamX - 245, seamY + 4 - flutter * 0.7];
    p3 = [seamX - 390, seamY - 12 + flutter];
  }

  const steps = 20;
  const top = [];
  const bot = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
    const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
    const w = 13 * Math.pow(1 - t, 1.25) + 1.5;
    top.push([x, y - w]);
    bot.push([x, y + w]);
  }
  const poly = [...top, ...bot.slice().reverse()];
  ctx.beginPath();
  ctx.moveTo(poly[0][0], poly[0][1]);
  for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
  ctx.closePath();
  ctx.fillStyle = '#b6a885';
  ctx.fill();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.55;
  for (let i = 1; i < steps; i++) {
    ctx.beginPath();
    ctx.moveTo(top[i][0], top[i][1]);
    ctx.lineTo(bot[i][0], bot[i][1]);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Render the train layer (interior + doorway gag + exterior + sliding doors + pinched tail)
 * onto an offscreen canvas with velocity-proportional 1D HORIZONTAL MOTION BLUR (kernel ≈ 0.52 * vx)!
 */
function renderTrainLayer(ctx, frameNum, kin) {
  const { car, leftDoor, rightDoor } = getTrainExteriorCaches();
  const interior = getTrainInteriorCanvas();
  const boil = boilIndexOn2s(frameNum);

  if (!_blurScratch) {
    _blurScratch = document.createElement('canvas');
    _blurScratch.width = 1920;
    _blurScratch.height = 860;
  }
  const tctx = _blurScratch.getContext('2d');
  tctx.clearRect(0, 0, 1920, 860);

  const drawSingleCarAt = (carX, isHeroCar) => {
    if (carX > 1960 || carX < -1960) return;
    tctx.save();
    tctx.translate(carX, 0);

    const swayY = Math.sin(frameNum * 0.14) * 1.5;
    tctx.drawImage(interior, 0, swayY);

    if (isHeroCar && frameNum >= 835 && frameNum <= 978) {
      if (frameNum <= 939) {
        let state = 'squeeze';
        let stT = 0;
        let ex = 885;
        let ey = 465;
        let sc = 1.32;

        if (frameNum < 863) {
          state = 'squeeze';
          stT = (frameNum - 835) / 28;
          ex = lerp(920, 872, stT);
          ey = lerp(495, 455, stT);
        } else if (frameNum < 905) {
          state = 'scream';
          stT = (frameNum - 863) / 42;
          ex = 870 + Math.sin(frameNum * 2.2) * 5;
          ey = 452 + Math.cos(frameNum * 1.9) * 4;
        } else if (frameNum <= 911) {
          state = 'tumble';
          stT = (frameNum - 905) / 6;
          ex = lerp(870, 720, stT);
          ey = lerp(452, 620, stT) - Math.sin(stT * Math.PI) * 140;
          sc = lerp(1.32, 1.42, stT);
          // Flying olive-brown satchel/briefcase popping loose right behind him (Analyst 4!)
          tctx.save();
          tctx.translate(lerp(945, 1020, stT), lerp(480, 560, stT) - Math.sin(stT * Math.PI) * 75);
          tctx.rotate(stT * 2.2);
          tctx.fillStyle = '#5c543e';
          tctx.strokeStyle = PALETTE.inkDark;
          tctx.lineWidth = 3;
          tctx.fillRect(-42, -30, 84, 60);
          tctx.strokeRect(-42, -30, 84, 60);
          tctx.restore();
        } else if (frameNum <= 924) {
          state = 'dazed';
          stT = (frameNum - 912) / 12;
          ex = 720;
          ey = lerp(635, 610, smoothstep(0, 1, stT));
          sc = 1.38;
        } else {
          state = 'dazed';
          stT = (frameNum - 925) / 14;
          ex = lerp(720, 200, stT);
          ey = 605 + Math.abs(Math.sin(stT * Math.PI * 5)) * 18;
          sc = 1.35;
        }

        drawCorkPopStudentRat(tctx, ex, ey, { scale: sc, state, t: stT, boilSeed: frameNum });
      }

      if (frameNum >= 931) {
        const bt = clamp((frameNum - 931) / 36, 0, 1);
        const bx = lerp(695, 920, smoothstep(0, 1, bt));
        const by = lerp(690, 505, smoothstep(0, 1, bt));
        drawBipedBackView(tctx, bx, by, {
          scale: lerp(1.08, 0.96, bt),
          coatColor: '#667154',
          furColor: '#bfb88e',
          backpackColor: '#5c4d3a',
          turnDir: lerp(0.55, 0.0, bt),
          boilSeed: 930 + boil,
          detail: 0.85,
        });
      }
    }

    tctx.drawImage(car, 0, 0);

    const slideL = isHeroCar ? -322 * kin.doorOpenFrac : 0;
    const slideR = isHeroCar ? 308 * kin.doorOpenFrac : 0;
    tctx.drawImage(leftDoor, 636 + slideL, 102);
    tctx.drawImage(rightDoor, 962 + slideR, 102);

    if (isHeroCar && kin.hasTail) {
      drawPinchedTail(tctx, 960, 635, frameNum, kin.vx);
    }

    tctx.restore();
  };

  if (frameNum <= 998) {
    drawSingleCarAt(kin.x, true);
  } else {
    // Seamless coupled 7-car departure train! Car 0 has the pinched tail, cars 1..6 follow cleanly!
    for (let c = 0; c < 7; c++) {
      const cx = kin.x - c * 1920;
      if (cx + 1920 > Math.max(0, kin.rearEdgeX) && cx < 1920) {
        drawSingleCarAt(cx, c === 0);
      }
    }
    if (kin.rearEdgeX > 0) {
      tctx.clearRect(0, 0, kin.rearEdgeX, 860);
    }
  }

  // Velocity-proportional 1D HORIZONTAL MOTION BLUR (100% opaque base + symmetric directional smear!)
  const blurSamples = kin.vx > 10 ? Math.min(13, Math.max(3, Math.round(kin.vx / 14))) : 1;
  if (blurSamples === 1) {
    ctx.drawImage(_blurScratch, 0, 0);
  } else {
    const span = kin.vx * 0.56;
    ctx.save();
    // Solid opaque center pass guarantees ZERO ghosting of opposite wall through solid train body!
    ctx.globalAlpha = 1.0;
    ctx.drawImage(_blurScratch, 0, 0);
    // Layer progressive symmetric horizontal smear passes on top
    const half = Math.floor(blurSamples / 2);
    for (let i = 1; i <= half; i++) {
      const off = (i / half) * (span * 0.5);
      const a = 0.36 * (1 - (i - 1) / (half + 1));
      ctx.globalAlpha = a;
      ctx.drawImage(_blurScratch, -off, 0);
      ctx.drawImage(_blurScratch, off, 0);
    }
    ctx.restore();
  }
}

/**
 * Pre-render the 2 extreme-foreground Gaussian DoF blurred framing silhouette groups
 * (matching Analyst 4's exact σ=6px bottom-left & σ=3px bottom-right/edges layout!)
 */
function getForegroundBlurredSilhouettes() {
  if (_fgBlurCanvasL && _fgBlurCanvasR) return { left: _fgBlurCanvasL, right: _fgBlurCanvasR };

  // Heavy σ=6px closest bottom-left head & ears (x=80..580, y=855..1080)
  const cL = document.createElement('canvas');
  cL.width = 720;
  cL.height = 420;
  const ctxL = cL.getContext('2d');
  ctxL.filter = 'blur(7px)';
  drawBipedBackView(ctxL, 330, 265, {
    scale: 2.05,
    coatColor: '#1a2219',
    furColor: '#4a5248',
    isBlurredFg: true,
  });
  ctxL.filter = 'blur(3.5px)';
  drawBipedBackView(ctxL, 40, 145, {
    scale: 1.55,
    coatColor: '#1d261c',
    furColor: '#4c544b',
    turnDir: 0.75,
    isBlurredFg: true,
  });
  _fgBlurCanvasL = cL;

  // Medium-heavy σ=3.5px bottom-right head & far-right edge silhouette
  const cR = document.createElement('canvas');
  cR.width = 760;
  cR.height = 560;
  const ctxR = cR.getContext('2d');
  ctxR.filter = 'blur(4.5px)';
  drawBipedBackView(ctxR, 340, 415, {
    scale: 1.92,
    coatColor: '#172017',
    furColor: '#4d544a',
    isBlurredFg: true,
  });
  ctxR.filter = 'blur(3px)';
  drawBipedBackView(ctxR, 675, 210, {
    scale: 1.65,
    coatColor: '#1a231a',
    furColor: '#42493f',
    turnDir: -0.65,
    isBlurredFg: true,
  });
  _fgBlurCanvasR = cR;

  return { left: _fgBlurCanvasL, right: _fgBlurCanvasR };
}

/**
 * Draw the crisp midground waiting student-rat crowd (viewed from behind, cold olive-gray palette!).
 */
function drawWaitingCrowdMidground(ctx, frameNum, craneY) {
  const boil = boilIndexOn2s(frameNum);
  ctx.save();
  // Waiting crowd sits closer to camera -> scrolls DOWN slightly faster than distant opposite wall on crane-up pan!
  ctx.translate(0, craneY * 1.32);

  // Back row of midground waiting student-rats (smaller, closer to platform edge)
  const backRow = [
    { x: 140, y: 635, s: 0.92, coat: '#4b554c', fur: '#7c8178', turn: 0.75, glasses: true },
    { x: 350, y: 610, s: 0.96, coat: '#38453c', fur: '#757970', turn: 0.85, pack: '#495443' },
    { x: 525, y: 585, s: 0.94, coat: '#42524a', fur: '#797e74', turn: 0.72, pack: '#5a5846' },
    { x: 675, y: 695, s: 1.02, coat: '#4c524a', fur: '#74786f', turn: -0.35, pack: '#4b5244' },
    { x: 1365, y: 660, s: 1.05, coat: PALETTE.cardiganBurgundy, fur: '#84877e', turn: -0.78, phone: true },
    { x: 1620, y: 575, s: 0.98, coat: '#545c4f', fur: '#7a7f76', turn: -0.82, glasses: true },
    { x: 1835, y: 615, s: 0.98, coat: '#464d44', fur: '#7d8178', turn: -0.75, pack: '#454e3e' },
  ];

  for (let i = 0; i < backRow.length; i++) {
    const r = backRow[i];
    const driftX = Math.sin(frameNum * 0.028 + i * 1.7) * 5;
    const breathe = Math.sin(frameNum * 0.07 + i * 2.1) * 2.2;
    drawBipedBackView(ctx, r.x + driftX, r.y, {
      scale: r.s,
      coatColor: r.coat,
      furColor: r.fur,
      backpackColor: r.pack || null,
      turnDir: r.turn,
      holdPhone: !!r.phone,
      glasses: !!r.glasses,
      boilSeed: 300 + i * 17 + boil,
      detail: 0.78,
      breathe,
    });
  }

  // Front midground hero waiting student-rats (exact iconic silhouettes of F0865 & F1120!)
  // Center hero dark-coat rat performs the exact head-turn RIGHT reaction at F0929-F0950!
  let centerTurn = 0;
  if (frameNum >= 929 && frameNum <= 932) centerTurn = smoothstep(929, 932, frameNum) * 0.85;
  else if (frameNum > 932 && frameNum <= 947) centerTurn = 0.85;
  else if (frameNum > 947 && frameNum <= 952) centerTurn = (1 - smoothstep(947, 952, frameNum)) * 0.85;
  // Also subtle curious head-turn right during title reveal (F1110-F1145)!
  if (frameNum >= 1105 && frameNum <= 1165) {
    centerTurn = smoothstep(1105, 1116, frameNum) * 0.72;
  }

  const frontRow = [
    { x: 215, y: 805, s: 1.24, coat: '#383e31', fur: '#6d7269', turn: 0.48, scarf: '#6b7042', pack: '#3f4738' },
    { x: 525, y: 840, s: 1.38, coat: '#353e31', fur: '#666b62', turn: -0.05, scarf: '#58613b', pack: '#454d3c' },
    { x: 945, y: 865, s: 1.48, coat: '#18211b', fur: '#5e635a', turn: centerTurn, pack: '#252e27' },
    { x: 1185, y: 895, s: 1.18, coat: '#3c423b', fur: '#7b8077', turn: -0.65, pack: '#494e45' },
    { x: 1585, y: 810, s: 1.38, coat: '#3d4234', fur: '#696e65', turn: -0.78, pack: '#4f5440', glasses: true },
  ];

  for (let i = 0; i < frontRow.length; i++) {
    const r = frontRow[i];
    const driftX = Math.sin(frameNum * 0.022 + i * 2.3) * 4;
    const breathe = Math.sin(frameNum * 0.065 + i * 1.4) * 2.5;
    drawBipedBackView(ctx, r.x + driftX, r.y, {
      scale: r.s,
      coatColor: r.coat,
      furColor: r.fur,
      scarfColor: r.scarf || null,
      backpackColor: r.pack || null,
      turnDir: r.turn,
      glasses: !!r.glasses,
      boilSeed: 500 + i * 23 + boil,
      detail: 0.95,
      breathe,
    });
  }

  ctx.restore();
}

/**
 * Master Shot 2 Frame Renderer (F0781–F1232, 32.50s–51.33s).
 */
export function renderShot2(ctx, frameNum) {
  // Exact 44-frame crane-up ease-in (F1157-F1200) -> 6.1 px/f terminal wall cruise (F1200-F1232)!
  // Normalized base crane unit wallShift = 353px at F1231 (370px at F1232), multiplied by exact parallax ratios:
  //   Opposite Wall = 1.00x, Back Crowd = 1.80x, Hanging LED Signs = 2.10x,
  //   Diagonal Neon Escalator = 2.54x, Front/FG Crowd = 2.60x (clears bottom edge ~F1221)!
  let wallShift = 0;
  if (frameNum >= 1157) {
    const dt = frameNum - 1156;
    if (dt <= 44) {
      // Smooth quadratic ease-in from 0 -> 6.1 px/f over 44 frames (integral ≈ 134px at F1200)
      wallShift = (6.1 / 88) * dt * dt;
    } else {
      // Constant terminal cruise 6.1 px/f from F1200..F1232
      wallShift = (6.1 / 88) * 44 * 44 + (dt - 44) * 6.1;
    }
  }

  // 1. Background: Opposite Institutional Station Wall (1.00x parallax!)
  const oppWall = getOppositeWallCanvas();
  ctx.drawImage(oppWall, 0, -240 + wallShift * 1.0);

  // 2. Opposite-Wall Glowing Amber LED Title "EDUCATION" (locked 1.00x to opposite wall!)
  drawOppositeWallLedTitle(ctx, 971, 357 + wallShift * 1.0, frameNum);

  // 3. Overcrowded Exam Train (arrives F0781-F0803, doors open F0809-F0820, comedy gag F0835-F0978,
  //    doors slam pinching tail F0979-F0987, departs with horizontal motion blur F0999-F1084, 100% clear F1085!)
  const kin = getShot2TrainKinematics(frameNum);
  if (kin.visible) {
    renderTrainLayer(ctx, frameNum, kin);
  }

  // 4. Waiting Platform Student-Rat Crowd (1.80x back row -> 2.40x front row parallax!)
  drawWaitingCrowdMidground(ctx, frameNum, wallShift * 1.68);

  // 5. Dual Angled Overhead Corner LED Marquee Signs (2.10x parallax, synced scrolling!)
  const marqueeScrollPx = frameNum >= 819 ? (frameNum - 819) * 3.1 : 0;
  const signYShift = wallShift * 2.1;
  drawHangingLedSign(ctx, 22, 58 + signYShift, {
    w: 390,
    h: 146,
    topText: 'EXAM IN 3 mins',
    scrollText: 'calling at Memorize, Test, Memorize, Test, Memorize & Obey   ',
    scrollOffsetPx: marqueeScrollPx,
    skewY: -0.34,
    scaleX: 0.56,
    hangHeight: 90,
  });
  drawHangingLedSign(ctx, 1680, -14 + signYShift, {
    w: 390,
    h: 146,
    topText: 'EXAM IN 3 mins',
    scrollText: 'calling at Memorize, Test, Memorize, Test, Memorize & Obey   ',
    scrollOffsetPx: marqueeScrollPx,
    skewY: 0.34,
    scaleX: 0.56,
    hangHeight: 90,
  });

  // 6. Diagonal Pastel-Neon Pop-Art Escalator & Education-Industry Billboards (2.54x parallax, enters (0,0) ~F1159!)
  if (frameNum >= 1158) {
    const esc = getNeonEscalatorCanvas();
    // Calibrated so top-left corner enters around F1159-F1165 and sweeps diagonally across upper-mid frame by F1232!
    const escY = -980 + wallShift * 2.54;
    ctx.drawImage(esc, -110, escY);
  }

  // 7. Extreme Foreground Gaussian DoF Blurred Silhouettes (2.62x parallax, exits bottom ~F1221!)
  if (wallShift < 260) {
    const fg = getForegroundBlurredSilhouettes();
    const fgShiftY = wallShift * 2.62;
    const bobL = (frameNum >= 877 && frameNum <= 899) ? Math.sin((frameNum - 877) * 0.45) * 14 : 0;
    const bobR = (frameNum >= 860 && frameNum <= 885) ? Math.sin((frameNum - 860) * 0.45) * 10 : 0;
    ctx.drawImage(fg.left, -30, 680 + fgShiftY + bobL);
    ctx.drawImage(fg.right, 1185, 535 + fgShiftY + bobR);
  }
}
