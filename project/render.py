#!/usr/bin/env python3
"""
High-Speed Headless Chromium -> FFmpeg 1920x1080 @ 24fps Production Renderer
Supports:
  --preview           Render 12 hero verification keyframes + side-by-side comparison sheet vs reference.mp4
  --frames 130,730    Render specific 1-indexed frame numbers as 1080p PNGs
  --full              Render all 1,232 frames piping raw PNG/JPEG frames directly into FFmpeg bt709 H.264 MP4
  --audio <wav>       Mux synchronized audio track into final MP4
"""

import argparse
import base64
import functools
import http.server
import os
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

PROJECT_DIR = Path(__file__).resolve().parent
ENGINE_DIR = PROJECT_DIR / "engine"
PREVIEW_DIR = PROJECT_DIR / "preview"
REPO_DIR = PROJECT_DIR.parent
DEFAULT_OUT = REPO_DIR / "education_part1.mp4"
DEFAULT_AUDIO = PROJECT_DIR / "audio" / "education_part1_audio.wav"

PREVIEW_FRAMES = [130, 165, 355, 450, 580, 730, 785, 865, 909, 988, 1050, 1120, 1220]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_local_server(directory: Path):
    handler = functools.partial(QuietHandler, directory=str(directory))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def build_preview_sheet(frame_nums, out_dir: Path):
    cols = 4
    rows = (len(frame_nums) + cols - 1) // cols
    tw, th = 640, 360
    sheet = Image.new("RGB", (cols * tw, rows * th), (15, 15, 15))
    draw = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
    except Exception:
        font = ImageFont.load_default()

    for idx, fn in enumerate(frame_nums):
        p = out_dir / f"edu_F{fn:04d}.png"
        if not p.exists():
            continue
        im = Image.open(p).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        r, c = divmod(idx, cols)
        x0, y0 = c * tw, r * th
        sheet.paste(im, (x0, y0))
        draw.rectangle([x0 + 4, y0 + 4, x0 + 210, y0 + 34], fill=(0, 0, 0))
        draw.text((x0 + 10, y0 + 7), f"F{fn:04d} ({(fn - 1) / 24:.2f}s)", fill=(255, 220, 70), font=font)
        draw.rectangle([x0, y0, x0 + tw - 1, y0 + th - 1], outline=(60, 60, 60), width=1)

    sheet_path = out_dir / "preview_contact_sheet.jpg"
    sheet.save(sheet_path, quality=90)
    print(f"Saved preview sheet: {sheet_path}")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--preview", action="store_true", help="Render hero keyframes to preview/")
    parser.add_argument("--frames", type=str, default="", help="Comma-separated frame numbers")
    parser.add_argument("--full", action="store_true", help="Render all 1,232 frames to MP4")
    parser.add_argument("--start", type=int, default=1)
    parser.add_argument("--end", type=int, default=1232)
    parser.add_argument("--out", type=str, default=str(DEFAULT_OUT))
    parser.add_argument("--audio", type=str, default=str(DEFAULT_AUDIO))
    args = parser.parse_args()

    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    httpd, port = start_local_server(ENGINE_DIR)
    url = f"http://127.0.0.1:{port}/index.html"

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                "--use-gl=angle",
                "--use-angle=swiftshader-webgl",
                "--enable-unsafe-swiftshader",
                "--disable-dev-shm-usage",
            ],
        )
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.on("pageerror", lambda err: print("PAGE ERROR:", err, file=sys.stderr))
        page.on("console", lambda msg: print("CONSOLE:", msg.text, file=sys.stderr) if msg.type == "error" else None)
        page.goto(url, wait_until="networkidle")
        page.wait_for_function("() => window.__ENGINE_READY === true", timeout=15000)

        if args.preview or args.frames:
            fnums = [int(x.strip()) for x in args.frames.split(",") if x.strip()] if args.frames else PREVIEW_FRAMES
            t0 = time.time()
            for fn in fnums:
                page.evaluate("(f) => window.__renderFrame(f)", fn)
                out_png = PREVIEW_DIR / f"edu_F{fn:04d}.png"
                page.screenshot(path=str(out_png), type="png")
                print(f"Rendered preview F{fn:04d} -> {out_png.name}")
            print(f"Rendered {len(fnums)} preview frames in {time.time() - t0:.2f}s")
            build_preview_sheet(fnums, PREVIEW_DIR)

        if args.full:
            out_path = Path(args.out)
            audio_path = Path(args.audio)
            has_audio = audio_path.exists()
            print(f"Rendering full video F{args.start:04d}..F{args.end:04d} -> {out_path} (audio={has_audio})")

            cmd = [
                "ffmpeg", "-y", "-v", "warning",
                "-f", "image2pipe",
                "-vcodec", "mjpeg",
                "-framerate", "24",
                "-i", "-",
            ]
            if has_audio:
                cmd += ["-i", str(audio_path)]

            cmd += [
                "-c:v", "libx264",
                "-preset", "slow",
                "-crf", "22",
                "-maxrate", "7M",
                "-bufsize", "14M",
                "-pix_fmt", "yuv420p",
                "-colorspace", "bt709",
                "-color_primaries", "bt709",
                "-color_trc", "bt709",
                "-movflags", "+faststart",
            ]
            if has_audio:
                cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-shortest"]
            cmd += [str(out_path)]

            proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
            t0 = time.time()
            total = args.end - args.start + 1
            for idx, fn in enumerate(range(args.start, args.end + 1), start=1):
                # Render frame & grab high-quality JPEG directly from canvas (fast & crisp!)
                b64 = page.evaluate("""(f) => {
                    window.__renderFrame(f);
                    return document.getElementById('stage').toDataURL('image/jpeg', 0.96).slice(23);
                }""", fn)
                proc.stdin.write(base64.b64decode(b64))
                if idx % 100 == 0 or idx == total:
                    elapsed = time.time() - t0
                    fps = idx / max(elapsed, 0.01)
                    eta = (total - idx) / max(fps, 0.01)
                    print(f"  Frame {fn:04d}/{args.end:04d} ({idx}/{total}) | {fps:.1f} fps | elapsed {elapsed:.1f}s | ETA {eta:.1f}s", flush=True)

            proc.stdin.close()
            rc = proc.wait()
            if rc != 0:
                raise RuntimeError(f"FFmpeg exited with code {rc}")
            print(f"DONE! Rendered {out_path} ({out_path.stat().st_size / 1e6:.2f} MB) in {time.time() - t0:.1f}s")

        browser.close()
    httpd.shutdown()


if __name__ == "__main__":
    main()
