#!/bin/bash
# Render every shot (2 in parallel, skips shots whose mp4 exists), join, add mix_final.wav -> <project>/<name>.mp4
# Re-render a shot: delete <project>/out/shots/<KEY>.mp4 and run again.
# JOBS=4 RENDER_ARGS="pr=1.5 ao=0" (MSAA is on by default) keeps lines steady; pr=1 is 2x faster but shimmers more.
. "$(dirname "$0")/env.sh"; P="$(cd "$1" && pwd)"; NAME="${2:-$(basename "$P")}"; mkdir -p "$P/out/shots"; export P; export RENDER_ARGS; export FPS="${FPS:-30}"   # FPS=60 for 60 fps output (renders 2x frames)
one() { key=$1; id=$2; page=$3; sub=$4; t0=$5; dur=$6; tod=$7; d="$P/out/shots/${key}_frames"
  [ -f "$P/out/shots/$key.mp4" ] && return
  node "$ENGINE/render.mjs" $id clip proj="$P" page=$page t0=$t0 dur=$dur fps=$FPS sub=$sub $RENDER_ARGS $([ "$tod" != - ] && echo tod=$tod) out=out/shots/${key}_frames 2>&1 | grep -E "pageerror|done" | tail -1
  if [ "$sub" = 1 ]; then VF=null; else VF="tmix=frames=$sub,select='not(mod(n+1\,$sub))',setpts=N/$FPS/TB"; fi
  "$FF" -y -loglevel error -framerate $(($FPS*sub)) -i "$d/f_%05d.jpg" -vf "$VF" -r $FPS -frames:v $(python3 -c "print(round($dur*$FPS))") -c:v libx264 -pix_fmt yuv420p -crf 18 -preset fast "$P/out/shots/$key.part.mp4" && mv "$P/out/shots/$key.part.mp4" "$P/out/shots/$key.mp4" && rm -rf "$d"; }
export -f one
"$PY" -c "
import json
for s in json.load(open('$P/film_timeline.json')): print(s['key'], s['id'], s['page'], s['sub'], s['start'], s['dur'], s['tod'] or '-')
" | xargs -P ${JOBS:-2} -L 1 bash -c 'one "$@"' _
"$PY" -c "
import json
open('$P/out/shots/list.txt','w').write(''.join(f\"file '{s['key']}.mp4'\n\" for s in json.load(open('$P/film_timeline.json'))))"
"$FF" -y -loglevel error -f concat -safe 0 -i "$P/out/shots/list.txt" -i "$P/mix_final.wav" -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium -c:a aac -b:a 192k -shortest "$P/$NAME.mp4"
ls -la "$P/$NAME.mp4"
