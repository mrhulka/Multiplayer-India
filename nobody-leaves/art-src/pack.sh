#!/bin/bash
# pack.sh <renders folder>   turns the renders into what the game loads: public/art/*.webp and spots.json
set -e; A=$(realpath "$(dirname "$0")/../public/art"); cd "$1"
for f in *-blink.png; do [ -e "$f" ] || break; n=${f%-blink.png}; convert "$f" "$n-talk.png" +append -define webp:alpha-quality=90 -quality 82 "$A/who-$n-face.webp"; done
for f in *.png; do n=${f%.png}; case $n in *-blink|*-talk|*-a|*-b|*-c) ;; *-map) convert "$f" -quality 80 "$A/$n.webp";; *-*) convert "$f" -quality 84 "$A/$n.webp";; *) convert "$f" -define webp:alpha-quality=90 -quality 84 "$A/who-$n.webp";; esac; done
ls *.json >/dev/null 2>&1 && python3 -I -c "import json,glob,sys; p=sys.argv[1]; d=json.load(open(p)); d.update({f[:-5]:json.load(open(f)) for f in glob.glob('*.json')}); json.dump(d,open(p,'w'))" "$A/spots.json"
