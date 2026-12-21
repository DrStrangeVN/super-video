---
name: super-video-fast-render
description: Unified hardware-accelerated HTML/HTTP/WebGL/Remotion/HyperFrames/Explainer-Video to MP4 rendering using patched seek2mp4 with macOS Apple Silicon h264_videotoolbox, warm Electron daemon, WASM motion blur, and Colab T4 NVENC offload.
---

# Fast Render Companion (`super-video-render` / `seek2mp4`)

Use this companion whenever rendering HTML, CSS, GSAP, Canvas 2D, SVG, Three.js/WebGL, `<video>`, HyperFrames, Remotion bundles, Muse `code-to-video`, Video Shotcraft, or `explainer-video` (132 styles) to MP4 faster than sequential Playwright/Puppeteer screenshot loops.

## Why `super-video-render` Wins on Apple Silicon

- **Hardware encoding (`h264_videotoolbox`, NV12):** Patched `seek2mp4` (`~/Projects/seek2mp4`) auto-detects macOS `h264_videotoolbox` on Apple Silicon with native NV12 pixel format, BT.709 TV-range VUI metadata, and H.264 SEI NAL type-6 stripping (`-bsf:v filter_units=remove_types=6`) for **100% bit-exact SHA-256 deterministic MP4s** across cold, warm, and multi-worker runs.
- **P-core sweet spot:** Auto-defaults to **4 parallel Electron workers** on 10-core Apple M1 Pro (8P+2E) instead of oversubscribing E-cores and saturating the Media Engine.
- **Zero-JPEG raw YUV pipeline:** Captures BGRA directly from Chromium/Metal, converts RGBA -> BT.709 YUV420p via Rust/WASM SIMD (`--subframes N` for linear-light motion blur), and pipes straight to FFmpeg VideoToolbox without JPEG encode/decode round-trips.
- **Measured M1 Pro speedups (`[VERIFIED]`):**
  - `explainer-video` 3D Three.js (`1080p30, 6s`): `11.07s` (Playwright) -> `6.06s` cold / `4.55s` warm (`2.43x` faster)
  - 3D WebGL (`1080p60, 6s`): `10.13s` (x264) -> `5.30s` cold (`67.9 fps`, `1.91x` faster)
  - Canvas motion reel (`1080p60, 6s`): `8.76s` (x264) -> `5.18s` cold / `4.15s` warm (`86.8 fps`, `1.45x` realtime)
  - Vertical DOM (`1080x1920@60, 6s`): `8.57s` (x264) -> `6.12s` cold / `4.60s` warm (`78.2 fps`, `49.37 dB` PSNR vs x264)

## One-Time Setup & Health Check

```bash
# Install patched macOS Apple Silicon fork (includes h264_videotoolbox + deterministic SEI stripping)
git clone https://github.com/DrStrangeVN/seek2mp4.git ~/Projects/seek2mp4
cd ~/Projects/seek2mp4 && npm install && npm run build
super-video-render setup
super-video-doctor
```

> Portable patch file also bundled at `companions/fast-render/patches/0001-macos-h264-videotoolbox.patch` (`git apply` / `git am` onto upstream `TongDucThanhNam/seek2mp4` when rebasing future releases).

## Unified Render Recipes

### 1. Explainer Video Studio (All 132 Styles + Custom `ExplainerStage` HTML)

`--explainer` spins up a local HTTP server with automatic `/node_modules/three` mounting (from `~/.cache/doorlessai/explainer-video/node_modules`), auto-reads `duration` from `new ExplainerStage(...)`, sets `aspect` + `capture=1`, and renders via `window.seekTo(t)`:

```bash
# Built-in style slug (16:9 horizontal, auto-reads duration)
super-video-render --explainer macbook-3d-showcase -o output.mp4 --aspect 16:9

# Vertical 9:16 with pre-mixed -14 LUFS audio
super-video-render --explainer vox-halftone -o short.mp4 --aspect 9:16 --audio mix.wav

# Custom HTML file built with ExplainerStage
super-video-render --explainer ./my-explainer/index.html -o final.mp4 --aspect 16:9 --duration 20 --audio master.wav
```

