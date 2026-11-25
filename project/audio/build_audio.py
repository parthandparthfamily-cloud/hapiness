#!/usr/bin/env python3
"""
100%-Code Symphonic Classical Score + Frame-Accurate Foley SFX Generator
Renders Edvard Grieg's "In the Hall of the Mountain King" (full symphony orchestra via TinySoundFont
+ TimGM6mb.sf2) tightly choreographed to all 1,232 frames (51.333s @ 24fps), layered with
procedural Foley SFX (sniffing, scurrying, squeaks, institutional school bell, train brake screech,
pneumatic door hiss & slam, comic cork-pop, pinched-tail squeak, departure roar, LED flicker zap!)
and stereo concert-hall convolution reverb.
"""

import math
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, filtfilt, lfilter
import tinysoundfont as tsf

SR = 44100
FPS = 24.0
TOTAL_FRAMES = 1232
DURATION_S = TOTAL_FRAMES / FPS  # 51.3333s
TOTAL_SAMPLES = int(math.ceil(DURATION_S * SR))

AUDIO_DIR = Path(__file__).resolve().parent
OUT_WAV = AUDIO_DIR / "education_part1_audio.wav"
SF2_CANDIDATES = [
    "/usr/share/sounds/sf2/FluidR3_GM.sf2",
    "/usr/share/sounds/sf2/TimGM6mb.sf2",
    "/usr/share/sounds/sf2/default-GM.sf2",
]


def find_sf2() -> str:
    for p in SF2_CANDIDATES:
        if Path(p).exists():
            return p
    raise FileNotFoundError("No GM SoundFont (.sf2) found in /usr/share/sounds/sf2/")


def f2t(frame_num: float) -> float:
    return (frame_num - 1.0) / FPS


def add_stereo(buf: np.ndarray, sig_l: np.ndarray, sig_r: np.ndarray, start_s: float, gain: float = 1.0):
    i0 = int(start_s * SR)
    if i0 >= len(buf):
        return
    n = min(len(sig_l), len(buf) - max(0, i0))
    if i0 < 0:
        sig_l = sig_l[-i0:]
        sig_r = sig_r[-i0:]
        i0 = 0
        n = min(len(sig_l), len(buf))
    if n <= 0:
        return
    buf[i0 : i0 + n, 0] += sig_l[:n] * gain
    buf[i0 : i0 + n, 1] += sig_r[:n] * gain


def bandpass(sig: np.ndarray, lo_hz: float, hi_hz: float, order: int = 3) -> np.ndarray:
    nyq = 0.5 * SR
    b, a = butter(order, [max(0.001, lo_hz / nyq), min(0.995, hi_hz / nyq)], btype="band")
    return filtfilt(b, a, sig)


def lowpass(sig: np.ndarray, cut_hz: float, order: int = 3) -> np.ndarray:
    nyq = 0.5 * SR
    b, a = butter(order, min(0.995, cut_hz / nyq), btype="low")
    return filtfilt(b, a, sig)


# =============================================================================
# 1. SYMPHONIC EDVARD GRIEG — "IN THE HALL OF THE MOUNTAIN KING" (B MINOR)
# =============================================================================
# Iconic 4-bar theme in 8th-note grid (32 eighth-notes = 16 beats):
# Bar 1: B  C# D  E  | F# D  F# -
# Bar 2: F  C# F  -  | E  C  E  -
# Bar 3: B  C# D  E  | F# D  F# B
# Bar 4: A  F# D  F# | A  -  -  -
# (MIDI note numbers: B2=47, C#3=49, D3=50, E3=52, F3=53, F#3=54, G3=55, G#3=56, A3=57, B3=59)

