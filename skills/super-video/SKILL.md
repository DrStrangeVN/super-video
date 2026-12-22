---
name: super-video
description: Unified AI video production, editing, programmatic motion, and NLE automation router. Covers HyperFrames (HTML/CSS/GSAP), Muse code-to-video (blind QA loop), Remotion, Video Shotcraft, Explainer Video Studio (132 YouTube 3D/Canvas styles), Motionmaxxing, Vibe Motion, Magic UI, Manim/Motion Canvas, auto-editor, SeeCut, Editroom/CapCut/JianYing, DaVinci Resolve/Premiere MCP, Google Flow (Veo/Omni), Faster-Whisper, Real-ESRGAN/Colab GPU, and Trí's production packs.
---

# super-video

One entry point for all video creation, editing, motion design, AI video generation, and NLE timeline workflows. Never load every engine at once, never edit files inside `engines/` (they are auto-synced from upstream), and always respect `overrides/preferences.md`.

`<super-video-dir>` is the directory containing this `SKILL.md`. Resolve all relative paths from `<super-video-dir>`.

## Rule 0 — Progressive Disclosure & Overrides

1. Read `overrides/preferences.md` first.
2. Match the request to **one** primary lane in the table below.
3. Read **only** that lane's entry file (`SKILL.md` or `INDEX.md` -> specific sub-skill) before running tools or writing code. Only load a second engine when executing a hybrid chain.

## 9-Lane Auto-Routing Table

| Lane | Target / Intent | Entry File to Read | Notes |
|---|---|---|---|
| **1A: HyperFrames** | Code-driven HTML/CSS/GSAP video, motion graphics, product launch promos, slideshows, style sampling | `engines/hyperframes/INDEX.md` | Also check `engines/hyperframes-launches/INDEX.md` for HeyGen launch shot-sequencing patterns |
| **1B: Muse Code-to-Video** | Pure `f(t)` HTML/Canvas/SVG videos with strict blind-reviewer QA loop, built-in SFX kit & LUFS mastering | `engines/muse-code-to-video/SKILL.md` | Uses `new.py`, `render.mjs`, `sfx.py`, `mix.py`, `vqa.py` |
| **1C: Remotion** | React-based programmatic video, long-form data stories, dynamic SaaS templates, maps, captions | `engines/remotion/INDEX.md` | Official 14-skill suite (`remotion-dev/skills`) |
| **1D: Video Shotcraft & Anything2Explainer** | Product promos (124 shot cards, Ink Press) & black-canvas narrated Remotion explainers (chapter progress bar) | `engines/video-shotcraft/SKILL.md` · `engines/anything2explainer/SKILL.md` | Upstream Remotion craft + beat sync |
| **1E: Explainer Video Studio** | 132 deterministic Three.js/WebGL/Canvas YouTube 3D & explainer styles (Vox, Kurzgesagt, Fern, 3B1B, dev 3D launches), dual 16:9/9:16 `readcheck` QA, procedural Foley + `-14 LUFS`, editable thumbnails | `engines/explainer-video/skills/explainer-video/SKILL.md` | Pure code (`$0` AI cost); follow `overrides/preferences.md` (no upstream sponsor promos) |
| **2: Motion Craft & Effects** | Anti-slop polish (`motionmaxxing`), individual effects/SFX (`vibe-motion`), SaaS UI (`magicui`), **Motion Blueprints** (`motion-blueprints`: MotionVid 205 + Jitter UI/Morph + ReactBits code components + Remotion 20 starters), math/code explainers (`manim`, `motion-canvas`) | `engines/motionmaxxing/SKILL.md` · `engines/vibe-motion/INDEX.md` · `engines/magicui/SKILL.md` · `companions/motion-blueprints/SKILL.md` · `companions/manim-motion-canvas/SKILL.md` | Pick 1 sub-skill or 1 blueprint category matching the brief |
| **3: Footage & Auto-Cut** | Talking-head auto-editing (`seecut`, `video-use`), silence/dead-air removal + NLE XML (`auto-editor`), CapCut/JianYing draft generation, macOS Editroom 40+ MCP | `engines/video-use/SKILL.md` · `engines/auto-editor/INDEX.md` · `engines/seecut/SKILL.md` · `companions/capcut-jianying/SKILL.md` · `companions/editroom/SKILL.md` | `seecut` watches its own cut; `auto-editor` exports FCPXML/Premiere/Resolve |
| **4: AI Video Gen & B-Roll** | Google Flow Veo 3.1 / Omni / Nano Banana MCP (`gflow-cli`), paper-collage B-roll (`gbro-collage-broll`), Muse Video prompting/short films, model-specific prompting | `engines/gflow-cli/INDEX.md` · `engines/gbro-collage-broll/SKILL.md` · `engines/muse-video-prompt/SKILL.md` · `engines/muse-animated-short/SKILL.md` · `engines/dnd-packs/INDEX.md` | In `dnd-packs/INDEX.md`, open only `ai-prompting/*` |
| **5: Pro NLE MCP Control** | Direct timeline editing, color grading, Fusion, audio, conform & delivery inside DaVinci Resolve Studio or Adobe Premiere Pro | `engines/davinci-resolve-mcp/INDEX.md` · `engines/premiere-pro-mcp/SKILL.md` | Requires host NLE + MCP bridge active |
| **6: Audio, Fast Render & Cloud GPU** | Hardware HTML/WebGL/Explainer->MP4 (`fast-render` / `super-video-render` + `h264_videotoolbox`), Faster-Whisper timestamps, Real-ESRGAN 4K, Colab GPU offload, FFmpeg/LUFS | `companions/fast-render/SKILL.md` · `engines/colab-operator/SKILL.md` · `companions/whisper-esrgan-colab/SKILL.md` · `engines/dnd-packs/INDEX.md` | Use `super-video-render` for fast local MP4 exports; open `post-audio-sub/*` in `dnd-packs` |
| **7: Trí Production Packs** | Học Bóng Rổ vertical motion (`motion-video`), BĐS OSM dark map (`local-real-estate-video`), VieNeu TTS, `dark-wisdom`, `magic-moment-video`, `opuscar` (16 styles), `opus55`, 12 vertical templates, 6 UGC modes, YouTube growth | `engines/dnd-packs/INDEX.md` | Read `core-workflows/`, `opuscar/`, `opus55/`, `templates-vertical/`, or `youtube-growth/` as needed |
| **Cross-Link: Video Forensics** | Shot-by-shot teardown of a reference video (filmed vs AI vs 3D vs coded), audio stems, remake blueprint | `engines/hyperframes/skills/reverse-any-video/SKILL.md` (or invoke `/super-rea` Lane 3 `rea-video`) | Use `rea-video` when full `VIDEO.md` forensics is needed |

