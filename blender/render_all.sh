#!/usr/bin/env bash
# 네 제품의 사진을 모두 렌더한다. 이미 있는 파일은 건너뛴다. 예: bash blender/render_all.sh SAGP SASP
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out
r(){ local n="$1_$2_$3"; [ -f "out/$n.png" ] && return; python3 render.py -- "$1" "$2" "$3" "$PWD/out/tmp.png" "$4" "$5" "$6"; mv out/tmp.png "out/$n.png"; mv out/tmp.json "out/$n.json"; }
for p in "${@:-SAGP SASP SAAP SAWC}"; do for q in $p; do
  r $q all fin 1800 1200 20; r $q low sec 1800 1200 20; r $q top sec 1800 1200 18
  r $q all plate 900 600 16; r $q low plate 900 600 14; r $q top plate 900 600 14
  [ "$q" = SAAP ] && r $q all film 1800 1200 20
  [ "$q" = SAAP ] || r $q all cut 1800 1200 20
done; done
python3 encode.py && node ../scripts/build.mjs