THEME_A = [
    # (step_8th, midi_note, dur_8ths, accent)
    (0, 47, 0.85, 1.0), (1, 49, 0.85, 0.82), (2, 50, 0.85, 0.88), (3, 52, 0.85, 0.84),
    (4, 54, 0.85, 0.96), (5, 50, 0.85, 0.82), (6, 54, 1.75, 1.05),
    (8, 53, 0.85, 0.96), (9, 49, 0.85, 0.82), (10, 53, 1.75, 1.02),
    (12, 52, 0.85, 0.94), (13, 48, 0.85, 0.80), (14, 52, 1.75, 1.00),
    (16, 47, 0.85, 1.02), (17, 49, 0.85, 0.84), (18, 50, 0.85, 0.90), (19, 52, 0.85, 0.86),
    (20, 54, 0.85, 0.98), (21, 50, 0.85, 0.84), (22, 54, 0.85, 0.96), (23, 59, 0.85, 1.04),
    (24, 57, 0.85, 1.00), (25, 54, 0.85, 0.86), (26, 50, 0.85, 0.88), (27, 54, 0.85, 0.86),
    (28, 57, 3.2, 1.08),
]

# Dramatic second half B-section (in F# major / dominant climb!)
THEME_B = [
    (0, 54, 0.85, 1.0), (1, 56, 0.85, 0.84), (2, 57, 0.85, 0.90), (3, 59, 0.85, 0.86),
    (4, 61, 0.85, 1.00), (5, 57, 0.85, 0.84), (6, 61, 1.75, 1.06),
    (8, 62, 0.85, 1.02), (9, 57, 0.85, 0.86), (10, 62, 1.75, 1.06),
    (12, 61, 0.85, 1.00), (13, 57, 0.85, 0.86), (14, 61, 1.75, 1.06),
    (16, 54, 0.85, 1.02), (17, 56, 0.85, 0.86), (18, 57, 0.85, 0.92), (19, 59, 0.85, 0.88),
    (20, 61, 0.85, 1.04), (21, 57, 0.85, 0.86), (22, 61, 0.85, 1.02), (23, 66, 0.85, 1.10),
    (24, 64, 0.85, 1.04), (25, 61, 0.85, 0.88), (26, 57, 0.85, 0.90), (27, 61, 0.85, 0.90),
    (28, 61, 3.0, 1.12),
]