## Hybrid Chaining Patterns

- **Motion Blueprints -> Code Video:** Pick a blueprint/component in Lane 2 (`companions/motion-blueprints/INDEX.md` -> 1 source & 1 category `.md`) → rebuild cleanly without watermarks in Lane 1A (`hyperframes`), Lane 1B (`muse-code-to-video`), or Lane 1C (`remotion`).
- **Remake a reference video:** `/super-rea` Lane 3 (`rea-video`) for shot timestamps & style → Lane 1A (`hyperframes`) or 1B (`muse-code-to-video`) or 1C (`remotion`) to rebuild cleanly.
- **Talking-head + word-synced motion B-roll:** Lane 6 (`whisper-esrgan-colab` / Faster-Whisper) for millisecond timestamps → Lane 3 (`seecut` or `auto-editor`) to tighten speech → Lane 4 (`gbro-collage-broll` / `gflow-cli`) + Lane 2 (`vibe-motion`) for overlays → Lane 3 (`capcut-jianying`) or Lane 5 (`davinci-resolve-mcp`) for final timeline polish.
- **Heavy AI restore / upscale / transcription:** Offload `Real-ESRGAN` or large `faster-whisper` batches to Colab L4/A100 via Lane 6 (`engines/colab-operator/SKILL.md`).
- **Codebase / topic -> 3D YouTube explainer (`$0` AI cost):** Lane 1E (`explainer-video`) with dual-aspect (`16:9` + `9:16`) `readcheck.mjs` collision/motion QA + procedural Foley (`-14 LUFS`); escalate only realistic/presenter scenes to Lane 4 (`gflow-cli` / Veo) instead of external third-party sponsor fallbacks.
- **Fast HTML/WebGL/Explainer -> MP4:** Author in Lane 1A/1B/1C/1D/1E (pass `readcheck.mjs` or `vqa.py` first) → export via `super-video-render` (`companions/fast-render/SKILL.md`, `h264_videotoolbox` + `--daemon` for batches; Colab T4 `nvenc` for heavy 3D queues).
- **Trí production channel runs:** Start in `overrides/preferences.md` + Lane 7 (`dnd-packs/core-workflows/`), pull motion/QA patterns from Lane 1A/1B/1D/1E as needed, and verify final loudness (`-14 LUFS`) + visual frames before handoff.

## Maintenance

- Health check: `super-video-doctor`
- Fast hardware render: `super-video-render --help`
- Pull repo & re-sync upstreams: `super-video-update --sync`
- Refresh 4-source blueprints: `super-video-sync --blueprints`
- Sync one engine: `super-video-sync --engine <name>`
