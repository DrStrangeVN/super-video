---
name: whisper-esrgan-colab
description: Millisecond word-level transcription with SYSTRAN/faster-whisper and HD/4K video restoration & upscaling with xinntao/Real-ESRGAN, running locally on Apple Silicon or offloaded to Google Colab L4/A100 GPUs via colab-operator. Use when syncing motion graphics to speech or upscaling low-res footage.
---

# Faster-Whisper & Real-ESRGAN (Local + Colab GPU Offload)

Upstreams:
- `https://github.com/SYSTRAN/faster-whisper` (MIT)
- `https://github.com/xinntao/Real-ESRGAN` (BSD-3-Clause)
- Cloud GPU bridge: `../../engines/colab-operator/SKILL.md` (`googlecolab/google-colab-cli`)
- Local upscaling reference: `../../engines/dnd-packs/post-audio-sub/video-upscaling/SKILL.md`

## 1. Faster-Whisper (Word-Level Timestamps for Motion Sync)

Always extract word-level timestamps (`word_timestamps=True`) before driving karaoke captions (`motion-video`, `remotion-captions`) or `seecut` / `auto-editor` cuts.

```python
from faster_whisper import WhisperModel
import json

# Mac CPU/Metal-safe int8 or Colab CUDA float16:
model = WhisperModel("large-v3-turbo", device="auto", compute_type="int8")
segments, info = model.transcribe("audio.wav", language="vi", word_timestamps=True, vad_filter=True)

words = []
for seg in segments:
    for w in seg.words or []:
        words.append({"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})

with open("words.json", "w", encoding="utf-8") as f:
    json.dump({"language": info.language, "words": words}, f, ensure_ascii=False, indent=2)
```

- **Tip:** Extract mono 16 kHz WAV first (`ffmpeg -y -i input.mp4 -vn -ac 1 -ar 16000 audio.wav`) for fastest, deterministic alignment.

## 2. Real-ESRGAN (Video Upscaling & Restoration)

- **Never run multi-minute Real-ESRGAN video upscales on local CPU.** Offload to a Google Colab L4/A100 runtime using `engines/colab-operator/SKILL.md`, or use a local GPU/Apple MPS-accelerated build for short 5–10s B-roll clips.
- **Model selection:**
  - `realesr-animevideov3` (fast, clean for 2D/animation/AI clips)
  - `RealESRGAN_x4plus` (general live-action / old footage; combine with `--outscale 2` for clean 1080p/4K without plastic artifacts)
  - Add `--face_enhance` (GFPGAN) only when talking-head faces are soft/compressed and test 3 seconds first to verify identity preservation.
- **Audio preservation:** Real-ESRGAN outputs silent video or frame sequences — always re-mux original audio + loudness normalization via FFmpeg (`-c:v libx264 -crf 16 -pix_fmt yuv420p` + original audio stream).
