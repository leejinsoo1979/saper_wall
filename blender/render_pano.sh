#!/usr/bin/env bash
# 네 제품의 360° 사진(정면 A, 벽 가까이 B)과, 마감 색을 입힐 강판 가림판을 렌더한다. 이미 있는 파일은 건너뛴다
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out/pano
r(){ local f="out/pano/$1_$2${5:-}.png"; [ -f "$f" ] && return; python3 render.py -- "$1" "pano$2" "$3" "$PWD/out/pano_tmp.png" 5120 2560 "$4"; mv out/pano_tmp.png "$f"; }
for p in SAGP SAAP SASP SAWC; do for k in A B; do
  r $p $k fin 7
  [ $p = SAAP ] || r $p $k mask 24 _mask
done; done
python3 encode.py && node ../scripts/build.mjs
