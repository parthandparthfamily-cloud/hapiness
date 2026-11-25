// Master 1920x1080 @ 24fps Compositor & Modular Scene Router
// Designed so Part 2 scenes (F1233+) can be appended cleanly right inside SCENES!

import { clamp, smoothstep, mulberry32 } from './prng.js';
import { renderShot1 } from './shot1_world.js';
import { renderShot2 } from './shot2_world.js';

export const VIDEO_CONFIG = {
  width: 1920,
  height: 1080,
  fps: 24,
  totalFrames: 1232, // Exact match to reference.mp4 (51.333s Part 1 opening!)
  title: 'EDUCATION',
};

// Modular scene registry — add Part 2 scenes here (e.g. start: 1233, end: 2400)!
export const SCENES = [
  { id: 'shot1_exam_rush', start: 1, end: 780, render: renderShot1 },
  { id: 'shot2_exam_train_title', start: 781, end: 1232, render: renderShot2 },
];

// Reusable subtle 24fps organic film grain tiles (3 cached tiles cycled per frame for zero runtime overhead!)
let _grainTiles = null;

function getFilmGrainTile(frameNum) {
  if (!_grainTiles) {
    _grainTiles = [];
    for (let t = 0; t < 4; t++) {
      const cv = document.createElement('canvas');
      cv.width = 480;
      cv.height = 270;
      const gctx = cv.getContext('2d');
      const img = gctx.createImageData(480, 270);
      const data = img.data;
      const rng = mulberry32(9001 + t * 313);
      for (let i = 0; i < data.length; i += 4) {
        const v = rng() < 0.5 ? 20 : 235;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = Math.floor(rng() * 14);
      }
      gctx.putImageData(img, 0, 0);
      _grainTiles.push(cv);
    }
  }
  return _grainTiles[frameNum % _grainTiles.length];
}

/**
 * Apply Steve Cutts's unifying sickly olive color grade, subtle cinematic vignette,
 * and fine 24fps film grain (strictly disabled on the pure #FFFFFF opening void!).
 */
function applyPostGrade(ctx, frameNum) {
  // Keep opening pure white void 100% pure #FFFFFF (F0001-F0345)!
  if (frameNum < 346) return;

  const gradeAmt = smoothstep(346, 440, frameNum);

  // Subtle unifying sickly-olive color grade across subterranean/crowd scenes
  // (Lightens naturally as the bright pastel-neon escalator enters in F1170-F1232!)
  const neonRelief = frameNum >= 1170 ? smoothstep(1170, 1225, frameNum) * 0.55 : 0;
  const oliveAlpha = gradeAmt * (0.095 * (1 - neonRelief));

  if (oliveAlpha > 0.005) {
    ctx.save();
    ctx.fillStyle = `rgba(52, 68, 36, ${oliveAlpha})`;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.restore();
  }

  // Subtle dark subterranean lens vignette
  const vigAlpha = gradeAmt * (0.28 * (1 - neonRelief * 0.65));
  if (vigAlpha > 0.01) {
    ctx.save();
    const vg = ctx.createRadialGradient(960, 540, 520, 960, 540, 1180);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(10, 16, 9, ${vigAlpha})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.restore();
  }

  // Fine organic film grain
  ctx.save();
  ctx.globalAlpha = gradeAmt * 0.55;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(getFilmGrainTile(frameNum), 0, 0, 1920, 1080);
  ctx.restore();
}

/**
 * Render exact frame N (1-indexed, 1..1232) onto the target 1920x1080 canvas.
 */
export function renderFrame(frameNum) {
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.filter = 'none';

  const scene = SCENES.find((s) => frameNum >= s.start && frameNum <= s.end);
  if (scene) {
    scene.render(ctx, frameNum);
  }
  applyPostGrade(ctx, frameNum);
  return frameNum;
}

// Expose renderFrame globally for Headless Chromium / Playwright batch capture
window.__renderFrame = renderFrame;
window.__VIDEO_CONFIG = VIDEO_CONFIG;
window.__ENGINE_READY = true;
