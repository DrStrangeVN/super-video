---
name: editroom
description: Automate native macOS timeline editing via robbietilton/Editroom (23MB Swift NLE with 40+ built-in MCP interfaces and multi-cursor AI timeline editing). Use when Trí wants fast native macOS video cuts, multi-track timeline edits, or MCP-driven NLE control without Premiere/Resolve overhead.
---

# Editroom (macOS Native AI Video Editor)

Upstream: `https://github.com/robbietilton/Editroom` (MIT)

## When to Use

- Fast native macOS timeline editing (23 MB Swift/Metal app) controlled directly by an AI agent via MCP.
- Multi-cursor concurrent timeline operations, rough cuts, clip trimming, overlays, and local exports on Apple Silicon.
- When Adobe Premiere Pro or DaVinci Resolve Studio is too heavy or unavailable.

## Setup & Check

1. Check if Editroom is installed:
   ```bash
   ls -d /Applications/Editroom.app 2>/dev/null || echo "Install or build from https://github.com/robbietilton/Editroom"
   ```
2. Build from source (requires Xcode / macOS):
   ```bash
   git clone --depth 1 https://github.com/robbietilton/Editroom.git /tmp/Editroom
   cd /tmp/Editroom && open Editroom.xcodeproj
   ```
3. Configure the Editroom MCP endpoint in your agent's MCP config per the upstream `README.md` / `docs/` so the 40+ timeline, clip, track, playhead, and export tools are exposed.

## Recommended Workflow

1. **Pre-cut / transcript first:** Run `auto-editor` or `faster-whisper` to produce cut lists or word timestamps before driving Editroom's timeline MCP tools.
2. **Batch non-destructive cuts:** Inspect active sequence/tracks first (`get_timeline` / list clips), apply cuts in reverse chronological order (from end of timeline backward) so earlier timecodes do not shift under subsequent edits.
3. **Export & QA:** Export preview MP4 via Editroom or FFmpeg, then check audio loudness (`-14 LUFS` for shorts) and extract verification stills.
