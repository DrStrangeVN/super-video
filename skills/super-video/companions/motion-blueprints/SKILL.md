---
name: motion-blueprints
description: Unified catalog of motion graphics blueprints and runnable React/GSAP components from 4 top sources — MotionVid.ai (205 choreography blueprints), Jitter.video (SaaS UI, morphing, Config-style patterns), ReactBits (code-ready animated text/shaders/UI components), and Remotion official starters (code-hike, audiogram, Three.js, Skia, TikTok). Use to pick proven visual motion structures before building videos in HyperFrames, Muse code-to-video, or Remotion.
---

# Motion Blueprints (MotionVid + Jitter + ReactBits + Remotion Starters)

Unified, lightweight pattern & component library combining 4 complementary motion sources without heavy video/image bloat.

## Progressive Disclosure Rule

1. Read `INDEX.md` first.
2. Pick **1 source** and open **only 1 category file** matching the brief:
   - **Charts, Maps, Promos, Social, Lower Thirds, Timelines:** `motionvid/INDEX.md` -> 1 file in `motionvid/categories/`.
   - **High-Craft SaaS UI, Shape Morphing, Micro-Interactions, Showreels:** `jitter/INDEX.md` -> 1 file in `jitter/categories/`.
   - **Runnable React/GSAP/Tailwind Text & WebGL Shader Components:** `reactbits/INDEX.md` -> pull exact `.tsx` from `sourceUrl` or run `npx shadcn@latest add @react-bits/<Name>-TS-TW`.
   - **Full Code Video Architecture (Code Hike, Audiogram, Three.js, Skia, TikTok):** `remotion-starters.md` -> scaffold with `npx create-video@latest --<slug>`.

## Code-Rebuild Playbook (Watermark-Free, Full Control)

1. **Choose renderer:**
   - **Default (fast web/GSAP):** HyperFrames (`../../engines/hyperframes/INDEX.md`).
   - **Blind-QA polish:** Muse `code-to-video` (`../../engines/muse-code-to-video/SKILL.md`, pure `f(t)` HTML + `sfx.py`/`mix.py` + `vqa.py`).
   - **React / ReactBits / Remotion Starters:** Remotion (`../../engines/remotion/INDEX.md`).
2. **Compose beats cleanly:** Map the chosen pattern into explicit beat timestamps (hook `0–1.5s`, reveal/comparison, hero accent highlight, CTA resolve), apply Trí's standing defaults from `../../overrides/preferences.md` (Vietnamese typography, VieNeu TTS when narrated, `-14 LUFS`, 9:16 title-safe bounds), and verify contact-sheet frames before delivery.

## Optional Frame-Exact Forensics Escalation

If Trí wants exact easing curves or sub-second timing copied from a specific MotionVid preview MP4, grab its `previewUrl` from `motionvid/catalog.json`, download to `$TMPDIR`, and inspect with `/super-rea` Lane 3 (`rea-video`) or Lane 2 (`reanimate`) before rebuilding.

## Refresh Blueprints

```bash
super-video-sync --blueprints
# or single source:
node scripts/sync-blueprints.mjs --only jitter
```