# Classic creeping ostinato bass accompaniment (B1 - F#2 alternating on quarter notes)
def schedule_orchestra():
    """Build exact timed MIDI events [(time_s, 'on'|'off', ch, note, vel)] synced to our 51.33s storyboard!"""
    events = []

    def add_note(t0, dur, ch, note, vel):
        if t0 >= DURATION_S or note < 24 or note > 108:
            return
        v = max(1, min(127, int(vel)))
        events.append((t0, "on", ch, int(note), v))
        events.append((min(DURATION_S - 0.02, t0 + max(0.04, dur)), "off", ch, int(note), 0))

    # Channel mapping (General MIDI orchestral sections):
    # ch 0: Pizzicato Strings (45) — creeping bass & sneaky pulse
    # ch 1: Bassoon (70) — quirky satirical dark melody
    # ch 2: Contrabass / Cello (42) — deep B-minor drone & march
    # ch 3: Oboe / Clarinet (68) — sharp upper satirical melody
    # ch 4: String Ensemble 1 (48) — lush dramatic swells & staccato drive
    # ch 5: French Horn (60) — ominous brass harmony
    # ch 6: Trombone / Brass Section (61) — powerful climax hits & title fanfare
    # ch 7: Timpani (47) — thunderous low orchestral beats
    # ch 8: Flute (73) — shrill chaotic upper register
    # ch 9: Percussion (GM drums: 35/36 bass drum, 38 snare, 49 crash cymbal, 51 ride/triangle)

    def play_phrase(t_start, bpm, theme, layers, vel_scale=1.0, octave_shift=0):
        eighth = 30.0 / bpm
        # Ostinato bass pulse every 2 eighth-notes (quarter beat!)
        for beat in range(16):
            tb = t_start + beat * 2 * eighth
            bass_note = 35 if beat % 2 == 0 else 42  # B1 / F#2
            if "pizz_bass" in layers:
                add_note(tb, eighth * 0.9, 0, bass_note + 12, 72 * vel_scale)
                add_note(tb, eighth * 0.9, 2, bass_note, 64 * vel_scale)
            if "timpani" in layers and beat % 2 == 0:
                add_note(tb, eighth * 1.4, 7, bass_note + 12, 85 * vel_scale)
            if "heavy_brass_pulse" in layers:
                # Staccato off-beat horns & low brass chords
                chord = [47, 50, 54] if (beat // 4) % 2 == 0 else [49, 53, 56]
                for cn in chord:
                    add_note(tb, eighth * 0.75, 5, cn, 74 * vel_scale)
            if "march_perc" in layers:
                add_note(tb, 0.1, 9, 36 if beat % 2 == 0 else 38, 82 * vel_scale)

        for step, note, dur8, acc in theme:
            tn = t_start + step * eighth
            dn = dur8 * eighth
            n = note + octave_shift
            v = 88 * vel_scale * acc
            if "pizz_mel" in layers:
                add_note(tn, dn * 0.9, 0, n, v * 0.95)
            if "bassoon" in layers:
                add_note(tn, dn * 0.85, 1, n, v * 0.92)
            if "oboe" in layers:
                add_note(tn, dn * 0.82, 3, n + 12, v * 0.84)
            if "strings" in layers:
                add_note(tn, dn * 0.92, 4, n + 12, v * 0.95)
                add_note(tn, dn * 0.92, 4, n, v * 0.78)
            if "flute" in layers:
                add_note(tn, dn * 0.8, 8, n + 24, v * 0.78)
            if "brass_mel" in layers:
                add_note(tn, dn * 0.88, 6, n + 12, v * 0.95)

        return t_start + 32 * eighth

    # --- ACT 1: OPENING WHITE VOID -> LONE RAT (1.30s–9.30s) ---
    # 1.30s..3.20s: Creeping 4-beat pizzicato B1-F#2 intro before theme enters
    t = 1.30
    intro_q = 60.0 / 108.0
    for b in range(4):
        bn = 35 if b % 2 == 0 else 42
        add_note(t + b * intro_q, 0.25, 0, bn + 12, 56)
        add_note(t + b * intro_q, 0.28, 2, bn, 48)
    t += 4 * intro_q  # ~3.52s

    # Phrase 1 (3.52s -> 12.1s, 112 BPM): Solo creeping bassoon + pizzicato as lone rat enters, sniffs, rears up, runs!
    t = play_phrase(t, 112.0, THEME_A, {"pizz_bass", "pizz_mel", "bassoon"}, vel_scale=0.68)

    # Phrase 2 (12.1s -> 19.6s, 128 BPM): Concrete grime sweeps in & uniformed student-rats flood screen -> oboe + strings join!
    t = play_phrase(t, 128.0, THEME_B, {"pizz_bass", "bassoon", "oboe", "strings", "timpani"}, vel_scale=0.80)

    # Phrase 3 (19.6s -> 26.0s, 150 BPM): Bipedal student sea -> full frantic horns, flute, marching percussion!
    t = play_phrase(t, 150.0, THEME_A, {"pizz_bass", "bassoon", "oboe", "strings", "flute", "heavy_brass_pulse", "timpani", "march_perc"}, vel_scale=0.92)

    # Phrase 4 (26.0s -> 31.6s, 172 BPM): Panning into Exam Station -> roaring accelerating climax!
    t = play_phrase(t, 172.0, THEME_B, {"pizz_bass", "oboe", "strings", "flute", "heavy_brass_pulse", "brass_mel", "timpani", "march_perc"}, vel_scale=1.05)

    # Big dramatic brass/timpani/cymbal crescendo right into the F0781 hard cut (31.6s -> 32.5s)!
    for k, tn in enumerate([31.60, 31.82, 32.04, 32.26]):
        for cn in [47, 54, 59, 62, 66]:
            add_note(tn, 0.20, 6, cn, 108 + k * 5)
            add_note(tn, 0.20, 4, cn + 12, 100 + k * 5)
        add_note(tn, 0.22, 7, 47, 118)
    add_note(32.45, 0.85, 9, 49, 115)  # Crash cymbal on hard cut F0781!

    # --- ACT 2: SHOT 2 OVERCROWDED DOORS & COMEDY GAG (33.5s–41.5s) ---
    # Drops back to sly, deadpan creeping pizzicato + cheeky oboe/bassoon during cork-popping struggle!
    t2 = 33.80
    t2 = play_phrase(t2, 134.0, THEME_A, {"pizz_bass", "pizz_mel", "bassoon", "oboe"}, vel_scale=0.66)

    # Orchestral STAB synced precisely to the sliding doors SLAMMING on the tail (F0987 = 41.08s)!
    for cn in [35, 47, 54, 59, 62]:
        add_note(41.08, 0.42, 6, cn, 116)
        add_note(41.08, 0.42, 4, cn + 12, 106)
    add_note(41.08, 0.55, 7, 47, 124)
    add_note(41.08, 0.65, 9, 49, 105)

    # --- ACT 3: DEPARTURE ROAR -> "EDUCATION" TITLE FANFARE -> NEON ESCALATOR CODA (41.8s–51.33s) ---
    # Fast racing strings/woodwinds under the departing blurred train (41.8s -> 45.8s, 184 BPM half-phrase!)
    eighth_fast = 30.0 / 184.0
    for step, note, dur8, acc in THEME_A[:20]:
        tn = 41.85 + step * eighth_fast
        add_note(tn, dur8 * eighth_fast * 0.9, 4, note + 12, 94 * acc)
        add_note(tn, dur8 * eighth_fast * 0.85, 3, note + 12, 86 * acc)
        add_note(tn, dur8 * eighth_fast * 0.85, 0, note, 84 * acc)
        if step % 2 == 0:
            add_note(tn, 0.16, 7, 47 if (step // 2) % 2 == 0 else 54, 96)

    # HUGE TRIUMPHANT-IRONIC FULL-ORCHESTRA B-MINOR HIT ON "EDUCATION" LED TITLE REVEAL (F1105 = 46.00s)!
    title_hits = [(46.00, 0.45, [35, 47, 54, 59, 62, 66, 71]), (46.52, 0.35, [35, 47, 54, 59, 62, 66]), (47.00, 1.15, [35, 47, 54, 59, 62, 66, 71])]
    for th, dh, chord in title_hits:
        for cn in chord:
            add_note(th, dh, 6, cn, 116)
            add_note(th, dh, 4, cn, 108)
            add_note(th, dh, 5, cn, 102)
        add_note(th, 0.5, 7, 47, 124)
        add_note(th, 0.9, 9, 49, 110)

    # Bright, ironic brisk woodwind/string upward-pan coda into the neon escalator (48.20s -> 51.33s)!
    play_phrase(48.25, 162.0, THEME_A[:18], {"pizz_bass", "oboe", "flute", "strings", "timpani"}, vel_scale=0.88)

    events.sort(key=lambda e: (e[0], 0 if e[1] == "off" else 1))
    return events


def render_orchestra_wav(sf2_path: str) -> np.ndarray:
    print(f"Synthesizing symphonic Mountain King using {sf2_path}...")
    synth = tsf.Synth(samplerate=SR)
    sfid = synth.sfload(sf2_path)

    programs = {
        0: (0, 45),   # Pizzicato Strings
        1: (0, 70),   # Bassoon
        2: (0, 42),   # Cello
        3: (0, 68),   # Oboe
        4: (0, 48),   # String Ensemble 1
        5: (0, 60),   # French Horn
        6: (0, 61),   # Brass Section
        7: (0, 47),   # Timpani
        8: (0, 73),   # Flute
        9: (128, 0),  # Standard GM Percussion
    }
    for ch, (bank, prog) in programs.items():
        synth.program_select(ch, sfid, bank, prog)

    events = schedule_orchestra()
    out = np.zeros((TOTAL_SAMPLES, 2), dtype=np.float32)

    cur_sample = 0
    for ev_time, kind, ch, note, vel in events:
        target = min(TOTAL_SAMPLES, int(ev_time * SR))
        if target > cur_sample:
            n = target - cur_sample
            chunk = np.frombuffer(synth.generate(n), dtype=np.float32).reshape(-1, 2)
            out[cur_sample:target] = chunk
            cur_sample = target
        if kind == "on":
            synth.noteon(ch, note, vel)
        else:
            synth.noteoff(ch, note)

    if cur_sample < TOTAL_SAMPLES:
        n = TOTAL_SAMPLES - cur_sample
        out[cur_sample:TOTAL_SAMPLES] = np.frombuffer(synth.generate(n), dtype=np.float32).reshape(-1, 2)

    # Light concert-hall stereo reverb (comb/delay taps for authentic orchestral depth!)
    rev = np.copy(out)
    for delay_ms, decay, cross in [(29, 0.24, False), (47, 0.20, True), (73, 0.16, False), (112, 0.12, True), (168, 0.08, False)]:
        d = int(delay_ms * SR / 1000.0)
        if d < TOTAL_SAMPLES:
            if cross:
                rev[d:, 0] += out[:-d, 1] * decay
                rev[d:, 1] += out[:-d, 0] * decay
            else:
                rev[d:, 0] += out[:-d, 0] * decay
                rev[d:, 1] += out[:-d, 1] * decay

    return rev * 0.72


# =============================================================================
# 2. FRAME-ACCURATE PROCEDURAL FOLEY SFX ENGINE
# =============================================================================
def synth_rat_squeak(rng, dur=0.11, f0=2900, f1=3850, f2=2450):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    env = (np.sin(np.pi * t / dur) ** 1.45) * np.exp(-t * 4.5)
    # Organic warbly breathy rodent squeak (bandpass air + slight pitch vibrato, NOT clean sine beep!)
    mid = int(n * 0.35)
    freq = np.concatenate([np.linspace(f0, f1, mid), np.linspace(f1, f2, n - mid)])
    freq += np.sin(2 * np.pi * 42.0 * t) * 140.0 + rng.normal(0, 65.0, n)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = 0.52 * np.sin(phase) + 0.16 * np.sin(2 * phase)
    breath = bandpass(rng.normal(0, 1, n).astype(np.float32), 2200, 6500) * 0.42
    return ((tone + breath) * env * 0.48).astype(np.float32)


def synth_sniff(rng, dur=0.09):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.normal(0, 1, n).astype(np.float32)
    env = np.sin(np.pi * t / dur) ** 1.4
    return bandpass(noise, 1800, 5600) * env


def synth_patter(rng, dur=0.04):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.normal(0, 1, n).astype(np.float32)
    env = np.exp(-t * 95.0)
    return bandpass(noise, 900, 4200) * env


def synth_school_bell(dur=1.45):
    """Authentic metallic institutional corridor school bell (rapid hammer strikes on steel gong!)."""
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    # Inharmonic metallic bell partials
    sig = np.zeros(n, dtype=np.float32)
    for freq, amp in [(1420, 0.50), (2890, 0.35), (4180, 0.25), (5610, 0.16), (7120, 0.08)]:
        sig += amp * np.sin(2 * np.pi * freq * t)
    # Rapid ~22 Hz electric striker clapper modulation
    clapper = 0.55 + 0.45 * np.abs(np.sin(np.pi * 22.0 * t))
    env = np.minimum(1.0, t * 25.0) * np.exp(-np.maximum(0.0, t - dur * 0.72) * 8.0)
    return (sig * clapper * env).astype(np.float32)


def synth_train_screech_and_rumble(dur=1.15):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(77)
    # Deep low subway rumble decaying as train halts
    rumble = lowpass(rng.normal(0, 1, n), 180) * np.linspace(1.0, 0.05, n)
    # Metallic steel wheel brake screech descending pitch
    f_screech = np.linspace(2650, 1920, n) + np.sin(2 * np.pi * 9 * t) * 45
    ph = 2 * np.pi * np.cumsum(f_screech) / SR
    screech = (np.sin(ph) * 0.5 + np.sin(ph * 1.49) * 0.3) * np.sin(np.pi * t / dur) ** 0.7 * 0.32
    return (rumble * 0.85 + screech).astype(np.float32)


def synth_door_hiss(dur=0.52):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(88)
    air = bandpass(rng.normal(0, 1, n), 1200, 6800)
    env = np.minimum(1.0, t * 28.0) * np.exp(-t * 4.2)
    # Pneumatic click at start
    click = np.exp(-t * 140.0) * np.sin(2 * np.pi * 260 * t) * 0.8
    return (air * env * 0.65 + click).astype(np.float32)


def synth_door_slam(dur=0.38):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(99)
    # Heavy low steel thump + metallic rattle
    thump = np.sin(2 * np.pi * np.linspace(130, 42, n) * t) * np.exp(-t * 18.0)
    rattle = bandpass(rng.normal(0, 1, n), 450, 2600) * np.exp(-t * 22.0) * 0.55
    return (thump * 0.95 + rattle).astype(np.float32)


def synth_cork_pop(dur=0.14):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    # Classic hollow resonant upward-pitch pop!
    freq = np.linspace(190, 880, n)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    env = np.exp(-t * 36.0)
    return (np.sin(ph) * env).astype(np.float32)


def synth_departure_whoosh(dur=3.65):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(123)
    noise = rng.normal(0, 1, n).astype(np.float32)
    # Low roaring train body + mid metallic rush rising then sweeping out at end!
    env = np.minimum(1.0, (t / 1.4) ** 1.2) * np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.55))
    low = lowpass(noise, 240) * 0.9
    mid = bandpass(noise, 320, 1650) * 0.45
    # Rhythmic rail clack-clack speeding up!
    clack_rate = np.linspace(3.5, 13.0, n)
    clack_ph = np.cumsum(clack_rate) / SR
    clacks = (np.sin(2 * np.pi * clack_ph) > 0.92).astype(np.float32) * bandpass(noise, 500, 2200) * 0.7
    return ((low + mid + clacks) * env).astype(np.float32)


def synth_led_flicker_zap(dur=0.16):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(333)
    buzz = (np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 360 * t)) * 0.4
    crackle = bandpass(rng.normal(0, 1, n), 2400, 8500) * np.exp(-t * 28.0)
    return ((buzz + crackle) * np.exp(-t * 14.0)).astype(np.float32)


