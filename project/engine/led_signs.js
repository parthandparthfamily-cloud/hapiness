// Authentic Steve Cutts Amber Dot-Matrix LED Signage & Opposite-Wall Title Engine
// Matches exact dot-matrix pixel structure, warm amber glow (#ffcb38 / #f1a818 / #9e500a),
// perspective hanging arrival signs, row-by-row upward wipe, 1-frame electrical flicker,
// and top-to-bottom wipe-off behind the rising neon escalator!

import { clamp, lerp } from './prng.js';
import { PALETTE } from './palette.js';

// Crisp 5x7 dot-matrix bitmap font (uppercase, lowercase, digits, punctuation)
const FONT_5X7 = {
  'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  'G': ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  'I': ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ':': ['00000', '00100', '00100', '00000', '00100', '00100', '00000'],
  ',': ['00000', '00000', '00000', '00000', '00100', '00100', '01000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  // Lowercase for authentic scrolling marquee line ("memorizing, memorizing...")
  'a': ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  'c': ['00000', '00000', '01110', '10000', '10000', '10000', '01110'],
  'd': ['00001', '00001', '01111', '10001', '10001', '10001', '01111'],
  'e': ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  'g': ['00000', '01111', '10001', '01111', '00001', '10001', '01110'],
  'i': ['00100', '00000', '01100', '00100', '00100', '00100', '01110'],
  'l': ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  'm': ['00000', '00000', '11010', '10101', '10101', '10101', '10001'],
  'n': ['00000', '00000', '10110', '11001', '10001', '10001', '10001'],
  'o': ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
  'r': ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  's': ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  't': ['00100', '00100', '11110', '00100', '00100', '00101', '00010'],
  'u': ['00000', '00000', '10001', '10001', '10001', '10011', '01101'],
  'y': ['00000', '00000', '10001', '10001', '01111', '00001', '01110'],
  'z': ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
};

// Chunky bold 7x9 LED font for the hero title "EDUCATION" (matching HAPPINESS thickness in F1120!)
const HERO_FONT_7X9 = {
  'E': [
    '1111111', '1111111', '1100000', '1100000', '1111110', '1111110', '1100000', '1111111', '1111111',
  ],
  'D': [
    '1111100', '1111110', '1100011', '1100011', '1100011', '1100011', '1100011', '1111110', '1111100',
  ],
  'U': [
    '1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '0111110', '0011100',
  ],
  'C': [
    '0111110', '1111111', '1100011', '1100000', '1100000', '1100000', '1100011', '1111111', '0111110',
  ],
  'A': [
    '0011100', '0111110', '1100011', '1100011', '1111111', '1111111', '1100011', '1100011', '1100011',
  ],
  'T': [
    '1111111', '1111111', '0011100', '0011100', '0011100', '0011100', '0011100', '0011100', '0011100',
  ],
  'I': [
    '1111111', '1111111', '0011100', '0011100', '0011100', '0011100', '0011100', '1111111', '1111111',
  ],
  'O': [
    '0111110', '1111111', '1100011', '1100011', '1100011', '1100011', '1100011', '1111111', '0111110',
  ],
  'N': [
    '1100011', '1110011', '1111011', '1101111', '1100111', '1100011', '1100011', '1100011', '1100011',
  ],
};

function drawGlowDot(ctx, cx, cy, r, brightness = 1.0) {
  if (brightness <= 0.02) return;
  ctx.save();
  // Warm amber outer halo
  ctx.globalAlpha = 0.28 * brightness;
  ctx.fillStyle = PALETTE.ledHalo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Mid amber ring
  ctx.globalAlpha = 0.72 * brightness;
  ctx.fillStyle = PALETTE.ledMid;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Bright golden-amber LED core
  ctx.globalAlpha = 0.98 * brightness;
  ctx.fillStyle = PALETTE.ledCore;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Render a hanging ceiling station LED arrival display ("EXAM IN 3 MIN:" / scrolling "memorizing, memorizing...")
 * Supports optional perspective skew for Shot 2 corner signs!
 */
export function drawHangingLedSign(ctx, x, y, opts = {}) {
  const {
    w = 460,
    h = 132,
    topText = 'EXAM IN  3 MIN:',
    scrollText = 'memorizing, memorizing, memorizing, memorizing, ',
    scrollOffsetPx = 0,
    skewY = 0,          // e.g. -0.32 for left angled corner sign, +0.32 for right angled sign
    scaleX = 1.0,
    hangHeight = 60,
    brightness = 1.0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.transform(scaleX, skewY, 0, 1, 0, 0);

  // Ceiling support metal bracket strut
  ctx.fillStyle = '#4f574b';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.fillRect(w * 0.44, -hangHeight, w * 0.12, hangHeight + 6);
  ctx.strokeRect(w * 0.44, -hangHeight, w * 0.12, hangHeight + 6);

  // Outer 3D weathered grey housing bezel
  ctx.fillStyle = '#686e60';
  ctx.beginPath();
  ctx.roundRect(-10, -10, w + 20, h + 20, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Inner metallic chamfer bevel
  ctx.fillStyle = '#4b5044';
  ctx.beginPath();
  ctx.roundRect(-3, -3, w + 6, h + 6, 9);
  ctx.fill();

  // Dark recessed LED screen face
  ctx.fillStyle = '#241e12';
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 6);
  ctx.fill();
  ctx.strokeStyle = '#14110a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Clip LED dots cleanly inside recessed screen
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 20, 4);
  ctx.clip();

  const dotPitch = Math.max(1.8, w / 104);
  const dotR = dotPitch * 0.36;

  // Faint unlit LED matrix grid
  ctx.fillStyle = '#332a17';
  const gridCols = Math.floor((w - 20) / dotPitch);
  const gridRows = Math.floor((h - 20) / dotPitch);
  for (let r = 0; r < gridRows; r += 2) {
    for (let c = 0; c < gridCols; c += 2) {
      ctx.fillRect(10 + c * dotPitch, 10 + r * dotPitch, 1.3, 1.3);
    }
  }

  // Helper to draw a line of 5x7 dot-matrix text
  const drawMatrixLine = (str, startX, startY) => {
    const charStep = 6 * dotPitch;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      const glyph = FONT_5X7[ch] || FONT_5X7[ch.toUpperCase()] || FONT_5X7[' '];
      const gx = startX + i * charStep;
      if (gx > w + charStep || gx < -charStep * 2) continue;
      for (let row = 0; row < 7; row++) {
        const line = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (line[col] === '1') {
            drawGlowDot(ctx, gx + col * dotPitch, startY + row * dotPitch, dotR, brightness);
          }
        }
      }
    }
  };

  // Top line (static): centered cleanly inside recessed screen
  const padX = Math.max(10, w * 0.045);
  const topY = Math.max(12, h * 0.16);
  drawMatrixLine(topText, padX, topY);

  // Bottom line (smoothly scrolling marquee): "memorizing, memorizing, ..."
  const loopLenPx = scrollText.length * 6 * dotPitch;
  const off = ((scrollOffsetPx % loopLenPx) + loopLenPx) % loopLenPx;
  const botY = topY + Math.max(8.8 * dotPitch, h * 0.38);
  drawMatrixLine(scrollText + scrollText, padX - off, botY);

  ctx.restore();
  ctx.restore();
}

