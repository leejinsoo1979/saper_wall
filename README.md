# SAPER WALL 내진 시뮬레이터

조립식 내진 칸막이 4종(SAGP 석고보드, SASP 스틸, SAAP 유리, SAWC 벽체 마감)을 웹과 모바일에서 조립해 보고, 지진으로 흔들어 보는 컨피규레이터입니다.

![SAGP 하부 단면](public/ph/SAGP_low_sec.webp)

- **도면**: 단계별 조립 순서, 분해도, 지진 시험을 선 그림으로 보여 줍니다.
- **실사**: Blender Cycles로 계산한 사진을 도면 형상에 입히고, 물리 계산 결과대로 움직입니다. 실제 시공 사진이 아닙니다.
- **360° 둘러보기**: SAPER WALL과 전체 제품의 실사 화면에서 방 안에 서서 상하좌우로 둘러봅니다. 제품마다 정면과 벽 가까이 두 자리가 있고, 마감 색도 바꿀 수 있습니다. 지진 움직임은 나오지 않습니다.
- **전체 제품**: 비앤씨 자료실 도면 74장을 11개 제품군으로 정리해 3D 부품으로 만들었습니다. 사양을 바꾸고, 조립 순서와 분해도를 보고, 무빙월 격납(직각·유도·평행)·폴딩도어 접힘·레벨러 높이 조절을 움직여 볼 수 있습니다. 칸막이에는 여닫이문과 자동 슬라이딩 도어를 달고, 코너·T자·십자·135°로 이을 수 있습니다.
- **지진 비교**: 일반 제품과 같은 크기의 SAPER WALL을 같은 지진파로 흔들어 나란히 보여 줍니다.
- **계산**: 스프링, 이탈방지핀, 이격, 충돌, 마찰을 반영한 패널별 강체 동역학입니다.

## 실행

Node 20 이상이면 되고, 설치할 패키지는 없습니다.

```bash
npm run dev     # 빌드 후 http://localhost:5173
npm run build   # src/ 를 public/index.html 로 합치기
npm test        # 물리 엔진, 지진 비교, 제품 움직임과 형상 검사
```

`public/` 폴더를 그대로 올리면 배포됩니다. Vercel에서는 Build Command를 `npm run build`, Output Directory를 `public`으로 지정합니다.

## 구조

| 위치 | 내용 |
| --- | --- |
| `src/index.html`, `src/style.css` | 화면과 UI 동작 |
| `src/sim.js` | 물리 엔진 (Web Worker에서 실행) |
| `src/products.js` | 제품별 부품 값, 기본값, 마감 색 |
| `src/profiles.js`, `src/geometry.js` | 도면에서 옮긴 단면 형상 |
| `src/line.js` | 도면 모드 |
| `src/photo.js`, `src/photos.json` | 실사 모드와 카메라 정보 |
| `src/pano.js` | 360° 둘러보기 |
| `src/lineup.js`, `src/lineup-view.js` | 전 제품 부품 데이터(mm)와 움직임, 보는 화면 |
| `src/quake.js` | 일반 제품의 지진 계산 조건과 SAPER WALL 짝 |
| `src/realtime.js` | 실시간 그래픽 (자유 시점, 투시, 분해, 기본이 아닌 벽 크기) |
| `blender/` | 실사 사진을 만드는 렌더 스크립트 |
| `public/` | 배포되는 결과물 |

`public/index.html`은 빌드 결과이므로 `src/`를 고친 뒤 `npm run build`를 실행하세요.

## 실사 사진 다시 만들기

```bash
pip install bpy numpy pillow opencv-python-headless
bash blender/models/fetch.sh        # 가구, 화분 모델
bash blender/render_all.sh SAGP     # 제품을 생략하면 4종 모두
bash blender/render_pano.sh         # 360° 사진 8장 (한 장에 30분 안팎)
bash blender/render_lineup_pano.sh  # 전체 제품 360° 사진 22장 (한 장에 15~20분)
node scripts/export-lineup.mjs      # 전 제품 부품을 블렌더용으로 내보내기
bash blender/render_lineup.sh       # 전 제품 사진과 움직임 프레임
```

CPU 2코어 기준으로 큰 사진 한 장에 5~10분 걸립니다. 단면 치수를 바꿨다면 먼저 `python3 blender/export_geometry.py`로 형상을 다시 꺼냅니다.

## 알아 둘 점

- 실사 사진은 기본 크기(3.6 × 2.7 m, 패널 폭 900 mm)로 찍었습니다. 크기를 바꾸면 실시간 그래픽으로 넘어갑니다.
- 도면에 없는 값(스프링 강성, 마찰계수, 감쇠, 핀 허용하중 등)은 가정값이며 화면에 `가정`으로 표시합니다. 조립 순서도 도면 구조에서 추정한 것입니다.
- 전체 제품의 치수선이 있는 값은 도면 그대로이고, 치수가 없는 압출재 곡면과 조립 순서는 도면 그림에서 옮긴 근사입니다.
- 지진 비교에서 일반 제품의 틈과 걸림 깊이는 도면값이고, 핀·피스·클립의 내력, 매달림 강성, 중량은 `src/quake.js`에 적은 가정값입니다. 가정이 바뀌면 결과도 바뀌며, 성능 시험을 대신하지 않습니다. 문과 연결부가 있는 벽은 계산하지 않고 일자 벽으로 비교합니다.
- 문은 도면의 문틀·문짝·레일 커버 치수를 썼고, 손잡이와 경첩 모양은 흔히 쓰는 형태로 그렸습니다. 알파 80·35의 여닫이 유리문과 전시용 패널의 그림은 예시입니다.
- 마감 색은 프리미엄 시리즈 색상표에서 가져왔습니다. SAPER WALL에 모두 적용되는지는 확인이 필요합니다.
- 강판 좌굴, 석고보드 균열, 유리 파손, 나사 풀림은 계산하지 않습니다. 구조 안전 확인이나 인증 자료로 쓸 수 없습니다.

## 외부 자료

- [three.js](https://threejs.org) (MIT)
- [Pretendard](https://github.com/orioncactus/pretendard) (SIL OFL 1.1, 쓰는 글자만 추림)
- [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets): SheenChair (Wayfair, CC0), GlassVaseFlowers (CC0), DiffuseTransmissionPlant (Rico Cilliers, Eric Chadwick·DGG, CC BY 4.0)

## 홈페이지 배포

이 저장소의 `main`은 비앤씨 홈페이지의 시뮬레이터 원본입니다. 변경을 푸시하면 GitHub Actions가 테스트와 빌드를 실행하고, 성공 시 홈페이지의 Vercel 배포 훅을 호출합니다. 별도 시뮬레이터 프로젝트의 main 자동 배포는 꺼져 있습니다. 최신 단독 화면은 홈페이지의 `/saper/`에서, 원본 커밋 번호는 `/saper/revision.json`에서 확인합니다.
