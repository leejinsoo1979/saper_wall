#!/usr/bin/env bash
# 전 제품의 전체·상세 사진과, 움직이는 제품의 16프레임을 렌더한다. 이미 있는 파일은 건너뛴다
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p out/lu
r(){ local f="out/lu/$1_$2.png"; [ -f "$f" ] && return; python3 lineup.py -- "$1${8:-}" "$3" "$4" "$PWD/out/lu/tmp.png" "$5" "$6" "$7"; mv out/lu/tmp.png "$f"; }
for p in mw gw fd a80 a35 clip prem plus sgp lsp air; do r $p det det 0 1200 800 14; done
for p in a80 a35 clip prem plus sgp lsp air; do r $p all all 0 1200 800 14; done
# 문, 연결부, 격납 방식, 전시용 패널: 이름은 geometry/lineup/제품-종류.json
for p in sgp lsp prem clip plus a80 a35; do for v in door join; do r "$p" "$v" all 0 1200 800 14 "-$v"; done; done
for v in guide par art; do r mw "$v" all 0 1200 800 14 "-$v"; done
for p in mw fd gw; do for i in $(seq 0 15); do r $p "$(printf %02d "$i")" all "$i" 960 640 11; done; done
python3 encode.py && node ../scripts/build.mjs
