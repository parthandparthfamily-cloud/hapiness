# EDUCATION (Part 1) — 100% Procedural Animation in the Style of Steve Cutts

A **100% code-generated** 1920×1080 @ 24 fps animated short film (`education_part1.mp4`, `51.33s` / `1,232 frames`) on the topic of **Education**, engineered directly from a complete frame-by-frame forensic study of every single one of the **1,232 frames** in [reference.mp4](reference.mp4).

Zero external images, zero pre-made sprites, and zero stock audio files were used — every ink stroke, fur hair, cast shadow, grime speckle, uniform, poster, LED dot, motion blur pass, orchestral instrument note, and Foley sound effect is generated reproducibly from code.

---

## Repository Structure

```text
.
├── reference.mp4                     # Original reference opening (1,232 frames, 1080p @ 24fps)
├── education_part1.mp4               # Final rendered Part 1 video (1,232 frames, 1080p @ 24fps, bt709 + stereo AAC)
├── README.md                         # This guide & Part 2 continuation instructions
└── project/
    ├── style_bible.md                # Exhaustive 1,232-frame forensic study of reference.mp4
    ├── render.py                     # Headless Chromium (Playwright) -> FFmpeg 1080p24 renderer
    ├── engine/
    │   ├── index.html                # 1920x1080 HTML5 Canvas host
    │   ├── main.js                   # Master scene router, post-grade, vignette, 24fps film grain
    │   ├── prng.js                   # Deterministic Mulberry32 PRNG, 2D FBM noise, 6f ping-pong boil
    │   ├── palette.js                # Exact forensic hex palette measured from reference.mp4
    │   ├── ink.js                    # Variable-width nib ink, directional fur cross-hatching, grunge tiles
    │   ├── rat_quad.js               # Kinematic quadrupedal rat rig (gallop, rear/sniff, uniforms, multiply shadow)
    │   ├── rat_biped.js              # Upright bipedal student-rats (profile crowd, back-view crowd, interior, cork-pop)
    │   ├── led_signs.js              # Perspective hanging LED signs + opposite-wall "EDUCATION" dot-matrix title
    │   ├── bg_station.js             # 3840px murky green institutional Exam Station panorama + oncoming EXAM HALL train
    │   └── shot1_world.js            # Shot 1 (F0001–F0780): White Void -> Uniform Morph -> Exam Station -> Train Approach
    │   └── shot2_world.js            # Shot 2 (F0781–F1232): Overcrowded Doors -> Gag -> EDUCATION Title -> Neon Escalator
    ├── audio/
    │   ├── build_audio.py            # Symphonic Grieg "Mountain King" (FluidR3_GM.sf2) + frame-accurate Foley SFX
    │   └── education_part1_audio.wav # Rendered 44.1kHz stereo master soundtrack
    └── preview/                      # 13 rendered 1080p verification keyframes + contact sheet
```

---

## Creative & Technical Highlights

- **Shot 1 (`F0001–F0780`, `00:00–32:46`) — *The Exam Rush***:
  - Opens in pure `#FFFFFF` white void with creeping pizzicato strings and bassoon (*In the Hall of the Mountain King*).
  - A lone hand-inked, fur-hatched olive-grey rat bounds in, stops, sniffs with a 6-frame ping-pong torso boil (`A,A,B,C,C,B`) while its snout/whiskers twitch on 1s, rears onto planted hind feet, drops down, and breaks into an accelerating camera-tracked gallop.
  - Multiplying rats join as a seamless stippled concrete grime erosion wipe scrolls in at `-52 px/frame`. Feral rats morph into uniformed student-rats wearing school shirts, blazers, flapping ties, glasses, and heavy backpacks stuffed with pencils and textbooks—still galloping on all fours.
  - A seamless spatial rightward camera pan transitions into a claustrophobic wall-to-wall sea of upright bipedal student-rats clutching textbook stacks, glowing phones, and red `"F"` exam sheets, passing behind Gaussian-blurred foreground DoF silhouettes into a murky olive-green **Institutional Exam Station** (`"OBEY"`, `"STUDY"`, `"GRADE A+"`, `"BRAIN HAPPY"` Fleischer poster, 3 receding `"EXAM IN 3 MIN: / memorizing..."` LED boards) as a weathered red **`EXAM HALL`** train driven by a grim bespectacled Headmaster Rat barrels down the tracks.
- **Shot 2 (`F0781–F1232`, `32:50–51:33`) — *The Doorway Gag, Title & Escalator***:
  - Hard cut at `F0781` behind the packed waiting student-rat crowd (with `σ=3.5–7 px` foreground DoF blur) as the overcrowded train brakes to a halt (`F0803`) and exterior plug doors hiss open (`F0809–F0820`) onto a warm mustard-yellow sardine-packed interior.
  - A panicked student-rat strains twice, pops out like a cork (`F0905–F0911`) with his satchel flying loose, and scurries left; a boarding student squeezes in (`F0931–F0978`) leaving his ringed tail clamped in the slamming doors (`F0979–F0987`).
  - The train accelerates away with opaque 1D horizontal motion blur (`F0999–F1084`), revealing the opposite grimy institutional wall (manic Fleischer mascot `"YOU'LL NEVER THINK THE SAME EVER AGAIN!"` + stenciled mortarboard `"education"` mural) where the glowing amber dot-matrix title **`EDUCATION`** wipes upward row-by-row (`F1104–F1115`) and flickers electrically (`F1137–F1143`).
  - Smooth multi-plane crane pan upward (`F1157–F1232`) reveals a diagonal `21.7°` pastel-neon pop-art escalator (`"BE THE BEST #1"`, `"GENIUS 5 MINS"`, `"100% ROTE FACTS"`, `"DEBT"`, `"GPA 4.0★"`, `"GRADUATE!"`) carrying uniformed student-rats upward—stopping cleanly at an open transition ready for **Part 2**.

---

## Re-Rendering & Extending Into Part 2

### Prerequisites
- Python 3.12+ with `playwright`, `pillow`, `numpy`, `scipy`, `tinysoundfont`
- `ffmpeg` and a General MIDI SoundFont (`FluidR3_GM.sf2` or `TimGM6mb.sf2` in `/usr/share/sounds/sf2/`)

### Commands
```bash
# 1. Regenerate the symphonic orchestral + Foley soundtrack
python3 project/audio/build_audio.py

# 2. Preview 13 key 1080p verification frames (takes ~13 seconds)
python3 project/render.py --preview

# 3. Render the full 1,232-frame 1920x1080 @ 24fps MP4 with audio
python3 project/render.py --full
```

### Continuing Into Part 2 (`F1233+`)
The engine is intentionally modular so Part 2 drops right in without rewriting Part 1:
1. Create `project/engine/shot3_world.js` (e.g., exiting the neon escalator into a glittering degree-mill mall / standardized exam hall / diploma treadmill).
2. Register the new scene in `SCENES` inside `project/engine/main.js` (`{ id: 'shot3_campus_mall', start: 1233, end: 2400, render: renderShot3 }`) and bump `VIDEO_CONFIG.totalFrames`.
3. Extend `schedule_orchestra()` and `layer_foley_sfx()` in `project/audio/build_audio.py` beyond `51.33s`, then run `python3 project/render.py --full --end 2400`.
4. To add an author credit line beneath `EDUCATION`, simply pass a subtitle array inside `drawOppositeWallLedTitle()` in `project/engine/led_signs.js`.
