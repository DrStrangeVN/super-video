# super-video

Unified AI video production, programmatic motion, automated editing, and NLE-control meta-skill hub. One `/super-video` entry point routes across 9 specialized lanes while keeping every upstream engine cleanly vendored and automatically synced.

## Architecture

```text
super-video/
├── sources.json                        # Upstream manifest (git repos, sparse paths, local Muse snapshot, tracked runtimes)
├── sources.lock.json                   # Deterministic locked commits, versions & file counts
├── UPSTREAM-WATCH.md                   # Auto-generated upstream status table (engines + runtime SHAs)
├── skills/super-video/
│   ├── SKILL.md                        # Thin router (< 8 KB): 9-lane auto-routing + hybrid chains
│   ├── overrides/
│   │   ├── preferences.md              # User-owned production rules (never overwritten by sync)
│   │   └── local-skills/               # Staging drop-zone for local-only skills
│   ├── companions/                     # Maintained wrappers & pattern libraries
│   │   ├── editroom/SKILL.md           # macOS Editroom (40+ MCP timeline tools)
│   │   ├── capcut-jianying/SKILL.md    # pyJianYingDraft & pyCapCut draft export
│   │   ├── manim-motion-canvas/SKILL.md# ManimCommunity / 3b1b / Motion Canvas guide
│   │   ├── whisper-esrgan-colab/SKILL.md # Faster-Whisper + Real-ESRGAN + Colab L4/A100
│   │   ├── fast-render/SKILL.md        # Unified hardware HTML/WebGL/Explainer->MP4 (seek2mp4 + VideoToolbox)
│   │   └── motion-blueprints/          # Unified motion library (MotionVid + Jitter + ReactBits + Remotion starters)
│   └── engines/                        # Read-only vendored upstream snapshots (auto-synced)
├── scripts/
│   ├── sync.mjs                        # Sparse-clone & sync engines, generate INDEX.md & UPSTREAM-WATCH.md
│   ├── fast-render.mjs                 # Unified super-video-render CLI (HTML/HTTP/Remotion/HyperFrames/Explainer)
│   ├── recommend.mjs                   # Intent recommender CLI (super-video-recommend)
│   ├── install.sh                      # Symlink skill across agents + archive conflicting duplicates + install CLI wrappers
│   ├── update.sh                       # Pull latest repo + optional upstream sync + doctor
│   └── doctor.sh                       # Verify symlinks, engines, companions, and local video runtimes
└── .github/workflows/
    ├── validate.yml                    # Validates router size, frontmatter, companions, and lockfile on push/PR
    └── upstream-sync.yml               # Daily scheduled upstream sync -> PR
```

## 9-Lane Coverage

| Lane | Engines / Companions | Focus |
|---|---|---|
| **1A** | `hyperframes` + `hyperframes-launches` | HTML/CSS/GSAP programmatic video & HeyGen launch shot-sequencing index |
| **1B** | `muse-code-to-video` | Pure `f(t)` starter + `sfx.py`/`mix.py` + blind-reviewer `vqa.py` QA loop |
| **1C** | `remotion` | Official 14-skill React video suite (`remotion-dev/skills`) |
| **1D** | `video-shotcraft` + `anything2explainer` | 124 shot cards, Ink Press template, real UI capture, beat sync & black-canvas narrated Remotion explainers |
| **1E** | `explainer-video` | 132 deterministic Three.js/WebGL/Canvas YouTube 3D & dev launch styles, dual-aspect `readcheck` QA, procedural Foley + `-14 LUFS`, editable thumbnails |
| **2** | `motionmaxxing`, `vibe-motion`, `magicui`, `motion-blueprints`, `manim-motion-canvas` | Anti-slop motion polish, 17 effects, SaaS UI, MotionVid + Jitter + ReactBits + Remotion starters, math/code explainers |
| **3** | `video-use`, `auto-editor`, `seecut`, `capcut-jianying`, `editroom` | Talking-head auto-cut, silence stripping, NLE XML & CapCut/JianYing drafts, macOS Editroom MCP |
| **4** | `gflow-cli`, `gbro-collage-broll`, `muse-video-prompt`, `muse-animated-short`, `ai-prompting` | Google Flow (Veo 3.1 / Omni / Nano Banana MCP), paper-collage B-roll, Muse Video & model prompting |
| **5** | `davinci-resolve-mcp`, `premiere-pro-mcp` | Direct timeline, color, audio & delivery automation via MCP |
| **6** | `fast-render`, `colab-operator`, `whisper-esrgan-colab`, `post-audio-sub` | Hardware HTML/WebGL/Explainer->MP4 (`super-video-render` / `seek2mp4` + `h264_videotoolbox`), Faster-Whisper, Real-ESRGAN on Colab L4/A100, FFmpeg & `-14 LUFS` |
| **7** | `dnd-packs` (`core-workflows`, `opuscar`, `opus55`, `templates-vertical`, `youtube-growth`) | Production channel packs, 16 Opuscar styles, Opus55 packs, 12 vertical templates, 6 UGC modes, YT growth |

> Video reverse-engineering / shot-by-shot forensics cross-links to `/super-rea` (Lane 3 `rea-video`) or `engines/hyperframes/skills/reverse-any-video/SKILL.md`.

## Installation (macOS / Shared Agents)

```bash
git clone https://github.com/DrStrangeVN/super-video.git
cd super-video
./scripts/install.sh
```

`install.sh` symlinks `skills/super-video` into `~/.agents/skills/super-video`, `~/.gemini/config/skills/super-video`, `~/.claude/skills/super-video`, and `~/.codex/skills/super-video` (if present), backs up conflicting standalone video skills to `~/.agents/.skills-backup-super-video-<timestamp>/`, and installs CLI helpers in `~/.local/bin/`:
- `super-video-doctor`
- `super-video-update`
- `super-video-sync`
- `super-video-recommend`
- `super-video-render`

## Daily Usage & Maintenance

Invoke `/super-video <goal>` in any coding agent.

```bash
super-video-doctor             # Check symlinks, locked engines, companions, and local runtimes
super-video-render --explainer macbook-3d-showcase -o demo.mp4 --aspect 16:9  # Fast VideoToolbox MP4 render
super-video-update --sync      # Pull latest super-video + re-sync upstream engines locally
super-video-sync --engine remotion  # Sync a single upstream engine
super-video-sync --blueprints       # Refresh MotionVid + Jitter + ReactBits + Remotion starters
super-video-sync --validate         # Offline integrity & schema check
```

## Upstream Sync Design

- **Git engines** sync via shallow sparse-checkout (`--depth 1 --filter=blob:none`) into `skills/super-video/engines/<name>/`, stripping demo images/GIFs/audio/video and files > 2 MB during sync so the repository stays lean (~10–15 MB) while preserving 100% of skills and executable scripts.
- **`muse-code-to-video`** syncs from the local Muse Core bundle when running on a machine with Muse installed, and preserves its vendored snapshot automatically in CI (`--ci`).
- **Tracked runtime repositories** (`remotion`, `motion-canvas`, `GSAP`, `ManimCommunity`, `3b1b/manim`, `Editroom`, `pyJianYingDraft`, `pyCapCut`, `faster-whisper`, `Real-ESRGAN`, `react-bits`, `seek2mp4`) are checked via `git ls-remote` on every sync and logged in `UPSTREAM-WATCH.md`.
- User customizations belong strictly in `skills/super-video/SKILL.md`, `skills/super-video/overrides/`, and `skills/super-video/companions/` so upstream updates never overwrite local rules.
