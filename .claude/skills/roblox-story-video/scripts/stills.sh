#!/bin/bash
# One still per shot (at 60%) -> <project>/out/sheets/sheet_N.jpg (11 shots per sheet, numbered by shot index).
# usage: stills.sh <project> [KEY ...]   (keys like 07_P3; default all)
. "$(dirname "$0")/env.sh"; P="$(cd "$1" && pwd)"; shift; mkdir -p "$P/out/stills" "$P/out/sheets"
"$PY" -c "
import json,sys; keys=sys.argv[1:]
for s in json.load(open('$P/film_timeline.json')):
    if not keys or s['key'] in keys: print(s['key'], s['id'], s['page'], round(s['dur']*0.6,2), s['start'], s['tod'] or '-')
" "$@" | xargs -P 3 -L 1 bash -c 'node "$ENGINE/render.mjs" $1 still proj="'"$P"'" page=$2 t=$3 t0=$4 $([ "$5" != - ] && echo tod=$5) out=out/stills/$0.jpg 2>&1 | grep pageerror | sed "s/^/$0: /"'
cd "$P/out/stills" && ls *.jpg | sort > ../sheets/list.txt && i=0 && rm -rf ../sheets/seq && mkdir ../sheets/seq && while read f; do cp "$f" ../sheets/seq/$(printf %03d $i).jpg; i=$((i+1)); done < ../sheets/list.txt
"$FF" -y -loglevel error -i ../sheets/seq/%03d.jpg -vf "scale=216:288,tile=11x1" -start_number 0 ../sheets/sheet_%d.jpg && rm -rf ../sheets/seq && ls ../sheets/sheet_*.jpg