> Always run `explainer-video`'s `readcheck.mjs` dual-aspect QA gate **before** final render — `super-video-render` accelerates MP4 encoding, it does not replace layout/collision QA.

### 2. HyperFrames (`motion-video` Học Bóng Rổ), Muse `code-to-video`, & Standalone HTML/GSAP/Canvas/WebGL

`seek2mp4` auto-detects `window.seek(t)`, `window.seekTo(t)`, HyperFrames (`__hyperframes`), GSAP/Web Animations, `<video>`/`<audio>`, and virtual-time `requestAnimationFrame`:

```bash
# Vertical 9:16 60fps with VieNeu TTS + BGM mixed track
super-video-render ./scene/index.html -o hoc-bong-ro.mp4 --aspect 9:16 --fps 60 --duration 65 --audio master-14lufs.wav

# Arbitrary local dev server URL (Next.js / Vite / static HTTP)
super-video-render "http://127.0.0.1:4173/scene.html" -o out.mp4 --aspect 16:9 --fps 60 --duration 12

# Cinematic motion blur (4 WASM linear-light subframes per output frame)
super-video-render ./scene.html -o smooth.mp4 --aspect 16:9 --fps 60 --duration 10 --subframes 4 --shutter 0.5
```

### 3. Remotion & Video Shotcraft Bundles

Build the Remotion bundle once, then render via `seek2mp4`'s native Remotion seek driver:

```bash
npx remotion bundle src/index.ts --out-dir ./build
super-video-render ./build -o promo.mp4 --seek remotion --composition Main --props props.json --aspect 16:9 --fps 30 --duration 15
```

### 4. Batch Rendering with Warm Daemon (`--daemon`)

For batches (multi-scene renders, A/B variants, or channel queues), keep the Electron worker pool warm to save ~1.5s cold boot per clip:

```bash
super-video-render daemon start
super-video-render ./clip-01.html -o out-01.mp4 --aspect 9:16 --fps 60 --duration 10 --daemon
super-video-render ./clip-02.html -o out-02.mp4 --aspect 9:16 --fps 60 --duration 10 --daemon
super-video-render daemon stop
```

### 5. Encoder & Speed Tuning

| Need | Flags |
|---|---|
| Default M1 Pro (fastest balanced, bit-exact) | *(no extra flags — auto `videotoolbox`, 4w, `nv12`, `balanced`)* |
| Max batch throughput (1 segment/worker, ~6–9% faster) | `--segment-seconds auto --daemon` |
| Highest fidelity / dark gradients | `--preset quality` (enables VideoToolbox `-spatial_aq 1`, `-q:v 78`) |
| Software reference encode (CPU `libx264`) | `--encoder x264 --crf 16` |
| Live streaming fMP4 to stdout / FFmpeg pipe | `-o - --format fmp4 --chunk-frames 15` |
| Static poster / single-frame hold | `--allow-static` |

### 6. Google Colab T4 GPU Offload (Heavy 3D / Long Batches)

When rendering dozens of heavy Three.js/WebGL clips or 4K scenes, combine Lane 6 (`engines/colab-operator/SKILL.md`) with `seek2mp4` on a Colab T4/L4 GPU:

1. Upload the self-contained HTML bundle to Colab via `colab-operator`.
2. Run `npx seek2mp4 setup` (auto-detects Linux `h264_nvenc` + NVIDIA hardware WebGL via Vulkan/EGL).
3. Render with `npx seek2mp4 render scene.html -o out.mp4 --encoder nvenc --segment-seconds auto --workers 4` and download the MP4.

## Pre-Delivery Checklist

- Inspect rendered key frames / contact sheet visually (plus `readcheck.mjs` for Lane 1E or `vqa.py` for Lane 1B).
- Verify audio loudness at `-14 LUFS` (true peak `<= -1.0 dBTP`) before final delivery.
- Verify `ffprobe` reports `h264`, `yuv420p`, `bt709`, and exact expected duration/frame count.
