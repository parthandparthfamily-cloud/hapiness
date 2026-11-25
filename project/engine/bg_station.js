// Procedural Shot 1 Institutional School Exam Station & Oncoming Exam Train
// Faithfully recreates the murky fluorescent olive-green arched London-tube atmosphere of F0655-F0780
// reimagined as an oppressive institutional Exam Station ("OBEY", "STUDY", "GRADE A+", "BRAIN HAPPY",
// "EXAM HALL" oncoming red train with bespectacled Headmaster Rat driver!).

import { clamp, lerp, mulberry32 } from './prng.js';
import { PALETTE } from './palette.js';
import {
  drawInkPolyline,
  sampleClosedSpline,
  createGrungeCanvas,
  drawInkSplatter,
  drawPosterText,
} from './ink.js';

let _stationCache = null;
let _grimeOverlay = null;

/**
 * Draw a manic 1930s Fleischer / rubber-hose grinning cartoon rat mascot (used on posters!).
 */
export function drawFleischerSmileyRat(ctx, cx, cy, r, opts = {}) {
  const { withGradCap = true, yellowStyle = true, seed = 101 } = opts;
  ctx.save();
  ctx.translate(cx, cy);

  // Big cartoon round mouse/rat ears
  for (const side of [-1, 1]) {
    ctx.fillStyle = yellowStyle ? '#b49e8a' : '#78886e';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = r * 0.06;
    ctx.beginPath();
    ctx.ellipse(side * r * 0.68, -r * 0.62, r * 0.36, r * 0.42, side * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = yellowStyle ? '#8f7968' : '#586650';
    ctx.beginPath();
    ctx.ellipse(side * r * 0.65, -r * 0.6, r * 0.2, r * 0.24, side * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Oval cartoon head
  ctx.fillStyle = yellowStyle ? '#dfd062' : '#7b8c72';
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = r * 0.065;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.68, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tall vintage Fleischer pie-eyes!
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.inkDark;
    ctx.beginPath();
    ctx.ellipse(side * r * 0.22, -r * 0.24, r * 0.13, r * 0.30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pie-cut notch
    ctx.fillStyle = yellowStyle ? '#dfd062' : '#7b8c72';
    ctx.beginPath();
    ctx.moveTo(side * r * 0.22, -r * 0.24);
    ctx.lineTo(side * r * 0.22 + r * 0.16, -r * 0.36);
    ctx.lineTo(side * r * 0.22 + r * 0.16, -r * 0.14);
    ctx.closePath();
    ctx.fill();
  }

  // Huge manic grinning mouth + prominent buck teeth
  ctx.fillStyle = '#181a14';
  ctx.beginPath();
  ctx.arc(0, r * 0.14, r * 0.42, 0.1, Math.PI - 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = r * 0.05;
  ctx.stroke();

  // White buck teeth
  ctx.fillStyle = '#f2eed8';
  ctx.fillRect(-r * 0.16, r * 0.16, r * 0.15, r * 0.22);
  ctx.fillRect(r * 0.01, r * 0.16, r * 0.15, r * 0.22);
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = r * 0.04;
  ctx.strokeRect(-r * 0.16, r * 0.16, r * 0.15, r * 0.22);
  ctx.strokeRect(r * 0.01, r * 0.16, r * 0.15, r * 0.22);

  // Tiny graduation mortarboard cap perched jauntily on top!
  if (withGradCap) {
    ctx.save();
    ctx.translate(0, -r * 0.85);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#252923';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = r * 0.05;
    // Diamond top
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.28);
    ctx.lineTo(r * 0.65, -r * 0.04);
    ctx.lineTo(0, r * 0.18);
    ctx.lineTo(-r * 0.65, -r * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tassel
    ctx.strokeStyle = '#e5c245';
    ctx.lineWidth = r * 0.055;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.04);
    ctx.lineTo(r * 0.56, r * 0.05);
    ctx.lineTo(r * 0.58, r * 0.34);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Build & cache the full 3840x1080 panning Institutional Exam Station panorama.
 * Left half (x = 0..1920): Murky approach corridor wall, vertical conduit, stenciled "EXAM", arched brick portal.
 * Right half (x = 1920..3840): Exact 1920x1080 locked Exam Station 1-point perspective composition!
 */
export function getExamStationPanorama() {
  if (_stationCache) return _stationCache;

  const W = 3840;
  const H = 1080;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  const rng = mulberry32(4041);

  // Base murky fluorescent subway-olive fill
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, PALETTE.tunnelArchLight);
  bgGrad.addColorStop(0.42, PALETTE.tunnelArchMid);
  bgGrad.addColorStop(1, PALETTE.concreteDark);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // =========================================================================
  // LEFT CORRIDOR EXTENSION (x = 0..1920) — pans past during F0655–F0715
  // =========================================================================
  // Grimy weathered corridor wall & brick bands
  ctx.fillStyle = '#475c3c';
  ctx.fillRect(0, 0, 1920, H);
  ctx.strokeStyle = '#24321e';
  ctx.lineWidth = 2;
  for (let row = 0; row < 28; row++) {
    const ry = row * 38;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(1920, ry);
    ctx.stroke();
    const off = (row % 2) * 44;
    for (let col = 0; col < 24; col++) {
      const rx = col * 88 + off;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx, ry + 38);
      ctx.stroke();
    }
  }

  // Deep shadowy background crowd corridor opening (upper-left)
  ctx.fillStyle = '#263421';
  ctx.fillRect(100, 120, 620, 460);

  // Vertical dark-green utility conduit & concrete pillar (around x = 860, enters ~F0671)
  ctx.fillStyle = '#3c4d33';
  ctx.fillRect(830, 0, 82, H);
  drawInkPolyline(ctx, [[830, 0], [830, H]], { width: 4, seed: 12 });
  drawInkPolyline(ctx, [[912, 0], [912, H]], { width: 4, seed: 14 });
  // Vertical conduit pipe strapped to pillar
  ctx.fillStyle = '#2c3925';
  ctx.fillRect(855, 0, 24, H);
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(855, 0, 24, H);

  // Large weathered stenciled concrete wall lettering "EXAM" (enters ~F0672!)
  ctx.save();
  ctx.globalAlpha = 0.55;
  drawPosterText(ctx, 'EXAM', 1120, 235, {
    font: '900 185px "Liberation Sans", sans-serif',
    fill: '#2c3d24',
    stroke: '#1d2818',
    strokeWidth: 3,
    scaleX: 0.78,
  });
  ctx.restore();

  // Brick-trimmed arched subway entrance portal (x = 1360..1870, enters ~F0678)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(1380, H);
  ctx.lineTo(1380, 410);
  ctx.arc(1635, 410, 255, Math.PI, 0, false);
  ctx.lineTo(1890, H);
  ctx.closePath();
  ctx.fillStyle = '#1b2618';
  ctx.fill();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#485c3c';
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.stroke();

  // Coral-red & mint "STUDY" poster mounted inside curved entrance arch (enters ~F0683)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(1485, 290, 295, 190, 22);
  ctx.fillStyle = PALETTE.posterRed;
  ctx.fill();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  drawPosterText(ctx, 'STUDY', 1632, 375, {
    font: '900 84px "Liberation Sans", sans-serif',
    fill: '#a6ccb5',
    stroke: PALETTE.inkDark,
    strokeWidth: 5,
    scaleX: 0.85,
  });
  ctx.restore();

  // Rounded-square yellow-green "X" sign above entrance arch shoulder
  ctx.fillStyle = '#8b9952';
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(1410, 128, 72, 72, 10);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, 'X', 1446, 166, { font: '900 54px "Liberation Sans", sans-serif', fill: '#1a2216', strokeWidth: 0 });
  ctx.restore();

  // =========================================================================
  // RIGHT HALF (x = 1920..3840) — EXACT 1920x1080 LOCKED EXAM STATION SHOT!
  // =========================================================================
  const ox = 1920;
  // 1-point perspective vanishing point matching frame_0730.png (x = 72% W, y = 44% H)
  const vpX = ox + 1375;
  const vpY = 470;

  // 1. Curved vaulted arched tunnel ceiling & ribbed masonry rings!
  const archGrad = ctx.createRadialGradient(vpX, vpY, 90, vpX, vpY, 1550);
  archGrad.addColorStop(0, '#131b12');
  archGrad.addColorStop(0.14, '#2d4024');
  archGrad.addColorStop(0.45, '#587549');
  archGrad.addColorStop(0.85, '#6b8858');
  archGrad.addColorStop(1, '#4b633d');
  ctx.fillStyle = archGrad;
  ctx.fillRect(ox, 0, 1920, H);

  // Curved tunnel arch ribs radiating around vanishing point
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, 0, 1920, H);
  ctx.clip();

  const ringRadii = [125, 165, 220, 295, 395, 530, 710, 950, 1260, 1650];
  for (let ri = 0; ri < ringRadii.length; ri++) {
    const r = ringRadii[ri];
    ctx.strokeStyle = ri < 3 ? '#1c2818' : '#2a3a22';
    ctx.lineWidth = ri > 5 ? 3.5 : 2.2;
    ctx.beginPath();
    ctx.ellipse(vpX, vpY + r * 0.08, r * 0.92, r * 0.72, 0, Math.PI * 0.92, Math.PI * 2.08);
    ctx.stroke();
  }

  // Radial longitudinal brick/tile lines converging into tunnel mouth
  for (let a = 0; a <= 18; a++) {
    const ang = lerp(Math.PI * 1.02, Math.PI * 1.98, a / 18);
    const x1 = vpX + Math.cos(ang) * 115;
    const y1 = vpY + Math.sin(ang) * 90;
    const x2 = vpX + Math.cos(ang) * 1850;
    const y2 = vpY + Math.sin(ang) * 1400;
    ctx.strokeStyle = '#2b3b23';
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Individual brick courses along left curved brick wall (exact frame_0730.png detail!)
  ctx.strokeStyle = '#273820';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 12; row++) {
    const yL = 12 + row * 34;
    const yR = lerp(vpY - 260, vpY - 40, row / 12);
    ctx.beginPath();
    ctx.moveTo(ox, yL);
    ctx.lineTo(ox + 920, yR);
    ctx.stroke();
    for (let col = 0; col < 14; col++) {
      const t = (col + (row % 2) * 0.5) / 14;
      const bx = lerp(ox, ox + 920, t);
      const by = lerp(yL, yR, t);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by + lerp(32, 16, t));
      ctx.stroke();
    }
  }

  // Overhead central metal conduit bundle running down tunnel crown into vanishing point
  ctx.fillStyle = '#404c3b';
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ox + 1312, 0);
  ctx.lineTo(ox + 1364, 0);
  ctx.lineTo(vpX + 8, vpY - 120);
  ctx.lineTo(vpX - 8, vpY - 120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Concrete Platform (left side) + Recessed Dark Track Pit & Twin Steel Rails (right side)!
  // Platform floor polygon
  const platPts = [
    [ox, H],
    [ox, 740],
    [vpX - 115, vpY + 55],
    [vpX - 85, vpY + 55],
    [ox + 940, H],
  ];
  ctx.beginPath();
  ctx.moveTo(platPts[0][0], platPts[0][1]);
  for (let i = 1; i < platPts.length; i++) ctx.lineTo(platPts[i][0], platPts[i][1]);
  ctx.closePath();
  const gPlat = ctx.createLinearGradient(ox, 600, ox + 950, H);
  gPlat.addColorStop(0, '#5a6652');
  gPlat.addColorStop(1, '#77826c');
  ctx.fillStyle = gPlat;
  ctx.fill();
  drawInkPolyline(ctx, [[vpX - 85, vpY + 55], [ox + 940, H]], { width: 4.5, seed: 301 });

  // Vertical concrete platform curb edge drop-off
  const curbPts = [
    [vpX - 85, vpY + 55],
    [ox + 940, H],
    [ox + 1060, H],
    [vpX - 75, vpY + 95],
  ];
  ctx.beginPath();
  ctx.moveTo(curbPts[0][0], curbPts[0][1]);
  for (let i = 1; i < curbPts.length; i++) ctx.lineTo(curbPts[i][0], curbPts[i][1]);
  ctx.closePath();
  ctx.fillStyle = '#394533';
  ctx.fill();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Recessed dark track pit floor
  const pitPts = [
    [vpX - 75, vpY + 95],
    [ox + 1060, H],
    [ox + 1920, H],
    [ox + 1920, 620],
    [vpX + 105, vpY + 60],
  ];
  ctx.beginPath();
  ctx.moveTo(pitPts[0][0], pitPts[0][1]);
  for (let i = 1; i < pitPts.length; i++) ctx.lineTo(pitPts[i][0], pitPts[i][1]);
  ctx.closePath();
  const gPit = ctx.createLinearGradient(vpX, vpY + 60, vpX, H);
  gPit.addColorStop(0, '#121911');
  gPit.addColorStop(0.5, '#253123');
  gPit.addColorStop(1, '#313f2e');
  ctx.fillStyle = gPit;
  ctx.fill();

  // Perspective crossties / sleepers along track pit
  for (let sl = 0; sl < 22; sl++) {
    const t = Math.pow(sl / 21, 2.2);
    const sy = lerp(vpY + 78, H + 40, t);
    const lx = lerp(vpX - 72, ox + 1065, t);
    const rx = lerp(vpX + 98, ox + 1950, t);
    ctx.strokeStyle = '#182117';
    ctx.lineWidth = lerp(2, 14, t);
    ctx.beginPath();
    ctx.moveTo(lx, sy);
    ctx.lineTo(rx, sy);
    ctx.stroke();
  }

  // Twin perspective steel rails + 3rd electric rail gleaming faintly!
  const rails = [
    { topX: vpX - 42, botX: ox + 1255, wTop: 2, wBot: 16 },
    { topX: vpX - 6, botX: ox + 1485, wTop: 2, wBot: 13 },
    { topX: vpX + 46, botX: ox + 1785, wTop: 2, wBot: 18 },
  ];
  for (const rl of rails) {
    ctx.beginPath();
    ctx.moveTo(rl.topX - rl.wTop * 0.5, vpY + 70);
    ctx.lineTo(rl.topX + rl.wTop * 0.5, vpY + 70);
    ctx.lineTo(rl.botX + rl.wBot * 0.5, H);
    ctx.lineTo(rl.botX - rl.wBot * 0.5, H);
    ctx.closePath();
    ctx.fillStyle = PALETTE.railSteel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // Pitch-black circular/arched tunnel mouth at vanishing point
  ctx.fillStyle = PALETTE.tunnelDeep;
  ctx.beginPath();
  ctx.ellipse(vpX, vpY + 6, 98, 92, 0, Math.PI, 0, false);
  ctx.lineTo(vpX + 98, vpY + 78);
  ctx.lineTo(vpX - 98, vpY + 78);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1b2618';
  ctx.lineWidth = 6;
  ctx.stroke();

  // 3. LEFT CURVED PLATFORM WALL POSTERS & PLAQUES (matching F0730!)
  // Small yellow-green wall plaques "X" and "NO" + speaker box + sagging cables
  ctx.save();
  ctx.fillStyle = '#8b9952';
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(ox + 92, 165, 68, 68, 8);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, 'X', ox + 126, 200, { font: '900 50px "Liberation Sans", sans-serif', fill: '#1a2117', strokeWidth: 0 });

  ctx.beginPath();
  ctx.roundRect(ox + 180, 180, 58, 66, 8);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, 'NO', ox + 209, 214, { font: '900 32px "Liberation Sans", sans-serif', fill: '#1a2117', strokeWidth: 0, scaleX: 0.85 });

  // Grey intercom/speaker box + sagging black cables
  ctx.fillStyle = '#5c665a';
  ctx.beginPath();
  ctx.roundRect(ox + 335, 198, 102, 52, 14);
  ctx.fill();
  ctx.stroke();
  drawInkPolyline(ctx, [[ox, 165], [ox + 185, 168], [ox + 335, 215], [ox + 437, 224], [ox + 780, 325]], { color: '#1b2218', width: 3.2, seed: 411 });
  ctx.restore();

  // Poster L1: Ochre/Cream "OBEY" poster
  const drawQuadPoster = (x, y, w, h, skewY, bgCol, borderCol, drawFn) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(1, skewY, 0, 1, 0, 0);
    ctx.fillStyle = borderCol;
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-8, -8, w + 16, h + 16, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bgCol;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 8);
    ctx.clip();
    drawFn(w, h);
    // Subtle aged grime overlay on poster
    drawInkSplatter(ctx, 0, 0, w, h, { count: 28, seed: Math.floor(x), alpha: 0.22, maxR: 2.5 });
    ctx.restore();
    ctx.restore();
  };

  drawQuadPoster(ox + 58, 260, 185, 280, 0.08, PALETTE.posterOchre, PALETTE.posterCream, (w, h) => {
    drawPosterText(ctx, 'OBEY', w * 0.5, 58, { font: '900 58px "Liberation Sans", sans-serif', fill: '#dfd264', stroke: '#231f14', strokeWidth: 5, scaleX: 0.85 });
    // Creepy geometric eye-in-triangle school pyramid icon
    ctx.fillStyle = '#c8b85a';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 108);
    ctx.lineTo(w * 0.82, 200);
    ctx.lineTo(w * 0.18, 200);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eae4cc';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, 165, 28, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b2019';
    ctx.beginPath();
    ctx.arc(w * 0.5, 165, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  // Poster L2: Crimson-red "STUDY" poster
  drawQuadPoster(ox + 262, 272, 198, 265, 0.10, PALETTE.posterRed, '#c2ad91', (w, h) => {
    drawPosterText(ctx, 'STUDY', w * 0.5, 62, { font: '900 58px "Liberation Sans", sans-serif', fill: '#e8c448', stroke: '#231714', strokeWidth: 5, scaleX: 0.82 });
    // Giant bubble-sheet exam card graphic
    ctx.fillStyle = '#dcd7c2';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 3;
    ctx.fillRect(36, 105, w - 72, 130);
    ctx.strokeRect(36, 105, w - 72, 130);
    drawPosterText(ctx, 'EXAM', w * 0.5, 126, { font: '900 20px "Liberation Sans", sans-serif', fill: '#222620', strokeWidth: 0 });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 3 === 0 ? '#232620' : '#dcd7c2';
        ctx.beginPath();
        ctx.arc(58 + c * 24, 154 + r * 20, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  });

  // Poster L3: Coral-pink & bright-yellow "GRADE A+" poster (receding further down wall)
  drawQuadPoster(ox + 480, 298, 200, 210, 0.12, '#b05d5c', '#d5ccae', (w, h) => {
    ctx.fillStyle = '#c8ae4c';
    ctx.fillRect(0, h * 0.42, w, h * 0.58);
    drawPosterText(ctx, 'GRADE', w * 0.5, 48, { font: '900 46px "Liberation Sans", sans-serif', fill: '#eed552', stroke: '#1f1c16', strokeWidth: 5, scaleX: 0.85 });
    drawPosterText(ctx, 'A+', w * 0.5, 135, { font: '900 94px "Liberation Sans", sans-serif', fill: '#9f3b35', stroke: '#1f1c16', strokeWidth: 5 });
  });

  // Deeper perspective posters receding toward tunnel mouth
  drawQuadPoster(ox + 785, 345, 108, 132, 0.16, '#758258', '#a6ae91', (w, h) => {
    drawPosterText(ctx, 'A+', w * 0.5, h * 0.55, { font: '900 54px "Liberation Sans", sans-serif', fill: '#dfd058', stroke: '#1d2219', strokeWidth: 4 });
  });

  // 4. RIGHT CURVED TUNNEL WALL POSTERS (perspective-slanted upward-right, exact match to F0730!)
  // Deepest poster: weathered green/tan "BUY"
  drawQuadPoster(ox + 1500, 310, 92, 185, -0.34, '#6a7250', '#414933', (w, h) => {
    drawPosterText(ctx, 'DEGREE', w * 0.5, 32, { font: '900 18px "Liberation Sans", sans-serif', fill: '#c6cb9e', stroke: '#1f2419', strokeWidth: 2, scaleX: 0.85 });
    drawPosterText(ctx, 'BUY', w * 0.5, h - 28, { font: '900 32px "Liberation Sans", sans-serif', fill: '#dfd058', stroke: '#1f2419', strokeWidth: 3 });
  });

  // Second right poster: olive-brown "★ / Smart / A+" + wide toothy grin
  drawQuadPoster(ox + 1595, 250, 132, 260, -0.34, '#644f3c', '#3c3127', (w, h) => {
    drawPosterText(ctx, '★', w * 0.36, 48, { font: '900 56px "Liberation Sans", sans-serif', fill: '#d9c560', stroke: '#231d15', strokeWidth: 3 });
    drawPosterText(ctx, 'Smart', w * 0.52, 106, { font: 'italic 700 34px "Liberation Serif", serif', fill: '#c8c49a', stroke: '#1d1a14', strokeWidth: 2 });
    drawPosterText(ctx, 'A+', w * 0.52, 168, { font: '900 72px "Liberation Sans", sans-serif', fill: '#7e9b64', stroke: '#1d2418', strokeWidth: 4 });
    // Wide crescent toothy grin
    ctx.fillStyle = '#ddd7ba';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.5, 204, 48, 0.12, Math.PI - 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // HERO RIGHT POSTER: Dark Plum "BRAIN / HAPPY" with pastel stripes & giant manic Fleischer graduation-cap rat!
  drawQuadPoster(ox + 1720, 145, 220, 415, -0.35, PALETTE.posterPlum, '#3a2b34', (w, h) => {
    // Pastel horizontal pop stripes behind smiley rat (exact homage to BELLY HAPPY in F0730!)
    ctx.fillStyle = '#d48d94';
    ctx.fillRect(0, 155, w, 24);
    ctx.fillStyle = '#dfd062';
    ctx.fillRect(0, 179, w, 24);
    ctx.fillStyle = '#73b2ad';
    ctx.fillRect(0, 203, w, 24);

    // Top banner "BRAIN"
    ctx.fillStyle = '#d4bc5a';
    ctx.fillRect(0, 0, w, 82);
    drawPosterText(ctx, 'BRAIN', w * 0.46, 46, { font: '900 60px "Liberation Sans", sans-serif', fill: '#79bcb4', stroke: '#1b1d1c', strokeWidth: 6, scaleX: 0.82 });

    // Giant manic Fleischer grinning cartoon rat wearing graduation mortarboard!
    drawFleischerSmileyRat(ctx, w * 0.47, 212, 82, { withGradCap: true, yellowStyle: true });

    // Bottom text "HAPPY"
    drawPosterText(ctx, 'HAPPY', w * 0.47, 368, { font: '900 58px "Liberation Sans", sans-serif', fill: '#e6d354', stroke: '#1b1a14', strokeWidth: 6, scaleX: 0.85 });
  });

  ctx.restore();

  // Global weathered grime & soot overlay baked across entire panorama!
  if (!_grimeOverlay) {
    _grimeOverlay = createGrungeCanvas(1920, 1080, {
      seed: 888,
      speckleCount: 5500,
      blotchCount: 160,
      scratchCount: 140,
      darkTone: '#1b2416',
      midTone: '#49583c',
      lightTone: '#8b997a',
    });
  }
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.42;
  ctx.drawImage(_grimeOverlay, 0, 0);
  ctx.drawImage(_grimeOverlay, 1920, 0);
  ctx.restore();

  _stationCache = cv;
  return cv;
}

/**
 * Draw the oncoming weathered crimson-red & mustard institutional School Exam Train front!
 * Scales cleanly in 1-point perspective down the steel rails, featuring the stern bespectacled
 * Headmaster Rat gripping the controls inside the glowing mustard-yellow right cab window!
 */
export function drawOncomingExamTrain(ctx, cx, cy, width, boilSeed = 1) {
  const s = width / 320;
  const w = 320 * s;
  const h = 266 * s;

  ctx.save();
  ctx.translate(cx, cy);

  // Dark undercarriage ground shadow cast forward on tracks
  ctx.fillStyle = 'rgba(10, 15, 10, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, h * 0.56, w * 0.54, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Undercarriage metal bogie & bumper block
  ctx.fillStyle = '#252a24';
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3 * s;
  ctx.fillRect(-w * 0.44, h * 0.36, w * 0.88, h * 0.18);
  ctx.strokeRect(-w * 0.44, h * 0.36, w * 0.88, h * 0.18);

  // Main rounded London-Tube-style train bulkhead silhouette
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, h * 0.40);
    ctx.lineTo(-w * 0.48, -h * 0.16);
    ctx.quadraticCurveTo(-w * 0.48, -h * 0.50, 0, -h * 0.50);
    ctx.quadraticCurveTo(w * 0.48, -h * 0.50, w * 0.48, -h * 0.16);
    ctx.lineTo(w * 0.48, h * 0.40);
    ctx.closePath();
  };

  bodyPath();
  const gRed = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.4);
  gRed.addColorStop(0, PALETTE.trainRedMid);
  gRed.addColorStop(0.55, PALETTE.trainRedLit);
  gRed.addColorStop(1, PALETTE.trainRedShadow);
  ctx.fillStyle = gRed;
  ctx.fill();

  ctx.save();
  bodyPath();
  ctx.clip();
  // Institutional mustard-olive window fascia band
  ctx.fillStyle = '#756835';
  ctx.fillRect(-w * 0.5, -h * 0.30, w, h * 0.40);
  // Scuffed grime & rust splatters across lower red front
  drawInkSplatter(ctx, -w * 0.48, h * 0.08, w * 0.96, h * 0.34, { count: 45, seed: 505, alpha: 0.35, maxR: 4 * s });
  ctx.restore();

  bodyPath();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3.8 * s;
  ctx.stroke();

  // Dark recessed roof brow sign: "EXAM HALL"
  ctx.fillStyle = '#1b1d18';
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.roundRect(-w * 0.24, -h * 0.45, w * 0.48, h * 0.11, 5 * s);
  ctx.fill();
  ctx.stroke();
  drawPosterText(ctx, 'EXAM HALL', 0, -h * 0.392, {
    font: `900 ${Math.max(8, Math.round(16 * s))}px "Liberation Sans", sans-serif`,
    fill: '#d5c78e',
    strokeWidth: 0,
  });

  // Two tiny marker lights flanking destination box
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#9aa191';
    ctx.beginPath();
    ctx.arc(side * w * 0.32, -h * 0.38, 6 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Three warm mustard-yellow glowing front windows
  const winY = -h * 0.25;
  const winH = h * 0.32;

  // 1. Left passenger window (vertical handrail + piled books!)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-w * 0.42, winY, w * 0.28, winH, 8 * s);
  ctx.fillStyle = PALETTE.trainWindowWarm;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = PALETTE.trainWindowMid;
  ctx.fillRect(-w * 0.42, winY, w * 0.28, winH * 0.35);
  // Handrail + stacked textbooks silhouette inside
  ctx.strokeStyle = '#3b3722';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, winY);
  ctx.lineTo(-w * 0.36, winY + winH);
  ctx.stroke();
  ctx.fillStyle = '#5a502d';
  ctx.fillRect(-w * 0.30, winY + winH * 0.58, w * 0.14, winH * 0.42);
  ctx.restore();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.roundRect(-w * 0.42, winY, w * 0.28, winH, 8 * s);
  ctx.stroke();

  // 2. Center narrow cab door window
  ctx.fillStyle = '#b4a253';
  ctx.beginPath();
  ctx.roundRect(-w * 0.08, winY, w * 0.16, winH, 6 * s);
  ctx.fill();
  ctx.stroke();

  // 3. Right driver cab window — GRIM BESPECTACLED HEADMASTER RAT DRIVER!
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(w * 0.14, winY, w * 0.28, winH, 8 * s);
  ctx.fillStyle = PALETTE.trainWindowWarm;
  ctx.fill();
  ctx.clip();

  const dx = w * 0.28;
  const dy = winY + winH * 0.54;
  // Headmaster shoulders & dark uniform
  ctx.fillStyle = '#383d2e';
  ctx.beginPath();
  ctx.ellipse(dx, dy + 36 * s, 32 * s, 28 * s, 0, Math.PI, 0, false);
  ctx.lineTo(dx + 32 * s, dy + 60 * s);
  ctx.lineTo(dx - 32 * s, dy + 60 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2 * s;
  ctx.stroke();

  // Ears
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#8b9268';
    ctx.beginPath();
    ctx.ellipse(dx + side * 22 * s, dy - 18 * s, 10 * s, 13 * s, side * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Grim olive head
  ctx.fillStyle = '#8e9669';
  ctx.beginPath();
  ctx.ellipse(dx, dy - 2 * s, 20 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Graduation mortarboard cap on headmaster!
  ctx.fillStyle = '#21261c';
  ctx.beginPath();
  ctx.moveTo(dx, dy - 32 * s);
  ctx.lineTo(dx + 28 * s, dy - 22 * s);
  ctx.lineTo(dx, dy - 14 * s);
  ctx.lineTo(dx - 28 * s, dy - 22 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thick round black-rimmed spectacles + exhausted eyes!
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#e6e1c2';
    ctx.beginPath();
    ctx.arc(dx + side * 8 * s, dy - 6 * s, 7.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2.2 * s;
    ctx.stroke();
    // Tiny black pupil staring straight ahead
    ctx.fillStyle = '#0a0c0a';
    ctx.beginPath();
    ctx.arc(dx + side * 8 * s, dy - 5 * s, 2.8 * s, 0, Math.PI * 2);
    ctx.fill();
    // Stern flat upper eyelid
    ctx.fillStyle = '#8e9669';
    ctx.fillRect(dx + side * 8 * s - 7 * s, dy - 14 * s, 14 * s, 6 * s);
    ctx.beginPath();
    ctx.moveTo(dx + side * 8 * s - 7 * s, dy - 8 * s);
    ctx.lineTo(dx + side * 8 * s + 7 * s, dy - 8 * s);
    ctx.stroke();
  }
  // Paws gripping cab controls
  ctx.fillStyle = '#a69e7a';
  ctx.beginPath();
  ctx.arc(dx - 16 * s, dy + 24 * s, 6 * s, 0, Math.PI * 2);
  ctx.arc(dx + 16 * s, dy + 24 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 3.2 * s;
  ctx.beginPath();
  ctx.roundRect(w * 0.14, winY, w * 0.28, winH, 8 * s);
  ctx.stroke();

  // Vertical door seam & lower bumper paneling
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2.6 * s;
  ctx.beginPath();
  ctx.moveTo(-w * 0.11, -h * 0.28);
  ctx.lineTo(-w * 0.11, h * 0.38);
  ctx.moveTo(w * 0.11, -h * 0.28);
  ctx.lineTo(w * 0.11, h * 0.38);
  ctx.stroke();

  // Two glowing warm cream circular headlights with soft volumetric bloom!
  for (const side of [-1, 1]) {
    const hx = side * w * 0.28;
    const hy = h * 0.21;
    // Outer headlight bloom
    const hg = ctx.createRadialGradient(hx, hy, 4 * s, hx, hy, 44 * s);
    hg.addColorStop(0, 'rgba(255, 246, 200, 0.72)');
    hg.addColorStop(0.45, 'rgba(235, 220, 150, 0.22)');
    hg.addColorStop(1, 'rgba(235, 220, 150, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, hy, 44 * s, 0, Math.PI * 2);
    ctx.fill();

    // Solid headlight lens
    ctx.fillStyle = '#f5ecc4';
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2.8 * s;
    ctx.beginPath();
    ctx.arc(hx, hy, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