/**
 * Draw the master opposite-wall glowing amber LED Title: "EDUCATION" (with NO author credit!).
 * Faithfully mirrors reference.mp4 frames F1085–F1224:
 *  - Faint dim-amber ghost status columns above & below the title
 *  - F1085-F1104: Top amber dotted border bar wipes LEFT-TO-RIGHT, bottom bar wipes RIGHT-TO-LEFT
 *  - F1105-F1115: "EDUCATION" wipes UPWARD row-by-row from bottom row (row 8) to top row (row 0)
 *  - F1137-F1143: Realistic electrical flicker (1-frame drop on F1137, brief flutter F1139-F1143)
 *  - F1211-F1224: Row-by-row top-to-bottom dissolve/wipe-off as camera pans up to neon escalator!
 */
export function drawOppositeWallLedTitle(ctx, centerX, centerY, frameNum) {
  const title = 'EDUCATION';
  const charW = 7;
  const charH = 9;
  const charGap = 2;
  const totalCols = title.length * charW + (title.length - 1) * charGap; // 79 cols

  const pitch = 7.8; // crisp ~616px total title width matching HAPPINESS (581px) in F1116!
  const dotR = 3.2;
  const titleW = totalCols * pitch;
  const titleH = charH * pitch;
  // Permanent +2px horizontal electrical glitch shift starting at F1137 (Analyst 5 discovery!)
  const glitchDx = frameNum >= 1137 ? 2 : 0;
  const x0 = centerX - titleW * 0.5 + glitchDx;
  const y0 = centerY - titleH * 0.5;

  // Faint dim-amber ghost scrolling LED status matrix above & below (scrolls -2 px/f, Analyst 5!)
  ctx.save();
  ctx.beginPath();
  ctx.rect(centerX - 360, y0 - 240, 720, 620);
  ctx.clip();
  ctx.fillStyle = '#3c4017';
  ctx.globalAlpha = 0.36;
  ctx.font = 'bold 14px "DejaVu Sans Mono", monospace';
  ctx.textAlign = 'left';
  const ghostShift = -((frameNum * 2) % 210);
  for (let col = -1; col < 5; col++) {
    const gx = centerX - 310 + col * 210 + ghostShift;
    for (let row = 0; row < 4; row++) {
      ctx.fillText('memorizing  03:00', gx, y0 - 165 + row * 24);
    }
    for (let row = 0; row < 3; row++) {
      ctx.fillText('testing...  00:00', gx, y0 + 275 + row * 24);
    }
  }
  ctx.restore();

  if (frameNum < 1085) return;

  // Exact electrical flicker curve measured by Analyst 5 (F1137-F1143)
  let flicker = 1.0;
  if (frameNum === 1137) flicker = 0.166;
  else if (frameNum === 1138) flicker = 1.0;
  else if (frameNum === 1139) flicker = 0.736;
  else if (frameNum === 1140) flicker = 0.43;
  else if (frameNum === 1141) flicker = 1.0;
  else if (frameNum === 1142) flicker = 0.56;
  else if (frameNum === 1143) flicker = 1.0;

  // 1. Decorative Top & Bottom 32-motif 2x2 Amber Dotted Bars
  // Wipe-in: F1085-F1106 (top L->R, bottom R->L); Reverse wipe-off: F1205-F1226 (top R->L, bottom L->R)
  const barInT = clamp((frameNum - 1085) / 21, 0, 1);
  const barOutT = frameNum >= 1205 ? clamp((frameNum - 1205) / 21, 0, 1) : 0;
  const barUnits = 32;
  const unitStep = titleW / (barUnits - 1);

  const topBarY = y0 - 38;
  const botBarY = y0 + titleH + 34;

  for (let u = 0; u < barUnits; u++) {
    const frac = u / (barUnits - 1);
    const ux = x0 + u * unitStep;
    // Top bar: wipes IN left-to-right, wipes OUT right-to-left!
    const topVis = frac <= barInT && (1 - frac) >= barOutT;
    if (topVis) {
      drawGlowDot(ctx, ux - 3, topBarY - 3, 2.4, flicker * 0.92);
      drawGlowDot(ctx, ux + 3, topBarY - 3, 2.4, flicker * 0.92);
      drawGlowDot(ctx, ux - 3, topBarY + 3, 2.4, flicker * 0.92);
      drawGlowDot(ctx, ux + 3, topBarY + 3, 2.4, flicker * 0.92);
    }
    // Bottom bar: wipes IN right-to-left, wipes OUT left-to-right!
    const botVis = (1 - frac) <= barInT && frac >= barOutT;
    if (botVis) {
      drawGlowDot(ctx, ux - 3, botBarY - 3, 2.4, flicker * 0.92);
      drawGlowDot(ctx, ux + 3, botBarY - 3, 2.4, flicker * 0.92);
      drawGlowDot(ctx, ux - 3, botBarY + 3, 2.4, flicker * 0.92);
      drawGlowDot(ctx, ux + 3, botBarY + 3, 2.4, flicker * 0.92);
    }
  }

  // 2. Main "EDUCATION" LED letters wiping UPWARD row-by-row (F1104-F1115) & wiping OFF top-down (F1209-F1224)
  if (frameNum < 1104 || frameNum > 1224) return;

  const revealRows = Math.floor(clamp((frameNum - 1103) * (charH / 12), 0, charH));
  const minRowVisible = charH - revealRows;
  const eraseTopRows = frameNum >= 1209 ? Math.floor((frameNum - 1208) * (charH / 16)) : 0;

  for (let ci = 0; ci < title.length; ci++) {
    const glyph = HERO_FONT_7X9[title[ci]];
    if (!glyph) continue;
    const cx0 = x0 + ci * (charW + charGap) * pitch;

    for (let row = 0; row < charH; row++) {
      if (row < minRowVisible) continue;
      if (row < eraseTopRows) continue;
      const line = glyph[row];
      for (let col = 0; col < charW; col++) {
        if (line[col] === '1') {
          const edgeBoost = row === minRowVisible && frameNum < 1115 ? 0.68 : 1.0;
          if (frameNum >= 1209 && row === eraseTopRows && (col + ci + frameNum) % 3 === 0) continue;
          drawGlowDot(ctx, cx0 + col * pitch, y0 + row * pitch, dotR, flicker * edgeBoost);
        }
      }
    }
  }
}
