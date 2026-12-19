# Shared paths. Source me: . "$(dirname "$0")/env.sh"
SKILL="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENGINE="$SKILL/engine"
CACHE="$HOME/.cache/roblox-story-video"
PY="$CACHE/venv/bin/python"
SFX="$CACHE/sfx"
FF="$([ -x "$PY" ] && "$PY" -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())' 2>/dev/null || true)"
export SKILL ENGINE CACHE PY SFX FF
