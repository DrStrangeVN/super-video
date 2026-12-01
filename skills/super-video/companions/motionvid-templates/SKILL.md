---
name: motionvid-templates
description: 200+ categorized motion graphics pattern blueprints from MotionVid.ai (charts, logo reveals, UI/app mockups, maps, lower thirds, process timelines, promos, YouTube intros, Instagram/TikTok edits) ready to rebuild in code via HyperFrames, Muse code-to-video, or Remotion without watermarks.
---

# MotionVid Pattern Library (200+ Motion Blueprints)

Reference library of 200+ motion graphics patterns indexed by category from `https://motionvid.ai/templates`, stored as lightweight choreography specs (`INDEX.md`, `categories/*.md`, `catalog.json`) with zero heavy media bloat.

## Progressive Disclosure Rule

1. Read `INDEX.md` first to locate the right category (`chart-animation`, `logo-animation`, `app-animation`, `map-animation`, `process-animation`, `promo-video`, `lower-thirds`, `text-animation`, `youtube-intro`, `instagram-animation`, `news-intro`, `countdown-video`).
2. Read **only** that `categories/<category_slug>.md` file — or search `catalog.json` directly:
   ```bash
   node -e 'const c=require("./catalog.json"); console.log(c.templates.filter(t=>/chart|bar/i.test(t.title+t.blueprint)).map(t=>`${t.categorySlug} | ${t.title} (${t.duration}, ${t.size})`).join("\n"))'
   ```

## Code-Rebuild Playbook (No Watermark, Full Control)

1. **Choose renderer:**
   - **Default (fast web/GSAP):** HyperFrames (`../../engines/hyperframes/INDEX.md`).
   - **Strict blind-QA polish:** Muse `code-to-video` (`../../engines/muse-code-to-video/SKILL.md`, pure `f(t)` HTML + `sfx.py`/`mix.py` + `vqa.py`).
   - **React / data-driven video:** Remotion (`../../engines/remotion/INDEX.md`).
2. **Translate the Motion Blueprint into code:**
   - Break the template's `blueprint` into beat timestamps (hook `0–1.5s`, main reveal/comparison, hero accent highlight/multiplier callout, hold/CTA resolve).
   - Parameterize editable text, numbers, brand colors, and font family (`Inter` / Vietnamese-safe font stack).
   - When adapting a `1920x1080` pattern for Trí's vertical `1080x1920` channels, stack vertically and keep all text inside title-safe bounds per `../../overrides/preferences.md`.
3. **Apply sound & delivery standards:**
   - Add crisp UI/whoosh/impact cues on beat frames, normalize final mix to `-14 LUFS`, and visually inspect extracted stills before delivery.

## Optional Frame-Exact Forensics Escalation

If Trí wants exact easing curves, typography spacing, or sub-second timing copied from a specific MotionVid preview MP4:
1. Grab its `previewUrl` from `catalog.json` (or the category `.md` file).
2. Download to `$TMPDIR` and run `/super-rea` Lane 3 (`rea-video`) or Lane 2 (`reanimate`) to measure exact timing/keyframes.
3. Rebuild cleanly in HyperFrames / Muse `code-to-video` / Remotion.

## Refresh Catalog

```bash
super-video-sync --motionvid
# or: node scripts/sync-motionvid.mjs
```
