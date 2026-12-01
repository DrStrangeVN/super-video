---
name: capcut-jianying
description: Programmatically generate editable Jianying (剪映) and CapCut project drafts using GuanYixuan/pyJianYingDraft and GuanYixuan/pyCapCut. Use when Trí wants AI rough cuts, subtitles, B-roll, or motion assets packaged into a draft folder for manual fine-tuning in Jianying or CapCut.
---

# CapCut / Jianying Draft Automation (`pyJianYingDraft` & `pyCapCut`)

Upstreams:
- Jianying (CN): `https://github.com/GuanYixuan/pyJianYingDraft` (Apache-2.0)
- CapCut (Global): `https://github.com/GuanYixuan/pyCapCut`

## When to Use

- Exporting AI-assembled edits (talking-head cuts, B-roll tracks, SRT captions, TTS audio, stickers/transitions) as native editable Jianying/CapCut drafts instead of baking everything into a flat MP4.
- Pairing with `seecut` (`engines/seecut/SKILL.md`) or `faster-whisper` (`companions/whisper-esrgan-colab/SKILL.md`).

## Environment Check & Install

```bash
python3 - <<'PY'
for pkg in ("pyJianYingDraft", "pyCapCut"):
    try:
        __import__(pkg)
        print("OK:", pkg)
    except ImportError:
        print("MISSING:", pkg)
PY
```

Install if missing (inside a project venv or `uv`):
```bash
uv pip install pyJianYingDraft   # Jianying drafts
# or for CapCut international:
pip install git+https://github.com/GuanYixuan/pyCapCut.git
```

## Core Workflow

1. **Locate the target Drafts root folder** on macOS:
   - CapCut: `~/Movies/CapCut/User Data/Projects/com.lveditor.draft/`
   - Jianying: `~/Movies/JianyingPro/User Data/Projects/com.lveditor.draft/`
2. **Prepare normalized assets first** (CFR 30fps or 60fps MP4, WAV/MP3 audio, UTF-8 `.srt` captions). Mixing VFR phone clips directly can desync draft timecodes.
3. **Build the draft script** (`DraftFolder` -> `ScriptFile` -> `add_track(TrackType.video / audio / text)` -> `add_segment(...)` -> `import_srt(...)` -> `save()`).
4. **Pitfalls to avoid:**
   - All timings in `pyJianYingDraft` / `pyCapCut` use **microseconds** (`1_000_000 = 1s`) via `trange("0s", "5.5s")` or `Timerange`.
   - Always pass absolute paths to `VideoMaterial` / `AudioMaterial`.
   - Keep `CapCut`/`Jianying` closed or refresh project list after writing the draft folder; check version compatibility with installed desktop client before batch-generating 10+ drafts.
