#!/usr/bin/env bash
# 배경 소품 모델 받기 (Khronos glTF Sample Assets)
set -euo pipefail
cd "$(dirname "$0")"
for m in SheenChair DiffuseTransmissionPlant GlassVaseFlowers; do
  [ -f $m.glb ] || curl -fL -o $m.glb "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/$m/glTF-Binary/$m.glb"
done
