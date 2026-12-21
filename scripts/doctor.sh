#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

if command -v python3 >/dev/null 2>&1; then
  REAL_HOME="$(python3 -c 'import pwd,os; print(pwd.getpwuid(os.getuid()).pw_dir)')"
else
  REAL_HOME="$HOME"
fi

ERRORS=0

check_link() {
  local label="$1"
  local p="$2"
  if [ -L "$p" ] && [ -f "$p/SKILL.md" ]; then
    echo "[OK]      $label: $p -> $(readlink "$p")"
  else
    echo "[MISSING] $label: $p"
    ERRORS=$((ERRORS + 1))
  fi
}

echo "=== super-video Skill Links ==="
check_link "Universal (.agents)" "$REAL_HOME/.agents/skills/super-video"
check_link "Antigravity/Gemini" "$REAL_HOME/.gemini/config/skills/super-video"
check_link "Claude Code" "$REAL_HOME/.claude/skills/super-video"
if [ -d "$REAL_HOME/.codex" ]; then
  check_link "Codex" "$REAL_HOME/.codex/skills/super-video"
fi
if [ "$HOME" != "$REAL_HOME" ] && [ -d "$HOME/.gemini/config/skills" ]; then
  check_link "Active profile" "$HOME/.gemini/config/skills/super-video"
fi

DUPES=0
for dir in "$REAL_HOME/.agents/skills" "$REAL_HOME/.gemini/config/skills" "$REAL_HOME/.claude/skills" "$REAL_HOME/.codex/skills"; do
  [ -d "$dir" ] || continue
  for old in hyperframes hyperframes-animation hyperframes-audio hyperframes-cli hyperframes-core hyperframes-creative hyperframes-keyframes hyperframes-registry hyperframes-studio remotion-best-practices general-video media-use; do
    if [ -e "$dir/$old" ] || [ -L "$dir/$old" ]; then
      echo "[WARN]    Duplicate top-level skill still present: $dir/$old"
      DUPES=$((DUPES + 1))
    fi
  done
done
if [ "$DUPES" -eq 0 ]; then
  echo "[OK]      No conflicting top-level video skills found"
fi

echo ""
echo "=== Companion Skills ==="
for comp in editroom capcut-jianying manim-motion-canvas whisper-esrgan-colab motion-blueprints fast-render; do
  if [ -f "$REPO_DIR/skills/super-video/companions/$comp/SKILL.md" ]; then
    echo "[OK]      companion/$comp"
  else
    echo "[MISSING] companion/$comp"
    ERRORS=$((ERRORS + 1))
  fi
done
BP_DIR="$REPO_DIR/skills/super-video/companions/motion-blueprints"
if [ -f "$BP_DIR/INDEX.md" ] && [ -f "$BP_DIR/motionvid/catalog.json" ] && [ -f "$BP_DIR/jitter/catalog.json" ] && [ -f "$BP_DIR/reactbits/catalog.json" ] && [ -f "$BP_DIR/remotion-starters.json" ]; then
  BP_SUMMARY=$(node -e '
    const fs = require("fs");
    const d = process.argv[1];
    const mv = JSON.parse(fs.readFileSync(d + "/motionvid/catalog.json", "utf8")).totalCount || 0;
    const jt = JSON.parse(fs.readFileSync(d + "/jitter/catalog.json", "utf8")).totalCount || 0;
    const rb = JSON.parse(fs.readFileSync(d + "/reactbits/catalog.json", "utf8")).totalCount || 0;
    const rm = JSON.parse(fs.readFileSync(d + "/remotion-starters.json", "utf8")).totalCount || 0;
    console.log(`MotionVid=${mv}, Jitter=${jt}, ReactBits=${rb}, RemotionStarters=${rm}`);
  ' "$BP_DIR")
  echo "[OK]      motion-blueprints ($BP_SUMMARY)"
else
  echo "[MISSING] motion-blueprints sub-catalogs incomplete"
  ERRORS=$((ERRORS + 1))
fi

echo ""
echo "=== Vendored Engines (sources.lock.json) ==="
if [ -f "$REPO_DIR/sources.lock.json" ]; then
  node -e '
    const fs = require("fs");
    const path = require("path");
    const root = process.argv[1];
    const lock = JSON.parse(fs.readFileSync(path.join(root, "sources.lock.json"), "utf8"));
    for (const [name, info] of Object.entries(lock.engines || {})) {
      const entry = path.join(root, "skills/super-video/engines", name, info.entrySkill);
      const ok = fs.existsSync(entry);
      const rev = info.sha ? info.sha.slice(0, 10) : (info.version || "?");
      console.log(`${ok ? "[OK]     " : "[MISSING]"} ${name.padEnd(22)} rev=${rev} files=${info.fileCount}`);
      if (!ok) process.exitCode = 1;
    }
  ' "$REPO_DIR" || ERRORS=$((ERRORS + 1))
else
  echo "[MISSING] sources.lock.json"
  ERRORS=$((ERRORS + 1))
fi

echo ""
echo "=== Video Runtimes & CLI Tools ==="
check_cmd() {
  local level="$1"
  local cmd="$2"
  local note="$3"
  if command -v "$cmd" >/dev/null 2>&1; then
    echo "[OK]      $cmd ($(command -v "$cmd"))"
  else
    echo "[$level] $cmd missing ($note)"
  fi
}

check_cmd "WARN   " ffmpeg "video render & muxing"
check_cmd "WARN   " ffprobe "media inspection"
check_cmd "WARN   " node "HyperFrames / Remotion / sync"
check_cmd "WARN   " python3 "Muse QA / Whisper / pyJianYingDraft"
check_cmd "INFO   " uv "Python tool runner"
check_cmd "INFO   " bun "fast JS/TS scripts"
check_cmd "INFO   " npx "HyperFrames / Remotion CLI"
check_cmd "INFO   " manim "ManimCommunity animations"
check_cmd "INFO   " auto-editor "silence/dead-air cutting"
check_cmd "INFO   " gflow "Google Flow Veo/Omni CLI"
check_cmd "INFO   " colab "Google Colab GPU offload"
check_cmd "INFO   " faster-whisper "local word-level transcription"
check_cmd "INFO   " super-video-render "unified fast HTML/Explainer MP4 renderer"

if [ -f "$REAL_HOME/Projects/seek2mp4/dist/cli.js" ]; then
  echo "[OK]      seek2mp4 ($REAL_HOME/Projects/seek2mp4/dist/cli.js)"
elif command -v seek2mp4 >/dev/null 2>&1; then
  echo "[OK]      seek2mp4 ($(command -v seek2mp4))"
else
  echo "[INFO   ] seek2mp4 missing (clone ~/Projects/seek2mp4 for h264_videotoolbox fast rendering)"
fi

if [ -d "/Applications/Editroom.app" ]; then
  echo "[OK]      Editroom.app (/Applications/Editroom.app)"
else
  echo "[INFO   ] Editroom.app not in /Applications (optional macOS NLE MCP)"
fi

if [ "$ERRORS" -gt 0 ]; then
  echo ""
  echo "Doctor finished with $ERRORS error(s)."
  exit 1
fi
node "$REPO_DIR/scripts/recommend.mjs" --self-test || ERRORS=$((ERRORS + 1))
if [ "$ERRORS" -gt 0 ]; then exit 1; fi
echo ""
echo "Doctor finished cleanly."
