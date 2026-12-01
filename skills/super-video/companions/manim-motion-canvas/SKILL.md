---
name: manim-motion-canvas
description: Guide for technical explainer animations, math proofs, algorithm visualizations, and 60fps code diagrams using ManimCommunity (Python) or Motion Canvas (TypeScript). Use when Trí needs hardcore educational explainers, 3Blue1Brown-style math visuals, or visual-timeline TypeScript explainers.
---

# Manim & Motion Canvas — Technical Explainer Engines

Upstreams:
- `https://github.com/ManimCommunity/manim` (MIT — actively maintained production runtime)
- `https://github.com/3b1b/manim` (MIT — 3Blue1Brown ManimGL reference)
- `https://github.com/motion-canvas/motion-canvas` (MIT — TypeScript + visual editor timeline)

Also check existing detailed guides vendored in:
- `../../engines/dnd-packs/core-workflows/manim/SKILL.md`
- `../../engines/dnd-packs/core-workflows/math-explainer-3b1b-video/SKILL.md`
- `../../engines/dnd-packs/core-workflows/motion-canvas/SKILL.md`
- `../../engines/video-use/skills/manim-video/SKILL.md`

## Engine Decision Rule

- **Choose ManimCommunity (`manim`)** when the video centers on equations (`MathTex`), geometric transforms (`TransformMatchingTex`), graphs/axes, LaTeX proofs, or Python data pipelines.
- **Choose Motion Canvas (`@motion-canvas/core` + `@motion-canvas/2d`)** when the video centers on software architecture diagrams, code blocks with animated diffs, UI flowcharts, TypeScript/SVG scenes, or interactive timeline scrubbing + audio sync in browser.
- **Note on Trí's 5-engine horizontal basketball law:** Lock Manim vs Whiteboard vs Isometric vs Animated Lecture vs Telestrator at the script stage.

## Quick Commands

### ManimCommunity
```bash
manim --version
# Fast preview (480p15):
manim -pql scene.py SceneName
# Production 1080p60:
manim -qh scene.py SceneName
# Vertical 9:16 (1080x1920):
manim -qh -r 1080,1920 scene.py SceneName
```

### Motion Canvas
```bash
npm create @motion-canvas@latest
cd my-animation && npm install && npm start
```

## Verification Checklist

1. Render a low-res preview (`-pql`) or single frame (`-s`) first to catch overlapping labels or clipped `MathTex`.
2. Ensure font/LaTeX dependencies (`xelatex` / `dvisvgm` for Manim) are verified before long renders.
3. Combine final rendered MP4 with VieNeu/voiceover audio and normalize to `-14 LUFS` via FFmpeg or `muse-code-to-video/scripts/mix.py`.
