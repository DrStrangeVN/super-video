# super-video — Trí Production Overrides & Preferences

This file is user-owned and **never overwritten** by `scripts/sync.mjs`. Read it before executing any production task.

## 1. Standing Channel & Format Standards

- **Kênh Học Bóng Rổ (Vertical 9:16):**
  - Minimum duration: **>= 60 seconds** (`1080x1920`).
  - Engine: `motion-video` (`engines/dnd-packs/core-workflows/motion-video/SKILL.md`) using HyperFrames + GSAP, karaoke captions, ~120 BPM music bed.
  - Voice: **VieNeu TTS** (`vieneu-tts` / `vieneu-api-client`), production voice **"Nam - Nhật Phong"**.
  - Loudness target: **−14 LUFS** integrated (true peak <= -1.0 dBTP).
- **Bất Động Sản (`local-real-estate-video`):**
  - Vertical `9:16`, dark OSM map + animated white-dot route (all routes), verified real location metrics only (never invent distances or amenities).
- **Video Ngang Bóng Rổ (16:9 — 5-Engine Law):**
  - Lock **1 of 5 engines** at the script stage before building:
    1. `Whiteboard` (`whiteboard-handdraw-video`)
    2. `Manim` (`math-explainer-3b1b-video` / `companions/manim-motion-canvas`)
    3. `Isometric` (`isometric-system-video`)
    4. `Animated Lecture` (`animated-lecture-video`)
    5. `Telestrator` (`opuscar-telestrator`)
- **Dark Wisdom (`dark-wisdom`):**
  - Long-form Vietnamese philosophical/tactical storytelling, voice **"Đời - Nam"** (VieNeu).

## 2. Core Daily Skills (Never Break)

Preserve exact behavior and conventions of:
- `motion-video`, `local-real-estate-video`, `vieneu-tts`, `vieneu-api-client`
- `video-shotcraft`, `remotion-general`, `hyperframes-general`
- `opuscar-telestrator`, `dark-wisdom`, `magic-moment-video`

## 3. Quality & Delivery Gate

- Render fresh from scratch before claiming completion.
- Inspect contact sheets / extracted key frames visually (use `muse-code-to-video`'s `vqa.py` blind reviewer loop when running Lane 1B).
- Verify zero leftover placeholder text, accurate Vietnamese diacritics, title-safe framing inside 9:16 feeds, and `-14 LUFS` audio mastering.

## 4. Pending Local-Only Skills (From Muse Sandbox)

The following 9 skills noted in `video-skills-inventory.md` live in Muse's sandbox (`~/workspace/custom-skills/`) and were not yet pushed to `DrStrangeVN/dnd-skill-library` at bootstrap time:
- `directing-stickman-videos`
- `higgsfield-shorts-ad`
- `higgsfield-video-explainer`
- `higgsfield-youtube-thumbnail`
- `horizontal_basketball_engine_router`
- `muse-video-pipeline-orchestrator`
- `reel-background-music`
- `saves-to-content-plan`
- `taste`

Once pushed to `dnd-skill-library`, add them to `sources.json` under `dnd-packs` (or drop copies into `overrides/local-skills/`) and run `super-video-sync`.