def layer_foley_sfx(mix: np.ndarray):
    rng = np.random.default_rng(2026)

    # 1. Lone rat entry patter (F0108-F0132 = 4.46s-5.46s)
    for k in range(10):
        t = f2t(110 + k * 2.3)
        p = synth_patter(rng)
        pan = 0.25 + 0.35 * (k / 10.0)
        add_stereo(mix, p * (1 - pan), p * pan, t, gain=0.16)

    # 2. Quiet sniffing & curious squeaks while crouched & reared upright (F0138-F0184 = 5.71s-7.62s)
    for fn in [140, 146, 168, 173, 178, 183]:
        sn = synth_sniff(rng)
        add_stereo(mix, sn, sn, f2t(fn), gain=0.18)
    for fn, f0, f1 in [(164, 3300, 4600), (176, 3600, 4900)]:
        sq = synth_rat_squeak(rng, dur=0.11, f0=f0, f1=f1, f2=2900)
        add_stereo(mix, sq * 0.9, sq * 1.0, f2t(fn), gain=0.14)

    # 3. Escalating scurrying footsteps & rising chorus of frantic rat squeaks (F0196-F0700 = 8.1s-29.1s)!
    t_cur = f2t(196)
    while t_cur < f2t(695):
        prog = np.clip((t_cur - 8.1) / 18.0, 0.0, 1.0)
        step_dt = 0.17 - 0.135 * prog
        p = synth_patter(rng, dur=0.035)
        pan = rng.uniform(0.15, 0.85)
        add_stereo(mix, p * (1 - pan), p * pan, t_cur, gain=0.09 + 0.18 * prog)
        if rng.random() < (0.14 + 0.42 * prog):
            f0 = rng.uniform(2500, 3900)
            sq = synth_rat_squeak(rng, dur=rng.uniform(0.08, 0.16), f0=f0, f1=f0 * rng.uniform(1.2, 1.45), f2=f0 * 0.85)
            add_stereo(mix, sq * (1 - pan), sq * pan, t_cur, gain=0.06 + 0.11 * prog)
        t_cur += step_dt * rng.uniform(0.65, 1.35)

    # 4. Institutional SCHOOL BELL ringing as the Exam Station reveals itself (F0685 = 28.50s)!
    bell = synth_school_bell(1.42)
    add_stereo(mix, bell * 0.9, bell * 0.75, f2t(685), gain=0.22)

    # 5. Approaching Exam Train deep tunnel roar (F0712-F0780 = 29.62s-32.46s)
    n_app = int(2.9 * SR)
    app_noise = lowpass(rng.normal(0, 1, n_app).astype(np.float32), 210)
    app_env = np.linspace(0.05, 1.0, n_app) ** 1.6
    add_stereo(mix, app_noise * app_env, app_noise * app_env, f2t(712), gain=0.38)

    # 6. Shot 2 Cut (F0781 = 32.50s): Train braking screech to exact halt on F0803 (33.42s)!
    screech = synth_train_screech_and_rumble(1.05)
    add_stereo(mix, screech, screech, f2t(781), gain=0.34)

    # 7. Sliding doors HISS open (F0809 = 33.67s)
    hiss = synth_door_hiss(0.55)
    add_stereo(mix, hiss, hiss, f2t(809), gain=0.36)

    # 8. Cork-popping student-rat comedic strain squeaks + POP! (F0865-F0915)
    for fn, f0 in [(868, 2800), (878, 3200), (894, 3500), (900, 3900)]:
        sq = synth_rat_squeak(rng, dur=0.16, f0=f0, f1=f0 * 1.35, f2=f0 * 0.78)
        add_stereo(mix, sq, sq, f2t(fn), gain=0.20)
    pop = synth_cork_pop(0.14)
    add_stereo(mix, pop, pop, f2t(905), gain=0.45)
    yelp = synth_rat_squeak(rng, dur=0.24, f0=4200, f1=5100, f2=2200)
    add_stereo(mix, yelp, yelp, f2t(907), gain=0.24)

    # 9. Sliding doors SLAM shut (F0979 hiss -> F0987 heavy metal slam!) + pinched-tail SQUEEEAK!
    hiss2 = synth_door_hiss(0.35)
    add_stereo(mix, hiss2, hiss2, f2t(979), gain=0.28)
    slam = synth_door_slam(0.42)
    add_stereo(mix, slam, slam, f2t(987), gain=0.52)
    pinch_sq = synth_rat_squeak(rng, dur=0.32, f0=4100, f1=5400, f2=3200)
    add_stereo(mix, pinch_sq, pinch_sq, f2t(987), gain=0.28)

    # 10. Departing Exam Train accelerating roar (F0999-F1084 = 41.58s-45.12s)
    whoosh = synth_departure_whoosh(3.62)
    add_stereo(mix, whoosh * 0.88, whoosh * 1.0, f2t(999), gain=0.46)

    # 11. Electrical LED Flicker ZAP/CLICK synced precisely to F1137 (47.33s)!
    zap = synth_led_flicker_zap(0.18)
    add_stereo(mix, zap, zap, f2t(1137), gain=0.24)


def main():
    sf2 = find_sf2()
    mix = render_orchestra_wav(sf2)
    layer_foley_sfx(mix)

    # Clean fade-out on final 0.15s to avoid clicks at loop/end boundary
    fade_n = int(0.12 * SR)
    mix[-fade_n:, 0] *= np.linspace(1.0, 0.0, fade_n)
    mix[-fade_n:, 1] *= np.linspace(1.0, 0.0, fade_n)

    # Mastering soft limiter + peak normalization to -1.2 dBFS
    peak = float(np.max(np.abs(mix))) + 1e-9
    mix = np.tanh((mix / peak) * 1.25) / math.tanh(1.25) * 0.88

    pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(str(OUT_WAV), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    print(f"Saved synchronized symphonic + Foley audio: {OUT_WAV} ({DURATION_S:.2f}s, {OUT_WAV.stat().st_size / 1e6:.2f} MB)")


if __name__ == "__main__":
    main()
