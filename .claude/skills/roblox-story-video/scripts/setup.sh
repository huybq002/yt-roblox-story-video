#!/bin/bash
# One-time setup (idempotent): node deps, python venv (whisper + ffmpeg), SFX/music library.
set -e; . "$(dirname "$0")/env.sh"
[ -d "$ENGINE/node_modules/three" ] || (cd "$ENGINE" && npm install --silent --no-audit --no-fund)
if [ ! -x "$PY" ]; then mkdir -p "$CACHE"
  # reuse an existing mlx-whisper venv if one is on this machine (saves ~1 GB), else make our own
  for v in "$HOME/.cache/hieuai-course-motion/venv"; do [ -x "$v/bin/python" ] && "$v/bin/python" -c "import mlx_whisper" 2>/dev/null && ln -s "$v" "$CACHE/venv" && break; done
  [ -x "$PY" ] || python3 -m venv "$CACHE/venv"
  "$CACHE/venv/bin/python" -c "import mlx_whisper, numpy, imageio_ffmpeg" 2>/dev/null || "$CACHE/venv/bin/pip" -q install mlx-whisper numpy imageio-ffmpeg; fi
  "$CACHE/venv/bin/python" -c "import vieneu" 2>/dev/null || "$CACHE/venv/bin/pip" -q install vieneu "tokenizers<0.23"   # multi-voice TTS (voice_vieneu.py), local/offline
. "$(dirname "$0")/env.sh"; mkdir -p "$SFX"
tail -n +2 "$SKILL/references/sfx_library.tsv" | while IFS=$'\t' read -r key url _; do
  [ -s "$SFX/$key.mp3" ] || curl -sS -A "Mozilla/5.0" -e "https://pixabay.com/" -o "$SFX/$key.mp3" "$url"; done
[ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ] || echo "WARN: Google Chrome not found (set CHROME=...)"
echo "setup ok  ffmpeg=$FF  sfx=$(ls "$SFX" | wc -l | tr -d ' ') files"
