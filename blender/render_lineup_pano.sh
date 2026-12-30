#!/usr/bin/env bash
# 전체 제품의 360° 사진(정면 A, 벽 가까이 B)과 강판 가림판을 렌더한다. 한 장에 15~20분. 이미 있는 파일은 건너뛴다
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out/pano
r(){ local f="out/pano/$4.png"; [ -f "$f" ] && return; python3 lineup.py -- "$1" "$2" 0 "$PWD/out/pano_tmp.png" 5120 2560 "$3"; mv out/pano_tmp.png "$f"; }
for p in mw gw fd prem clip sgp lsp plus a80 a35 air; do for k in A B; do
  r $p pano$k 7 ${p}_$k
  case $p in gw|fd|a80|a35) ;; *) r $p mask$k 24 ${p}_${k}_mask;; esac
done; done
python3 encode.py && node ../scripts/build.mjs
