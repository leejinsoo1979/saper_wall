/* ---- 비앤씨 전 제품: 자료실 도면 74장에서 옮긴 부품 데이터(mm).
   x = 벽 길이, y = 높이, z = 두께. 치수선이 있는 값은 그대로, 없는 곡면은 도면 그림에서 옮긴 근사값.
   웹 화면(lineup-view.js)과 블렌더(blender/lineup.py)가 같은 데이터를 쓴다 ---- */
const LU = (() => {
  /* 중심선 + 두께 → 닫힌 외곽선 */
  const stroke = (p, t) => {
    const L = [], R = [], n = p.length;
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[Math.min(n - 1, i + 1)];
      const u = (q, w) => { const d = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1; return [(w[0] - q[0]) / d, (w[1] - q[1]) / d]; };
      const d1 = i ? u(a, b) : u(b, c), d2 = i < n - 1 ? u(b, c) : u(a, b);
      let nx = -(d1[1] + d2[1]), ny = d1[0] + d2[0]; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
      const k = Math.min(2.5, 1 / Math.max(.3, nx * -d1[1] + ny * d1[0])) * t / 2;
      L.push([b[0] + nx * k, b[1] + ny * k]); R.unshift([b[0] - nx * k, b[1] - ny * k]);
    }
    return L.concat(R);
  };
  const flip = (p, s = -1) => p.map(([a, b]) => [a * s, b]).reverse(), up = (p, dy, s = 1) => p.map(([a, b]) => [a, b * s + dy]);
  const rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
  const circ = (r, n = 28, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(2 * Math.PI * i / n), cy + r * Math.sin(2 * Math.PI * i / n)]);
  const kit = () => {
    const parts = [], add = (id, name, mat, kind, o) => { parts.push({ id, name, mat, kind, e: [0, 0, 0], ...o }); };
    return {
      parts,
      B: (id, n, m, x0, x1, y0, y1, z0, z1, o) => add(id, n, m, 'x', { polys: [rect(z0, z1, y0, y1)], a: x0, b: x1, ...o }),
      X: (id, n, m, x0, x1, polys, o) => add(id, n, m, 'x', { polys, a: x0, b: x1, ...o }), // 단면 [z,y]를 x로 민다
      Y: (id, n, m, y0, y1, polys, o) => add(id, n, m, 'y', { polys, a: y0, b: y1, ...o }), // 단면 [x,z]를 y로 세운다
      Z: (id, n, m, z0, z1, polys, o) => add(id, n, m, 'z', { polys, a: z0, b: z1, ...o }), // 단면 [x,y]를 z로 민다
    };
  };
  const H = 2600, PW = 900;

  /* 레벨러 볼트: 바닥 채널에 선 너트와 볼트 */
  const leveler = (k, x, y0, y1, g) => {
    k.Y('lev', '레벨러 볼트', 'bolt', y0, y1, [circ(6, 20, x, 0)], { e: [0, 120, 0], ...g });
    k.Y('levn', '레벨러 너트', 'bolt', y0 + 4, y0 + 12, [circ(11, 6, x, 0)], { e: [0, 90, 0], ...g });
    k.Y('levn', '레벨러 너트', 'bolt', y1 - 16, y1 - 7, [circ(11, 6, x, 0)], { e: [0, 150, 0], ...g });
  };

  /* 문이 들어갈 자리를 비우고 채널을 나눈다 */
  const segs = (a, b, g) => g ? [[a, g[0]], [g[1], b]].filter(s => s[1] - s[0] > 1) : [[a, b]];
  const out = (x, g) => !g || x < g[0] || x > g[1];

  /* 여닫이문: 문틀(1.2T 절곡), 문짝, 경첩, 손잡이. 문짝은 앞면(+z)에 맞추고 왼쪽 경첩으로 앞으로 열린다 */
  const swing = (k, { X0, X1, T, fl, lt = 45, top = 2100, bot = 8, core = 'mineral' }) => {
    const h = T / 2, f = h - lt - 3, st = fl + 13, a = X0 + fl + 3, b = X1 - fl - 3, y1 = top - fl - 3, z0 = h - lt - .6, z1 = h - .6, g = { dr: 1 };
    const J = [[1, h - 12], [1, h - .6], [fl, h - .6], [fl, f], [st, f], [st, -h + .6], [1, -h + .6], [1, -h + 12]];
    k.Y('dfr', '문틀 1.2T', 'alu', 0, top, [stroke(J.map(([u, v]) => [X0 + u, v]), 1.2)], { e: [0, 0, -260] });
    k.Y('dfr', '문틀 1.2T', 'alu', 0, top, [stroke(J.map(([u, v]) => [X1 - u, v]), 1.2)], { e: [0, 0, -260] });
    k.X('dfr', '문틀 1.2T', 'alu', X0 + fl, X1 - fl, [stroke(J.map(([u, v]) => [v, top - u]), 1.2)], { e: [0, 0, -260] });
    k.Y('dgs', '문틀 고무', 'rubber', 4, y1, [rect(X0 + fl + 1, X0 + st - 1, f, f + 2.6), rect(X1 - st + 1, X1 - fl - 1, f, f + 2.6)], { e: [0, 0, -120] });
    for (const [u, v] of [[a, a + 28], [b - 28, b]]) k.Y('leaf', '문짝 뼈대', 'steel', bot, y1, [stroke([[u === a ? v : u, z0 + 1.8], [u === a ? u + .6 : v - .6, z0 + 1.8], [u === a ? u + .6 : v - .6, z1 - 1.8], [u === a ? v : u, z1 - 1.8]], 1.2)], { ...g, e: [0, 0, 160] });
    for (const [u, v] of [[bot, bot + 28], [y1 - 28, y1]]) k.X('leaf', '문짝 뼈대', 'steel', a + 1, b - 1, [stroke([[z0 + 1.8, u === bot ? v : u], [z0 + 1.8, u === bot ? u + .6 : v - .6], [z1 - 1.8, u === bot ? u + .6 : v - .6], [z1 - 1.8, u === bot ? v : u]], 1.2)], { ...g, e: [0, 0, 160] });
    k.B('dcore', '압축 허니컴·암면', core, a + 29, b - 29, bot + 29, y1 - 29, z0 + 1.6, z1 - 1.6, { ...g, e: [0, 0, 160] });
    for (const [u, v, d] of [[z0, z0 + 1.1, 60], [z1 - 1.1, z1, 300]]) k.B('leaf', '문짝 강판', 'skin', a, b, bot, y1, u, v, { ...g, e: [0, 0, d] });
    for (const [z, s] of [[z1, 1], [z0, -1]]) {
      const e = { ...g, e: [0, 0, s > 0 ? 400 : 0] }, z2 = v => s > 0 ? [z, z + v] : [z - v, z];
      k.Z('lev2', '손잡이', 'bolt', ...z2(8), [circ(26, 32, b - 62, 1010)], e); k.Z('lev2', '손잡이', 'bolt', ...z2(50), [circ(9, 20, b - 62, 1010)], e);
      const [p, q] = z2(50); k.B('lev2', '손잡이', 'bolt', b - 182, b - 53, 1001, 1019, s > 0 ? q - 6 : p - 10, s > 0 ? q + 10 : p + 6, { ...e, lvr: [b - 62, 1010] });
      k.Z('lev2', '열쇠 구멍', 'bolt', ...z2(8), [circ(20, 28, b - 62, 925)], e);
    }
    const px = X0 + fl + 1.5, pz = h + 5;
    for (const y of [230, (bot + y1) / 2, y1 - 230]) k.Y('dhin', '경첩', 'bolt', y - 50, y + 50, [circ(7, 20, px, pz)], { e: [0, 0, 340] });
    return { ids: ['dfr', 'dgs', 'leaf', 'dcore', 'dhin', 'lev2'], kind: 'swing', x: px, z: pz, sg: -1, step: ['문 달기', '문틀을 옆 패널과 물리고 문짝을 경첩 세 개로 답니다.'] };
  };
  /* 자동 슬라이딩 도어: 벽 바깥에 레일 커버(110×184)를 달고 문짝이 옆 칸 앞으로 지나간다 */
  const slide = (k, { X0, X1, T, W, top = 2100 }) => {
    const h = T / 2, a = X0 - 20, b = X1 + 20, y0 = 19, y1 = 2138, z0 = h + 10, z1 = h + 55, x2 = X1 + W + 20, g = { dr: 1 };
    const J = [[1, h - 12], [1, h - .6], [22, h - .6], [22, -h + .6], [1, -h + .6], [1, -h + 12]];
    for (const [x, s] of [[X0, 1], [X1, -1]]) k.Y('dfr', '문틀 1.2T', 'alu', 0, top, [stroke(J.map(([u, v]) => [x + s * u, v]), 1.2)], { e: [0, 0, -260] });
    k.X('dfr', '문틀 1.2T', 'alu', X0 + 22, X1 - 22, [stroke(J.map(([u, v]) => [v, top - u]), 1.2)], { e: [0, 0, -260] });
    k.X('opc', '레일 커버 110×184', 'alu', a - 6, x2, [stroke([[h + 1, 2290], [h + 1, 2296.4], [h + 109.4, 2296.4], [h + 109.4, 2112.6], [h + 62, 2112.6], [h + 62, 2126]], 1.4)], { e: [0, 90, 420] });
    for (const x of [a - 7.4, x2]) k.X('opc', '레일 커버 옆판', 'alu', x, x + 1.4, [rect(h + 1, h + 110, 2112, 2297)], { e: [0, 90, 420] });
    k.X('opr', '도어 레일', 'steel', a, x2 - 8, [stroke([[h + 2, 2270], [h + 2, 2150], [h + 22, 2150], [h + 22, 2160]], 3)], { e: [0, 60, 120] });
    k.B('opr', '모터', 'nylon', x2 - 330, x2 - 60, 2192, 2262, h + 30, h + 96, { e: [0, 60, 240] }); k.X('opr', '구동 벨트', 'rubber', a + 60, x2 - 60, [rect(h + 88, h + 92, 2200, 2214), rect(h + 88, h + 92, 2240, 2254)], { e: [0, 60, 240] });
    for (const x of [a + 160, b - 160]) { k.B('hgr', '문짝 행거', 'steel', x - 45, x + 45, 2139, 2205, h + 30, h + 34, { ...g, e: [0, 0, 240] }); for (const d of [-26, 26]) k.Z('hgr', '행거 바퀴', 'nylon', h + 14, h + 30, [circ(16, 24, x + d, 2181)], { ...g, e: [0, 0, 240] }); }
    for (const [z, zz, d] of [[z0, z0 + 1.2, 200], [z1 - 1.2, z1, 320]]) k.Z('leaf', '문짝 강판', 'skin', z, zz, [rect(a, b, y0, y0 + 160), rect(a, b, y1 - 160, y1), rect(a, a + 130, y0 + 160, y1 - 160), rect(b - 130, b, y0 + 160, y1 - 160)], { ...g, e: [0, 0, d] });
    k.Z('leaf', '문짝 뼈대', 'steel', z0 + 1.4, z1 - 1.4, [rect(a + .6, b - .6, y0 + .6, y0 + 28), rect(a + .6, b - .6, y1 - 28, y1 - .6), rect(a + .6, a + 28, y0 + 28, y1 - 28), rect(b - 28, b - .6, y0 + 28, y1 - 28), rect(a + 104, a + 129, y0 + 134, y1 - 134), rect(b - 129, b - 104, y0 + 134, y1 - 134), rect(a + 129, b - 129, y0 + 134, y0 + 159), rect(a + 129, b - 129, y1 - 159, y1 - 134)], { ...g, e: [0, 0, 260] });
    k.B('dgl', '강화유리', 'glass', a + 122, b - 122, y0 + 152, y1 - 152, (z0 + z1) / 2 - 3, (z0 + z1) / 2 + 3, { ...g, e: [0, 0, 260] });
    for (const z of [z1 + 40]) { k.Y('lev2', '손잡이', 'bolt', 860, 1260, [circ(11, 24, a + 62, z)], { ...g, e: [0, 0, 400] }); for (const y of [890, 1230]) k.Z('lev2', '손잡이', 'bolt', z1, z, [circ(7, 18, a + 62, y)], { ...g, e: [0, 0, 400] }); }
    k.B('gid', '하부 이탈 방지기', 'nylon', X1 - 16, X1 + 44, 0, 14, h + 2, h + 92, { e: [0, 0, 260] }); k.Y('gid', '하부 이탈 방지기', 'nylon', 14, 44, [circ(12, 24, X1 + 14, z1 + 14)], { e: [0, 0, 260] });
    return { ids: ['dfr', 'opc', 'opr', 'hgr', 'leaf', 'dgl', 'lev2', 'gid'], kind: 'slide', dx: X1 - X0 + 20, step: ['자동문 달기', '문틀 위에 레일과 모터를 달고 문짝을 겁니다. 문짝은 벽 바깥을 따라 옆 칸 앞으로 지나갑니다.'] };
  };
  /* 유리 10 mm와 폴리카보네이트 조인트 단면(비앤씨 상세도): 조인트는 유리 면과 평평하고 겉폭 6, 가운데 2 mm. 유리 끝은 폭 2, 깊이 1.25 mm로 깎는다 */
  const GC = 2, GD = 1.25;
  const gpane = (x0, x1, z) => [[x0, z - 5 + GD], [x0 + GC, z - 5], [x1 - GC, z - 5], [x1, z - 5 + GD], [x1, z + 5 - GD], [x1 - GC, z + 5], [x0 + GC, z + 5], [x0, z + 5 - GD]];
  const gjoint = (x, z) => [[x - 3, z - 5], [x + 3, z - 5], [x + 1, z - 5 + GD], [x + 1, z + 5 - GD], [x + 3, z + 5], [x - 3, z + 5], [x - 1, z + 5 - GD], [x - 1, z - 5 + GD]];
  const NODOOR = { ids: [], step: null };
  /* 유리문: 알파 35·80 입면도대로 프레임 없이, 힌지 쪽 모서리 철물과 옆 유리를 잡는 팔만 둔다. 치수는 입면도의 비율로 잰 추정값이다 */
  const gdoor = (k, { X0, X1, th, top = 2100 }) => {
    const a = X0 + 5, b = X1 - 5, g = { dr: 1 }, px = X0 + 58, zt = th / 2;
    k.B('dgl', '강화유리 문 ' + th + ' mm', 'glass', a, b, 8, top - 3, -zt, zt, { ...g, e: [0, 0, 260] });
    /* 물림쇠: 유리 끝은 넓고 안쪽으로 가늘어지며 끝이 둥글다. y0은 유리 끝, d는 뻗는 방향 */
    const clamp = (y0, d) => { const p = [[-34.5, 0], [-34.5, 84], [-24.5, 96]]; for (let i = 0; i <= 12; i++) { const t = Math.PI * i / 12; p.push([-24.5 * Math.cos(t), 268 + 24.5 * Math.sin(t)]); } p.push([24.5, 96], [34.5, 84], [34.5, 0]); return p.map(([x, y]) => [px + x, y0 + d * y]); };
    const faces = f => { for (const s of [-1, 1]) f(s, (u, v) => s > 0 ? [zt + u, zt + v] : [-zt - v, -zt - u]); };
    faces((s, z) => {
      const e = { e: [0, 0, 260 + s * 120] }, f = { e: [0, 90, s * 120] };
      for (const [n, y0, d, o] of [['문 위쪽 힌지 물림쇠', top - 3, -1, { ...g, ...e }], ['문 아래쪽 힌지 물림쇠', 6, 1, { ...g, ...e }], ['위 유리 힌지 물림쇠', top + 3, 1, f]]) { k.Z('pat', n, 'bolt', ...z(.4, 11), [clamp(y0, d)], o); for (const y of [130, 200]) k.Z('pat', n, 'steel', ...z(11, 13), [circ(7, 18, px, y0 + d * y)], o); }
      k.Z('lev2', '하단 잠금쇠', 'bolt', ...z(.4, 12), [rect(b - 100, b, 15, 35)], { ...g, ...e });
      k.Y('lev2', '손잡이', 'bolt', 690, 990, [circ(11, 24, b - 40, s * 48)], { ...g, e: [0, 0, 260 + s * 160] }); for (const y of [740, 940]) k.Z('lev2', '손잡이', 'bolt', ...z(0, 48 - zt), [circ(7, 18, b - 40, y)], { ...g, e: [0, 0, 260 + s * 160] });
      /* 문 위 유리를 옆 유리에 잡아 주는 꺾인 팔 */
      for (const [x, d] of [[px, -1], [X1 - 54, 1]]) for (const [u, y] of [[x, top + 167], [x + d * 154, top + 304]]) k.Z('arm', '유리 고정 팔', 'bolt', ...z(.4, 9), [circ(17, 24, u, y)], f);
    });
    for (const [x, d] of [[px, -1], [X1 - 54, 1]]) {
      const f = { e: [0, 90, 240] }, z = zt + 24, x2 = x + d * 154, y1 = top + 167, y2 = top + 235, y3 = top + 304, n = '유리 고정 팔';
      for (const [u, y] of [[x, y1], [x2, y3]]) k.Z('arm', n, 'bolt', zt + 9, z + 9, [circ(9, 20, u, y)], f);
      k.Y('arm', n, 'bolt', y1 - 9, y2, [circ(9, 20, x, z)], f); k.Y('arm', n, 'bolt', y2, y3 + 9, [circ(9, 20, x2, z)], f); k.X('arm', n, 'bolt', Math.min(x, x2) - 9, Math.max(x, x2) + 9, [circ(9, 20, z, y2)], f);
    }
    k.Y('dhin', '힌지 축', 'bolt', top - 40, top + 40, [circ(5, 16, px, 0)], { e: [0, 90, 0] });
    k.Y('dhin', '바닥 힌지 축', 'bolt', -36, 12, [circ(11, 24, px, 0)], { e: [0, -160, 0] }); k.B('dhin', '바닥 힌지', 'steel', X0 + 3, X0 + 211, -49, -1.5, -38, 38, { e: [0, -160, 0] });
    return { ids: ['dhin', 'arm', 'dgl', 'pat', 'lev2'], kind: 'swing', x: px, z: 0, sg: -1, step: ['유리문 달기', '바닥 힌지를 묻고, 문 위 유리를 꺾인 팔로 옆 유리에 고정합니다. 힌지 쪽 위아래를 물림쇠로 물어 유리문을 세우고 손잡이를 답니다.'] };
  };

  /* 벽 잇기: 다른 벽의 부품을 옮기고 돌린다. xf = [x, z, 회전]. 회전 -90°면 벽 길이 방향이 +z로 간다 */
  const Q = Math.PI / 2, put = (M, xf, w) => M.parts.map(q => ({ ...q, xf, w }));
  const bounds = parts => {
    const b = [1e9, -1e9, 1e9, -1e9];
    for (const q of parts) { if (q.kind === 'c') continue; const xs = q.kind === 'x' ? [q.a, q.b] : q.polys.flat().map(p => p[0]), zs = q.kind === 'z' ? [q.a, q.b] : q.polys.flat().map(p => q.kind === 'x' ? p[0] : p[1]), [ox, oz, r] = q.xf || [0, 0, 0], [ax, az] = q.at || [0, 0]; for (const x of [Math.min(...xs) + ax, Math.max(...xs) + ax]) for (const z of [Math.min(...zs) + az, Math.max(...zs) + az]) { const X = ox + x * Math.cos(r) + z * Math.sin(r), Z = oz - x * Math.sin(r) + z * Math.cos(r); b[0] = Math.min(b[0], X); b[1] = Math.max(b[1], X); b[2] = Math.min(b[2], Z); b[3] = Math.max(b[3], Z); } }
    return b;
  };
  const JN = { L: '코너 (2-WAY)', T: 'T자 (3-WAY)', X: '십자 (4-WAY)', A: '135° 코너' };
  const join = (M, others, extra, jt, c, step) => {
    const parts = [...M.parts, ...others.flatMap(([m, xf], i) => put(m, xf, i + 1)), ...extra], ids = [...new Set(extra.map(q => q.id))];
    return { ...M, parts, level: 0, jt, box: bounds(parts), steps: [...M.steps, ...(ids.length ? [[...step, ids]] : [])], spec: [...M.spec, ['연결부', JN[c]]] };
  };
  const withDoor = (M, d, txt) => { if (!d || !d.kind) return M; return { ...M, door: d, moveName: '문 열기', steps: [...M.steps, [...d.step, d.ids]], spec: [...M.spec, ['문', txt]] }; };

  /* 패널 종류별 강판·유리 구간(바닥에서의 높이) */
  const ZONES = {
    AS: b => [['s', b, H]], AG: b => [['g', b, H]],
    GT: b => [['s', b, 2060], ['g', 2060, H]], HG: b => [['s', b, 1000], ['g', 1000, H]],
    HGST: b => [['s', b, 1000], ['g', 1000, 2060], ['s', 2060, H]],
    MG: b => { const n = 5, h = (H - b) / n; return Array.from({ length: n }, (_, i) => ['g', b + i * h, b + (i + 1) * h]); },
  };

  /* ---------- SGP ---------- */
  const sgp1 = (T, type, ac, c = {}) => {
    const k = kit(), sd = T - 25, h = sd / 2, W = 865, J = 10, P = W + J + 10, n = c.n || 3, top = H - 12, di = c.u ? 1 : -1, gap = c.u ? [di * P + 5, (di + 1) * P - 5] : null, L = n * P, ca = -(c.cl || 0), cb = L + (c.cr || 0);
    const stud = (x, s) => stroke([[x - s * 22, -h + 10], [x - s * 22, -h + 1.5], [x + s * 22, -h + 1.5], [x + s * 22, h - 1.5], [x - s * 22, h - 1.5], [x - s * 22, h - 10]], 1.2);
    const Z = { A: [['s', 100, top]], B: [['s', 100, 1500], ['g', 1500, top]], C: [['s', 100, 1000], ['g', 1000, 1950], ['s', 1950, top]], D: [['g', 100, top]] };
    for (const [a, b] of segs(ca, cb, gap)) k.X('base', '베이스 채널 STL 1.0T', 'steel', a, b, [stroke([[-h, 100], [-h, .5], [h, .5], [h, 100]], 1.2)], { e: [0, -160, 0] });
    for (let x = 150; x < n * P; x += 600) if (out(x, gap)) k.Y('pin', '힐티 핀', 'bolt', -28, 6, [circ(3, 12, x, 0)], { e: [0, 140, 0] });
    k.X('top', '상부 채널 STL 0.8T', 'steel', ca, cb, [stroke([[-h, H - 38], [-h, H - .5], [h, H - .5], [h, H - 38]], 1.2)], { e: [0, 160, 0] });
    for (let i = 0; i <= n; i++) {
      const x = i * P;
      if (i > 0 || c.sl) k.Y('stud', `스터드 ${sd}×45×0.8T`, 'steel', 4, H - 4, [stud(i ? x : 23, i ? 1 : -1)], { e: [0, 0, 0] });
      if (i > 0 && i < n) for (const s of [-1, 1]) {
        k.Y('rub', '조인트 고무 8×11', 'rubber', 100, top, [rect(x - 4, x + 4, s * h, s * (h + 7))], { e: [0, 0, s * 300] });
        k.Y('pvc', 'PVC 커버', 'pvc', 100, top, [rect(x - 5, x + 5, s * (h + 7), s * (h + 11.6))], { e: [0, 0, s * 380] });
      }
    }
    for (let i = 0; i < n; i++) {
      const ty = i < 2 ? type : 'A', x0 = i * P + (i || c.sl ? 5 : 0), x1 = (i + 1) * P - 5;
      for (const [q, a, b] of i === di ? [['s', 2100, top]] : Z[ty]) {
        if (q === 's') {
          k.B('wool', ac ? '미네랄울 100K·압축 허니컴(차음형)' : '글라스울 24K-40T', ac ? 'mineral' : 'wool', i * P + (i ? 24 : c.sl ? 46 : 0), (i + 1) * P - 24, a === 100 ? 6 : a + 30, b - (b === top ? 26 : 30), -h + 3, h - 3, { p: i });
          for (const s of [-1, 1]) {
            k.B('gyp', '석고보드 12.5T', 'gyp', x0, x1, a, b, s * h, s * (h + 12), { p: i, e: [0, 0, s * 130] });
            k.B('skin', 'PCM 강판 0.5T', 'skin', x0, x1, a, b, s * (h + 12), s * (h + 12.8), { p: i, e: [0, 0, s * 230] });
          }
        } else {
          k.B('glass', '유리', 'glass', x0 + 26, x1 - 26, a + 30, b - 30, -4, 4, { p: i, e: [0, 0, 60] });
          for (const [u, v] of [[a, a + 38], [b - 38, b]]) k.X('frame', '창틀 AL 1.5T 분체도장', 'alu', x0, x1, [rect(-T / 2, -6, u, v), rect(6, T / 2, u, v), rect(-6, 6, u === a ? u : v - 26, u === a ? u + 26 : v)], { p: i, e: [0, 0, 180] });
          for (const [u, v] of [[x0, x0 + 34], [x1 - 34, x1]]) k.Y('frame', '창틀 AL 1.5T 분체도장', 'alu', a + 38, b - 38, [rect(u, v, -T / 2, -6), rect(u, v, 6, T / 2), rect(u === x0 ? u : v - 24, u === x0 ? u + 24 : v, -6, 6)], { p: i, e: [0, 0, 180] });
          for (const s of [-1, 1]) k.X('caulk', '코킹', 'rubber', x0 + 34, x1 - 34, [rect(s * 4, s * 6, a + 36, a + 39), rect(s * 4, s * 6, b - 39, b - 36)], { p: i, e: [0, 0, 60] });
        }
      }
    }
    const d = c.u ? swing(k, { X0: gap[0], X1: gap[1], T, fl: 32, lt: 40, bot: 7 }) : null;
    return withDoor({ parts: k.parts, L: n * P, H, T, W: P, n, ceil: H, steps: [
      ['바닥 채널 고정', '베이스 채널을 먹줄에 맞춰 놓고 힐티 핀으로 고정합니다.', ['base', 'pin']],
      ['상부 채널 고정', '천장 M-BAR에 상부 채널을 고정합니다.', ['top']],
      ['스터드 세우기', `패널 폭에 맞춰 ${P} mm 간격으로 스터드를 세웁니다.`, ['stud']],
      ['단열재 채우기', ac ? '차음형은 미네랄울 100K와 압축 허니컴을 채웁니다.' : '글라스울 24K를 스터드 사이에 채웁니다. 도면에는 선택 사항입니다.', ['wool']],
      ['석고보드와 창틀', '양쪽에 석고보드를 대고, 유리 구간에는 창틀을 끼웁니다.', ['gyp', 'frame', 'glass', 'caulk']],
      ['강판 덮기', 'PCM 강판을 덮습니다. 아래 100 mm는 걸레받이로 남습니다.', ['skin']],
      ['조인트 마감', '10 mm 줄눈에 고무를 넣고 PVC 커버로 덮습니다.', ['rub', 'pvc']]],
      spec: [['두께', `${T} mm`], ['스터드', `${sd}×45×0.8T`], ['보드', '석고보드 12.5T 양면'], ['강판', 'PCM 0.5T'], ['패널 피치', `${P} mm (패널 865 + 줄눈)`], ['걸레받이', '100 mm']] }, d, '여닫이, 문짝 805 mm, 문틀 1.2T');
  };
  /* 석고·강판 벽의 코너와 T자: 절곡 채널로 모서리를 덮는다 */
  const gypJoin = (mk, T, sd, pitch) => (c, u) => {
    const h = T / 2, off = (T - sd) / 2, k = kit(), step = [c === 'L' ? '모서리 덮기' : '벽 맞대기', c === 'L' ? '두 벽의 끝 스터드를 맞대고 절곡한 코너 채널로 바깥 모서리를 덮습니다.' : '지나가는 벽에 채널을 대고 갈라지는 벽을 맞댑니다.'];
    if (c === 'L') {
      const M = mk({ n: 3, u, cr: h + sd / 2, ok: T }), L = M.L, B = mk({ n: 2, sl: 1, cl: off, ol: T, plain: 1 });
      k.Y('post', '코너 채널 0.5T', 'skin', 100, H - 12, [stroke([[L - 1, -h + 14], [L - 1, -h + .4], [L + T - .4, -h + .4], [L + T - .4, h + 1], [L + T - 14, h + 1]], .9)], { e: [160, 0, -160] });
      k.Y('post', '안쪽 코너 앵글 30×30', 'alu', 100, H - 12, [stroke([[L - 30, h + .8], [L - .8, h + .8], [L - .8, h + 30]], 1.2)], { e: [-80, 0, 80] });
      return join(M, [[B, [L + h, h, -Q]]], k.parts, [L + h, 0], c, step);
    }
    const M = mk({ n: 4, u }), x = pitch * 3.5, B = mk({ n: 2, sl: 1, cl: off, plain: 1, st: 1 }), xf = [x, h, -Q];
    k.Y('post', 'T자 채널', 'alu', 100, H - 12, [stroke([[30, -h - .8], [.8, -h - .8], [.8, h + .8], [30, h + .8]], 1.2)], { xf, w: 1, e: [-60, 0, 0] });
    return join(M, [[B, xf]], k.parts, [x, 0], c, step);
  };
  const sgp = (T, type, ac, c, u) => { const mk = q => sgp1(T, q.plain ? 'A' : type, ac, q); return c && c !== 'I' ? gypJoin(mk, T, T - 25, 885)(c, u) : mk({ u }); };

  /* ---------- LSP ---------- */
  const lsp1 = (T, type, c = {}) => {
    const k = kit(), wall = T === 55, sd = { 75: 50, 100: 50, 125: 75, 55: 42 }[T], lay = T === 100 || T === 125 ? 2 : 1, h = sd / 2, n = c.n || 3, P = PW, top = H - 4, sides = wall ? [1] : [-1, 1], di = c.u ? 1 : -1, gap = c.u ? [di * P + 1, (di + 1) * P - 1] : null, L = n * P, ca = -(c.cl || 0), cb = L + (c.cr || 0);
    const stud = (x, s) => stroke([[x - s * 22, -h + 10], [x - s * 22, -h + 1.5], [x + s * 22, -h + 1.5], [x + s * 22, h - 1.5], [x - s * 22, h - 1.5], [x - s * 22, h - 10]], 1.2);
    const Z = { A: [['s', 100, top]], B: [['s', 100, 1600], ['g', 1600, top]], C: [['s', 100, 1000], ['g', 1000, 1900], ['s', 1900, top]] };
    if (wall) k.B('conc', '건물 벽체', 'conc', 0, n * P, 0, H, -h - 90, -h - 1, { e: [0, 0, -160], fix: 1 });
    for (const [a, b] of segs(ca, cb, gap)) k.X('base', '바닥 찬넬 45×1mm', 'steel', a, b, [stroke([[-h, 45], [-h, .5], [h, .5], [h, 45]], 1.2)], { e: [0, -160, 0] });
    for (const s of sides) for (const [a, b] of segs(s < 0 ? -(c.ol || 0) : 0, L + (s < 0 ? c.ok || 0 : 0), gap)) k.X('skirt', '걸레받이 받침 100', 'alu', a, b, [stroke([[s * h, 96], [s * (h + lay * 12.5 - 2), 96], [s * (h + lay * 12.5 - 2), 2]], 1.2)], { e: [0, -60, s * 160] });
    k.X('top', '상부 찬넬 45×0.5mm', 'steel', ca, cb, [stroke([[-h, H - 45], [-h, H - .5], [h, H - .5], [h, H - 45]], 1.2)], { e: [0, 160, 0] });
    for (let x = 300; x < n * P; x += 600) if (out(x, gap)) k.Y('pin', '콘크리트 못 @600', 'bolt', -28, 6, [circ(3, 12, x, 0)], { e: [0, 140, 0] });
    for (let i = c.sl ? 0 : 1; i <= n; i++) k.Y('stud', `스터드 ${sd}×45×0.8T`, 'steel', 4, H - 4, [stud(i ? i * P : 23, i ? 1 : -1)], {});
    for (let i = 0; i < n; i++) {
      const ty = i < 2 ? type : 'A', x0 = i * P, x1 = (i + 1) * P;
      for (const [q, a, b] of i === di ? [['s', 2100, top]] : (Z[ty] || Z.A)) {
        if (q === 's') {
          k.B('wool', '글라스울 24K-50T', 'wool', x0 + (i ? 24 : c.sl ? 46 : 0), x1 - 24, a === 100 ? 6 : a + 30, b - 30, -h + 3, h - 3, { p: i });
          for (const s of sides) {
            if (lay === 2) k.B('gyp1', '석고보드 12.5T (안쪽)', 'gyp', x0 + 1, x1 - 1, a, b, s * h, s * (h + 12.3), { p: i, e: [0, 0, s * 110] });
            const z = h + (lay - 1) * 12.5;
            k.B('gyp', '석고보드 12.5T', 'gyp', x0 + (i ? 9 : 0), x1 - 1, a, b, s * z, s * (z + 11.8), { p: i, e: [0, 0, s * 210] });
            /* 강판: 옆 패널 밑으로 물리는 겹침 이음 */
            k.Y('skin', '컬러강판 0.5T 럭스틸', 'skin', a, b, [stroke([[x0 + (i ? 14 : 0), s * (z + 1)], [x0 + (i ? 1 : 0), s * (z + 12.2)], [x1 - .8, s * (z + 12.2)], [x1 + 11, s * (z + 1.6)]].slice(i ? 0 : 1, i === n - 1 ? 3 : 4), .9)], { p: i, e: [0, 0, s * 210] });
            if (i < n - 1) for (let y = 260; y < b; y += 450) if (y > a) k.Z('screw', '스테인리스 피스 8×32', 'bolt', ...(s > 0 ? [z - 20, z + 3] : [-z - 3, -z + 20]), [circ(2.4, 10, x1 + 6, y)], { p: i, e: [0, 0, s * 320] });
          }
        } else {
          k.B('glass', '유리', 'glass', x0 + 28, x1 - 28, a + 30, b - 30, -4, 4, { p: i, e: [0, 0, 60] });
          for (const [u, v] of [[a, a + 40], [b - 40, b]]) k.X('frame', '창틀 1.4T 럭스틸', 'skin', x0, x1, [rect(-T / 2, -6, u, v), rect(6, T / 2, u, v), rect(-6, 6, u === a ? u : v - 26, u === a ? u + 26 : v)], { p: i, e: [0, 0, 180] });
          for (const [u, v] of [[x0 + .5, x0 + 38], [x1 - 38, x1 - .5]]) k.Y('frame', '창틀 1.4T 럭스틸', 'skin', a + 40, b - 40, [rect(u, v, -T / 2, -6), rect(u, v, 6, T / 2), rect(u < x0 + 1 ? u : v - 24, u < x0 + 1 ? u + 24 : v, -6, 6)], { p: i, e: [0, 0, 180] });
        }
      }
    }
    const d = c.u ? swing(k, { X0: gap[0], X1: gap[1], T, fl: 30, lt: 45 }) : null;
    return withDoor({ parts: k.parts, L: n * P, H, T: wall ? 60 : T, W: P, n, ceil: H, steps: [
      ['바닥·상부 찬넬', '바닥은 콘크리트 못(600 간격), 천장은 피스로 찬넬을 고정합니다.', ['conc', 'base', 'pin', 'top']],
      ['스터드 세우기', '900 mm 간격으로 스터드를 세웁니다.', ['stud']],
      ['단열재 채우기', '글라스울 24K를 채웁니다.', ['wool']],
      ...(lay === 2 ? [['안쪽 석고보드', '일반 석고보드 한 겹을 먼저 붙입니다.', ['gyp1']]] : []),
      ['LSP 패널과 숨은 피스', '강판과 석고보드가 붙은 패널을 대고 끝단에 피스를 박습니다. 다음 패널이 그 위를 덮어 피스가 보이지 않습니다.', ['gyp', 'skin', 'screw', 'frame', 'glass']],
      ['걸레받이', '아래 100 mm를 걸레받이로 마감합니다.', ['skirt']]],
      spec: [['두께', `${T} mm`], ['패널', '석고보드 12.5T + 컬러강판 0.5T'], ['스터드', `${sd}×45×0.8T`], ['석고보드', lay === 2 ? '한쪽에 2겹' : '한쪽에 1겹'], ['패널 폭', '900 mm'], ['이음', '겹침 이음, 피스 숨김']] }, d, '여닫이, 문짝 두께 45 mm');
  };
  const lsp = (T, type, c, u) => { const mk = q => lsp1(T, q.plain ? 'A' : type, q); return T !== 55 && c && c !== 'I' ? gypJoin(mk, T, { 75: 50, 100: 50, 125: 75 }[T], PW)(c, u) : mk({ u: T === 55 ? 0 : u }); };

  /* ---------- 프리미엄 3종(60T/80T 강판 패널) ---------- */
  const prem1 = (kind, T, type, c = {}) => {
    const k = kit(), n = c.n || 3, h = T / 2, W = 1000, L = n * W, di = c.u ? c.di ?? 1 : -1, gap = c.u ? [di * W + 28.5, (di + 1) * W - 28.5] : null, X3 = (...q) => { for (const [a, b] of segs(q[3], q[4], gap)) k.X(q[0], q[1], q[2], a, b, q[5], q[6]); }, by = kind === 'clip' ? 70 : 100, topY = H - 32, lv = { lv: 1 };
    const vert = (x, s) => [stroke([[x + s * 28, -h + 14], [x + s * 28, -h + 2], [x + s * 24, -h + 2]], 1.6), stroke([[x + s * 28, -h + 14], [x + s * 14, -h + 14], [x + s * 14, h - 14], [x + s * 28, h - 14]], 1.6), stroke([[x + s * 28, h - 14], [x + s * 28, h - 2], [x + s * 24, h - 2]], 1.6)];
    /* 바닥 */
    if (kind === 'clip') {
      X3('inner', '이너 베이스 찬넬', 'char', 0, L, [stroke([[-h + 4, 26], [-h + 4, 1], [h - 4, 1], [h - 4, 26]], 1.6), stroke([[-13, 1], [-13, 17], [13, 17], [13, 1]], 1.6)], { e: [0, -170, 0], lv: 1 });
      X3('outer', '아웃 베이스 찬넬', 'char', 0, L, [stroke([[-h + 1, 8], [-h + 1, by - 1], [-15, by - 1], [-15, by - 22], [15, by - 22], [15, by - 1], [h - 1, by - 1], [h - 1, 8]], 1.6)], { e: [0, -60, 0] });
    } else {
      X3('inner', '바닥 채널', 'char', 0, L, [stroke([[-h + 5, 34], [-h + 5, 1], [h - 5, 1], [h - 5, 34]], 1.6)], { e: [0, -170, 0], lv: 1 });
      X3('outer', '베이스 채널', 'char', 0, L, [stroke([[-h + 1, 12], [-h + 1, by - 1], [h - 1, by - 1], [h - 1, 12]], 1.4)], { e: [0, -60, 0] });
      X3('ret', '베이스 리테이너 클립', 'pvc', 0, L, [stroke([[-20, by + 9], [-14, by + 2], [14, by + 2], [20, by + 9]], 2)], { e: [0, -20, 0] });
    }
    for (let i = 0; i < n; i++) if (i !== di) for (const f of [.12, .88]) leveler(k, (i + f) * W, 4, by - 2, lv);
    /* 천장 */
    k.X('ceil', 'AL 천장 채널', 'alu', 0, L, [stroke([[-11, H - 66], [-11, H - .8], [11, H - .8], [11, H - 66]], 1.4), stroke([[-10, H - 16], [10, H - 16]], 1.4)], { e: [0, 170, 0] });
    for (let i = 0; i < n; i++) {
      const x0 = i * W + (i ? 28.5 : 0), x1 = (i + 1) * W - (i < n - 1 ? 28.5 : 0), ty = i < 2 ? type : 'AS', zs = (i === di ? [['s', 2100, H]] : ZONES[ty](by)).map(z => [z[0], z[1], Math.min(z[2], topY)]);
      for (const s of [-1, 1]) k.X('tre', '상부 보강재', 'steel', x0, x1, [stroke([[s * (h - 1.5), topY - 82], [s * (h - 1.5), topY - 2], [s * 14, topY - 2], [s * 14, topY - 40]], 1.4)], { p: i, e: [0, 60, 0] });
      zs.forEach(([q, a, b], j) => {
        const ta = j === 0 ? 0 : 0;
        if (q === 's') {
          const c1 = b >= topY - 1 ? topY - 84 : b - 2;
          k.B('core', T === 80 || kind === 'clip' ? '미네랄울 100K-25T·압축 허니컴' : '허니컴·암면', 'mineral', x0 + 1, x1 - 1, a + 2 + ta, c1, -h + 1.6, h - 1.6, { p: i });
          for (const s of [-1, 1]) k.B('skin', `PCM 컬러강판 ${T === 80 ? '0.8' : '0.7'}T`, 'skin', x0, x1, a, b, s * (h - .9), s * h, { p: i, e: [0, 0, s * 200] });
        } else {
          const f = 42, g0 = a + (a === by ? 60 : f / 2), g1 = b - (b >= topY - 1 ? 60 : f / 2);
          k.B('glass', '유리 5/8 mm', 'glass', x0 + 34, x1 - 34, g0 - 10, g1 + 10, -4, 4, { p: i, e: [0, 0, 0] });
          for (const s of [-1, 1]) {
            k.Z('gfr', 'AL 글레이징 비드', 'skin', s > 0 ? 5 : -h, s > 0 ? h : -5, [rect(x0, x1, a, g0), rect(x0, x1, g1, b), rect(x0, x0 + 44, g0, g1), rect(x1 - 44, x1, g0, g1)], { p: i, e: [0, 0, s * 160] });
            k.Z('gsk', '글레이징 고무', 'rubber', ...(s > 0 ? [4, 12] : [-12, -4]), [rect(x0 + 44, x1 - 44, g0, g0 + 3), rect(x0 + 44, x1 - 44, g1 - 3, g1), rect(x0 + 44, x0 + 47, g0, g1), rect(x1 - 47, x1 - 44, g0, g1)], { p: i, e: [0, 0, s * 80] });
          }
        }
      });
      /* 세로 조인트 */
      for (const [x, s] of [...(i === n - 1 && c.re ? [[L + 23, -1]] : []), ...(i === 0 && c.le ? [[-23, 1]] : [])]) k.Y('vert', 'AL 세로 프레임', 'alu', by, topY, vert(x, s), { e: [s * 60, 0, 0] });
      if (i < n - 1) {
        const x = (i + 1) * W, y0 = by, y1 = topY;
        for (const s of [-1, 1]) k.Y('vert', 'AL 세로 프레임', 'alu', y0, y1, vert(x, s), { e: [s * 60, 0, 0] });
        if (kind === 'plus') k.Y('key', '정션 키', 'rubber', y0, y1, [[[x - 13, -5], [x - 7, -11], [x, -6], [x + 7, -11], [x + 13, -5], [x + 8, 0], [x + 13, 5], [x + 7, 11], [x, 6], [x - 7, 11], [x - 13, 5], [x - 8, 0]]], { e: [0, 260, 0] });
        else if (kind === 'prem') k.Y('key', '조인트 각관', 'steel', y0, y1, [stroke([[x - 11, -11], [x + 11, -11], [x + 11, 11], [x - 11, 11], [x - 11, -9.5]], 1.6)], { e: [0, 260, 0] });
        if (kind !== 'plus') for (const s of [-1, 1]) for (let y = by + 160; y < y1; y += 420) k.B('clip', '포인트 클립', 'red', x - 10, x + 10, y, y + 40, s * (h - 15), s * (h - 6), { e: [0, 0, s * 130] });
        for (const s of [-1, 1]) k.Y('cap', kind === 'prem' ? '스틸 캡' : 'AL 포스트 캡', 'skin', y0, y1, [stroke([[x - 22, s * (h - 9)], [x - 25, s * (h - 1)], [x - 28, s * (h - .8)], [x + 28, s * (h - .8)], [x + 25, s * (h - 1)], [x + 22, s * (h - 9)]].filter((_, j) => j !== 1 && j !== 4), 1.4)], { e: [0, 0, s * 260] });
      }
    }
    const d = c.u === 1 ? swing(k, { X0: gap[0], X1: gap[1], T, fl: 22.5, bot: 9 }) : c.u === 2 ? slide(k, { X0: gap[0], X1: gap[1], T, W }) : null;
    return withDoor({ parts: k.parts, L, H, T, W, n, ceil: H, level: d ? 0 : 20, steps: [
      [kind === 'clip' ? '이너 베이스 놓기' : '바닥 채널 놓기', '바닥에 구멍을 거의 내지 않고 놓습니다.', ['inner']],
      ['천장 채널 고정', 'AL 천장 채널을 천장에 고정합니다. 패널 윗면은 채널에 물리기만 합니다.', ['ceil']],
      ['레벨러와 베이스', '레벨러 볼트로 높이를 맞춘 뒤 베이스 채널을 얹습니다.', ['lev', 'levn', 'outer', 'ret']],
      ['패널 세우기', '공장에서 만든 패널을 상부 채널에 끼우고 베이스에 내려놓습니다.', ['core', 'skin', 'tre', 'glass', 'gfr', 'gsk', 'vert']],
      [kind === 'plus' ? '정션 키 끼우기' : '클립으로 잇기', kind === 'plus' ? '양쪽 세로 프레임 사이에 정션 키를 끼워 잇습니다.' : '포인트 클립으로 옆 패널과 잇습니다.', ['key', 'clip']],
      ['캡 덮기', '57 mm 폭 캡을 눌러 끼워 조인트를 덮습니다.', ['cap']]],
      spec: [['두께', `${T} mm`], ['강판', `PCM ${T === 80 ? '0.8' : '0.7'}T`], ['조인트', { prem: '각관 + 클립, 57 mm 캡', clip: '포인트 클립 + AL 포스트 캡 57 mm', plus: '정션 키 + AL 캡 57 mm' }[kind]], ['베이스 높이', `${by} mm`], ['천장 여유', '32 mm'], ['높이 조절', '하부 ±20 mm']] }, d, c.u === 2 ? '자동 슬라이딩, 레일 커버 110×184' : '여닫이, 문짝 892×2064×45');
  };
  /* 포스트로 잇기: 기둥은 벽 두께와 같은 사각, 벽이 없는 면은 캡으로 덮는다 */
  const prem = (kind, T, type, c, u) => {
    if (!c || c === 'I') return prem1(kind, T, type, { u });
    const two = c === 'T' || c === 'X', h = T / 2, by = kind === 'clip' ? 70 : 100, y0 = by, y1 = H - 32, k = kit();
    const M = prem1(kind, T, type, { n: two ? 2 : 3, re: 1, u, di: two ? 0 : 1 }), L = M.L, br = n => prem1(kind, T, 'AS', { n, le: 1 });
    const loop = (p, t) => stroke([...p, [p[0][0] + (p[1][0] - p[0][0]) * .02, p[0][1] + (p[1][1] - p[0][1]) * .02]], t);
    const base = (p, a, b, m) => k.Y('post', m, 'char', a, b, [p], { e: [0, -60, 0] });
    if (c === 'A') {
      const t8 = Math.tan(Math.PI / 8), a = h * t8 + 14, C = [L + a, 0], r = Math.SQRT1_2, d = [r, r], N = [r, -r], S = [C[0] + a * d[0], a * d[1]];
      const side = (o, s) => [[L + 1, -s * o], [C[0] + s * o * t8, -s * o], [S[0] + s * o * N[0] - d[0], S[1] + s * o * N[1] - d[1]]];
      const i = h - 9.7, A = side(i, 1), B = side(i, -1);
      k.Y('post', '135° 포스트', 'alu', y0, y1, [loop([...A, ...B.slice().reverse()], 1.6)], { e: [0, 260, 0] }); base([...side(h - 1, 1), ...side(h - 1, -1).reverse()], 0, by - 1, '포스트 받침');
      for (const s of [1, -1]) { const q = side(h - .8, s), w = side(h - 8, s); k.Y('pcap', '135° 포스트 캡', 'skin', y0, y1, [stroke([[w[0][0] + 5, w[0][1]], [q[0][0] + .8, q[0][1]], q[1], [q[2][0] - d[0] * .8, q[2][1] - d[1] * .8], [w[2][0] - d[0] * 5, w[2][1] - d[1] * 5]], 1.4)], { e: [s * 90, 0, -s * 220] }); }
      return join(M, [[br(2), [S[0], S[1], -Math.PI / 4]]], k.parts, [C[0], 0], c, ['포스트로 잇기', '꺾인 포스트에 양쪽 패널을 클립으로 물리고 캡을 덮습니다.']);
    }
    const cx = L + h, i = h - 9.7, w = (T - 3) / 2;
    k.Y('post', `포스트 ${T}×${T}`, 'alu', y0, y1, [loop([[cx - i, -i], [cx + i, -i], [cx + i, i], [cx - i, i]], 1.6)], { e: [0, 260, 0] }); base(rect(cx - h + 1, cx + h - 1, -h + 1, h - 1), 0, by - 1, '포스트 받침');
    for (const [nx, nz] of c === 'L' ? [[0, -1], [1, 0]] : c === 'T' ? [[0, -1]] : []) {
      const at = (u, v) => [cx + nx * v - nz * u, nz * v + nx * u], e = [nx * 260, 0, nz * 260];
      k.Y('pcap', `포스트 캡 ${T - 3} mm`, 'skin', y0, y1, [stroke([at(-w + 6, h - 9), at(-w, h - .8), at(w, h - .8), at(w - 6, h - 9)], 1.4)], { e });
      for (let y = by + 160; y < y1; y += 420) k.Y('pclip', '포인트 클립', 'red', y, y + 40, [[at(-10, h - 9.4), at(10, h - 9.4), at(10, h - 4), at(-10, h - 4)]], { e: e.map(v => v / 2) });
    }
    const o = [[br(2), [cx, h, -Q]]]; if (two) o.push([br(1), [L + T, 0, 0]]); if (c === 'X') o.push([br(2), [cx, -h, Q]]);
    return join(M, o, k.parts, [cx, 0], c, ['포스트로 잇기', c === 'X' ? '사각 포스트의 네 면에 패널을 클립으로 물립니다.' : '사각 포스트에 패널을 클립으로 물리고, 남은 면은 캡으로 덮습니다.']);
  };

  /* ---------- 알파 80 : 도면의 이너/아우터 베이스·글라스 채널·사이드 비드 ---------- */
  const a80x = (dbl, c = {}) => {
    const k = kit(), n = c.n || 4, W = 900, L = n * W, di = c.u ? 1 : -1, gap = c.u ? [di * W, (di + 1) * W] : null, R = L + (c.cr || 0), X3 = (...q) => { for (const [a, b] of segs(q[3], q[4], gap)) k.X(q[0], q[1], q[2], a, b, q[5], q[6]); }, gl = z => c.gl ? c.gl(z) : 0, gr = z => c.gr ? c.gr(z) : 0;
    const bd = [stroke([[-38.2, 79], [-38.2, 106.4], [-8.5, 106.4], [-8.5, 95.2], [-38.2, 95.2]], 1.3), stroke([[-23.4, 95.8], [-23.4, 105.8]], 1.2), stroke([[-14, 92], [-17.5, 92], [-17.5, 79]], 1.1)];
    const bd2 = [stroke([[-38.2, 79], [-38.2, 84]], 1.3), stroke([[-20, 79], [-20, 106.4], [20, 106.4], [20, 79]], 1.3)];
    const beads = dbl ? [bd2] : [bd, bd.map(p => flip(p))], zs = dbl ? [-29, 29] : [0], up2 = p => up(p, H + 29, -1).reverse();
    X3('inner', '이너 베이스', 'alu', 0, R, [stroke([[-37.7, 32], [-37.7, .6], [37.7, .6], [37.7, 32]], 1.3), stroke([[-14, 1], [-14, 12], [14, 12], [14, 1]], 1.2)], { e: [0, -170, 0], lv: 1 });
    X3('outer', '아우터 베이스', 'alu', 0, R, [stroke([[-39, 5], [-39, 49.4], [-15, 49.4], [-15, 30], [15, 30], [15, 49.4], [39, 49.4], [39, 5]], 1.3)], { e: [0, -80, 0] });
    X3('gch', '하부 글라스 채널', 'alu', 0, R, [stroke([[-38.2, 52], [-38.2, 78], [38.2, 78], [38.2, 52]], 1.3)], { e: [0, 0, 0] });
    k.X('tch', '상부 천장 채널', 'alu', 0, R, [stroke([[-35.8, H - 28], [-35.8, H - .7], [35.8, H - .7], [35.8, H - 28]], 1.3)], { e: [0, 190, 0] });
    k.X('tgc', '상부 글라스 채널', 'alu', 0, R, [stroke([[-33.2, H - 15], [-33.2, H - 39.5], [33.2, H - 39.5], [33.2, H - 15]], 1.2), stroke([[-38.2, H - 40.2], [-38.2, H - 49.6], [38.2, H - 49.6], [38.2, H - 40.2]], 1.2)], { e: [0, 100, 0] });
    for (let i = 0; i < n; i++) if (i !== di) for (const f of [.12, .88]) leveler(k, (i + f) * W, 2, 48, { lv: 1 });
    beads.forEach((b, j) => { const s = dbl ? 0 : j ? 1 : -1; X3('bead', '하부 사이드 비드', 'alu', 0, R, b, { e: [0, 40, s * 130] }); k.X('bead', '상부 사이드 비드', 'alu', 0, R, b.map(up2), { e: [0, -40, s * 130] }); });
    for (const z of zs) {
      for (const s of [-1, 1]) { X3('gsk', '글레이징 고무', 'rubber', 0, L, [rect(z + s * 5, z + s * 8, 96, 107)], { e: [0, 0, s * 60] }); k.X('gsk', '글레이징 고무', 'rubber', 0, L, [rect(z + s * 5, z + s * 8, H - 78, H - 67)], { e: [0, 0, s * 60] }); }
      for (let i = 0; i < n; i++) {
        k.Y('glass', '강화유리 10 mm', 'glass', i === di ? 2103 : 82, H - 53, [gpane(i ? i * W + 1 : 1.5 - gl(z), i === n - 1 ? L - 1.5 + gr(z) : (i + 1) * W - 1, z)], { p: i, e: [0, 0, z ? Math.sign(z) * 90 : 0] });
        if (i) k.Y('poly', '폴리카보네이트 조인트', 'poly', i === di || i === di + 1 ? 2103 : 107, H - 78, [gjoint(i * W, z)], { e: [0, 0, 0] });
      }
    }
    const d = c.u ? gdoor(k, { X0: gap[0], X1: gap[1], th: 10 }) : null;
    return withDoor({ parts: k.parts, L, H, T: 80, W, n, jv: [2700, 0, dbl ? 150 : 46], ceil: H, level: d ? 0 : 20, steps: [
      ['천장·바닥 채널', '상부 천장 채널은 300 mm 간격으로 고정하고, 이너 베이스를 바닥에 놓습니다.', ['tch', 'inner']],
      ['레벨러와 아우터 베이스', '레벨러로 수평을 잡고 아우터 베이스를 얹습니다. 조절 폭은 ±20 mm입니다.', ['lev', 'levn', 'outer']],
      ['글라스 채널', '상·하부 글라스 채널을 끼웁니다. 안쪽 빈 곳으로 전선을 지나가게 할 수 있습니다.', ['gch', 'tgc']],
      ['유리 세우기', dbl ? '10 mm 강화유리를 양쪽에 두 장 세웁니다.' : '10 mm 강화유리를 가운데에 세웁니다.', ['glass']],
      ['폴리카보네이트 조인트', '유리와 유리 사이를 투명 조인트로 메웁니다.', ['poly']],
      ['사이드 비드', '비드를 눌러 끼우고 고무로 유리를 잡습니다.', ['bead', 'gsk']]],
      spec: [['두께', '80 mm'], ['유리', dbl ? '강화 10 mm × 2장' : '강화 10 mm'], ['높이 조절', '±20 mm'], ['상부 고정', '300 mm 간격'], ['유리 이음', '폴리카보네이트, 유리 면과 평평, 겉폭 6 mm'], ['프레임', '알루미늄 압출']] }, d, '프레임 없는 여닫이 유리문, 바닥 힌지');
  };
  /* 유리벽 잇기: 유리 끝을 맞대고 투명 조인트로 메운다 */
  const glassJoin = (mk, T, zs, y0, y1) => (c, u) => {
    const h = T / 2, k = kit(), step = ['유리 모서리 잇기', c === 'L' ? '두 유리의 끝을 직각으로 맞대고 투명 코너 조인트로 메웁니다.' : '지나가는 유리에 갈라지는 유리의 끝을 맞대고 투명 조인트로 메웁니다.'], ex = z => h - z - 5;
    const M = mk({ n: c === 'L' ? 3 : 4, u, ...(c === 'L' ? { cr: T, gr: z => ex(z) + 1.5 } : {}) }), x = c === 'L' ? M.L + h : 2250, zm = Math.max(...zs);
    const B = mk({ n: 2, gl: c === 'L' ? z => ex(z) + 1.5 : () => h - zm - 8 + 1.5 });
    for (const z of zs) {
      if (c === 'L') { const a = x - z, b = z; k.Y('gpo', '투명 코너 조인트', 'poly', y0, y1, [[[a - 7, b - 5], [a + 3, b - 5], [a + 4.4, b - 4.4], [a + 5, b - 3], [a + 5, b + 7], [a + 5 - GD, b + 5], [a - 5 + GD, b + 5], [a - 5, b + 7], [a - 7, b + 5], [a - 5, b + 5 - GD], [a - 5, b - 5 + GD]]], { e: [0, 0, 0] }); }
      else k.Y('gpo', '투명 T자 조인트', 'poly', y0, y1, [[[x - z - 5, zm + 5], [x - z + 5, zm + 5], [x - z + 5, zm + 10], [x - z + 5 - GD, zm + 8], [x - z - 5 + GD, zm + 8], [x - z - 5, zm + 10]]], { e: [0, 0, 0] });
    }
    return { ...join(M, [[B, [x, h, -Q]]], k.parts, [x, 0], c, step), jv: zs.length > 1 ? [x, c === 'L' ? 0 : 20, 170] : c === 'L' ? [x, 0, 62] : [x, 6, 62] };
  };
  const a80 = (dbl, c, u) => { const mk = q => a80x(dbl, q); return c && c !== 'I' ? glassJoin(mk, 80, dbl ? [-29, 29] : [0], 107, H - 78)(c, u) : mk({ u }); };

  /* ---------- 알파 35 ---------- */
  const a35x = (c = {}) => {
    const k = kit(), n = c.n || 4, W = 900, L = n * W, T = 35, di = c.u ? 1 : -1, gap = c.u ? [di * W, (di + 1) * W] : null, R = L + (c.cr || 0), gl = c.gl ? c.gl(0) : 0, gr = c.gr ? c.gr(0) : 0, X3 = (...q) => { for (const [a, b] of segs(q[3], q[4], gap)) k.X(q[0], q[1], q[2], a, b, q[5], q[6]); };
    const ch = [stroke([[-16.7, 40], [-16.7, .8]], 1.6), stroke([[16.7, 40], [16.7, .8]], 1.6), stroke([[-16.7, 15.5], [-6.5, 18.5]], 1.4), stroke([[16.7, 15.5], [6.5, 18.5]], 1.4), stroke([[-16, 20], [-9.5, 21], [-9.5, 31], [-13, 34], [-12.5, 39.4], [-16, 39.4]], 1.2), stroke([[16, 20], [9.5, 21], [9.5, 31], [13, 34], [12.5, 39.4], [16, 39.4]], 1.2)];
    const cap = [stroke([[-15.5, 14], [-15.5, 1], [15.5, 1], [15.5, 14], [10, 14]], 1.4), stroke(circ(2.6, 14, -6.5, 7.5).concat([[-3.9, 7.4]]), 1.3), stroke(circ(2.6, 14, 6.5, 7.5).concat([[9.1, 7.4]]), 1.3)];
    const gum = [[-5.2, 29], [-9, 33], [-12, 35], [-17, 41], [-11, 43], [-5.2, 42.6]], T2 = p => up(p, H, -1).reverse();
    X3('cap', '마감 캡', 'alu', 0, R, cap, { e: [0, -120, 0] }); k.X('cap', '마감 캡', 'alu', 0, R, cap.map(T2), { e: [0, 170, 0] });
    X3('ch', '하부 글라스 채널', 'alu', 0, R, ch, { e: [0, -50, 0] }); k.X('ch', '상부 글라스 채널', 'alu', 0, R, ch.map(T2), { e: [0, 90, 0] });
    for (const s of [-1, 1]) { const g = s > 0 ? flip(gum) : gum; X3('gum', '하부 글레이징 고무', 'rubber', 0, L, [g], { e: [0, 60, s * 80] }); k.X('gum', '상부 글레이징 고무', 'rubber', 0, L, [T2(g)], { e: [0, -60, s * 80] }); }
    for (let i = 0; i < n; i++) {
      if (i !== di) for (const f of [.15, .85]) { k.B('pad', '유리 고임목', 'green', (i + f) * W - 40, (i + f) * W + 40, 19.6, 23.5, -5, 5, { e: [0, 20, 0], lv: 0 }); k.B('plate', '고임목 플레이트 2.0T', 'steel', (i + f) * W - 45, (i + f) * W + 45, 17.6, 19.6, -7, 7, { e: [0, -10, 0] }); }
      k.Y('glass', '강화유리 10 mm', 'glass', i === di ? 2103 : 23.5, H - 21, [gpane(i ? i * W + 1 : 1.5 - gl, i === n - 1 ? L - 1.5 + gr : (i + 1) * W - 1, 0)], { p: i });
      if (i) k.Y('poly', '폴리카보네이트 조인트', 'poly', i === di || i === di + 1 ? 2103 : 43, H - 43, [gjoint(i * W, 0)], {});
    }
    const d = c.u ? gdoor(k, { X0: gap[0], X1: gap[1], th: 10 }) : null;
    return withDoor({ parts: k.parts, L, H, T, W, n, jv: [2700, 0, 46], ceil: H, steps: [
      ['채널 고정', '상부 채널은 300 mm 간격으로 천장에, 하부 채널은 바닥에 고정합니다.', ['cap', 'ch']],
      ['고임목 놓기', '2.0T 플레이트와 고임목으로 유리 높이를 맞춥니다.', ['plate', 'pad']],
      ['유리 세우기', '10 mm 강화유리를 위 채널에 먼저 넣고 아래로 내려 앉힙니다.', ['glass']],
      ['폴리카보네이트 조인트', '유리 사이를 투명 조인트로 메웁니다.', ['poly']],
      ['글레이징 고무', '양쪽에서 고무를 눌러 끼워 유리를 고정합니다.', ['gum']]],
      spec: [['채널', '35 × 40 mm'], ['유리', '강화 10 mm'], ['높이 조절', '유리 고임목'], ['상부 고정', '300 mm 간격'], ['유리 이음', '폴리카보네이트, 유리 면과 평평, 겉폭 6 mm']] }, d, '프레임 없는 여닫이 유리문, 바닥 힌지');
  };
  const a35 = (c, u) => { const mk = q => a35x(q); return c && c !== 'I' ? glassJoin(mk, 35, [0], 43, H - 43)(c, u) : mk({ u }); };

  /* ---------- 레일과 트롤리 ---------- */
  const RAIL = {
    'AL-5000': { h: 80, w: 80, s: .8, tr: ['T201', 23.5, 18, 47] }, 'AL-6000': { h: 90, w: 100, s: 1, tr: ['T202', 28.5, 20, 57] }, 'AL-4000': { h: 140, w: 90, s: 0, tr: ['T401', 0, 0, 60] },
  };
  const railProf = (r, y) => {
    if (r.s) { const a = v => v * r.w / 100, b = v => y + v * r.h / 90, m = q => q.map(([i, j]) => [a(i), b(j)]); return [stroke(m([[-41, 88], [-48, 88], [-48, 66], [-19, 66], [-19, 86], [19, 86], [19, 66], [48, 66], [48, 88], [41, 88]]), 3.6), stroke(m([[-33, 66], [-33, 5]]), 4), stroke(m([[33, 66], [33, 5]]), 4), stroke(m([[-48, 18], [-48, 2], [-13, 2]]), 3.6), stroke(m([[48, 18], [48, 2], [13, 2]]), 3.6)]; }
    const m = q => q.map(([i, j]) => [i, y + j]); return [stroke(m([[-34, 138], [-43, 138], [-43, 120], [-25, 120], [-25, 134], [25, 134], [25, 120], [43, 120], [43, 138], [34, 138]]), 3.6), stroke(m([[-41, 120], [-41, 20], [-22, 14], [-22, 2], [-30, 2]]), 4), stroke(m([[41, 120], [41, 20], [22, 14], [22, 2], [30, 2]]), 4)];
  };
  const trolley = (k, r, x, y, yb, g) => { // y = 레일 밑면
    if (r.s) { const [nm, R, t] = r.tr; k.Y('tro', `트롤리 BNC-${nm} (베어링 6204Z)`, 'nylon', y + 8, y + 8 + t, [circ(R, 32, x, 0)], g); k.Y('tro', `트롤리 BNC-${nm} (베어링 6204Z)`, 'nylon', y + 14 + t, y + 14 + 2 * t, [circ(R, 32, x, 0)], g); k.Y('tro', '트롤리 축', 'bolt', yb, y + 20 + 2 * t, [circ(9, 24, x, 0)], g); }
    else { k.B('tro', '트롤리 BNC-T401', 'steel', x - 40, x + 40, y + 36, y + 78, -14, 14, g); for (const s of [-1, 1]) for (const d of [-24, 24]) k.Z('tro', '트롤리 바퀴', 'nylon', ...(s > 0 ? [16, 34] : [-34, -16]), [circ(20, 28, x + d, y + 48)], g); k.Y('tro', '트롤리 축', 'bolt', yb, y + 40, [circ(10, 24, x, 0)], g); }
    k.Y('tnut', '조절 너트', 'bolt', yb + 6, yb + 22, [circ(16, 6, x, 0)], g);
  };

  /* 격납 세 방식(자료실 '무빙월 격납' 도면). 패널마다 트롤리가 둘이고 간격 d는 변하지 않는다.
     R 직각: 앞 트롤리가 분기 레일로 내려가며 90° 돌고, 두 평행 레일을 따라 옆으로 쌓인다
     G 유도: 기둥이 튀어나온 곳. 90° 돈 다음 기둥 깊이 D만큼 더 내려가서 옆으로 쌓인다
     P 평행: 분기 레일 둘을 나란히 내려가며 돌지 않고 앞으로 쌓인다 */
  const storage = ({ n, W, d, mode = 'R', D = 0, pitch }) => t => {
    const res = [];
    for (let i = 0; i < n; i++) {
      const home = (i + .5) * W, u0 = i / n * .72, q = Math.max(0, Math.min(1, (t - u0) / .28)), e = q * q * (3 - 2 * q);
      if (mode === 'P') { const s1 = home - d / 2, s2 = 200 + (n - 1 - i) * pitch, s = e * (s1 + s2); res.push(s <= s1 ? [home - s, 0, 0] : [d / 2, s - s1, 0]); continue; }
      const stack = -220 - (n - 1 - i) * pitch, s1 = home - d / 2, s2 = d * Q, s3 = -stack, s = e * (s1 + s2 + D + s3);
      if (s <= s1) res.push([home - s, 0, 0]);
      else if (s <= s1 + s2) { const a = (s - s1) / d; res.push([d * Math.cos(a) / 2, d * Math.sin(a) / 2, a]); } // 앞 트롤리 (0, d·sin a), 뒤 트롤리 (d·cos a, 0)
      else if (s <= s1 + s2 + D) res.push([0, d / 2 + s - s1 - s2, Q]);
      else res.push([-(s - s1 - s2 - D), D + d / 2, Q]);
    }
    return res;
  };
  /* 레일 배치: 선분 [x0, z0, x1, z1]과 부품 */
  const rails = (k, r, rn, L, d, mode, D, n, pitch) => {
    const nm = s => `${s} BNC ${rn}`, o = { e: [0, 220, 0], fix: 1 }, w = r.w / 2, z1 = 200 + n * pitch, p = railProf(r, H), X = -900;
    const S = mode === 'P' ? [[0, 0, L, 0], [0, 0, 0, z1], [d, 0, d, z1]] : mode === 'G' ? [[0, 0, L, 0], [0, 0, 0, D + d], [X, D, 0, D], [X, D + d, 0, D + d]] : [[X, 0, L, 0], [0, 0, 0, d], [X, d, 0, d]];
    S.forEach(([a, b, a2, b2], i) => {
      if (b === b2) k.X('rail', nm(i ? '격납 레일' : '알루미늄 레일'), 'alu', mode === 'R' || i ? a : -w, i ? w : a2, p, b ? { at: [0, b], ...o } : o);
      else k.Z('rail', nm('분기 레일'), 'alu', w, mode === 'P' ? b2 : b2 - w, p, a ? { at: [a, 0], ...o } : o);
    });
    if (mode === 'G') k.B('col', '건물 기둥', 'conc', X, -240, 0, H, -40, D - 215, { fix: 1 });
    return S;
  };
  const STO = { R: '직각 격납', G: '유도 격납', P: '평행 격납' };

  /* ---------- 무빙월 ---------- */
  const mw = (T, load, ac, mode = 'R', art = 0) => {
    if (art) T = 75;
    const rn = { light: 'AL-5000', mid: 'AL-6000', heavy: 'AL-4000' }[load], r = RAIL[rn], k = kit(), n = 4, W = 1000, L = n * W, h = T / 2, core = h - 8, y0 = 25, y1 = H - 25, pw = T >= 100 ? [75, 45] : T === 60 ? [40, 20] : [50, 30], d = 620;
    const D = mode === 'G' ? 450 : 0, pitch = T + 25, S = rails(k, r, rn, L, d, mode, D, n, pitch);
    for (let x = 100; x < L; x += 1000) for (const s of [-1, 1]) k.B('ang', '스틸 앵글 30×30 @1000', 'steel', x - 15, x + 15, H + r.h, H + r.h + 170, s * (r.w / 2 - 6) - 2 + s * 14, s * (r.w / 2 - 6) + 2 + s * 14, { e: [0, 320, 0], fix: 1, tilt: s });
    const hs = 28 * (T / 75);
    for (let i = 0; i < n; i++) {
      const x0 = i * W, x1 = x0 + W, g = { p: i }, mid = (x0 + x1) / 2;
      for (const x of [mid - d / 2, mid + d / 2]) trolley(k, r, x, H, y1 - 62, { ...g, e: [0, 130, 0] });
      const hp = (yw, dir) => { const m = q => q.map(([a, b]) => [a * T / 75, yw + dir * b]); return [stroke(m([[-19, -30], [-19, 26], [-28, 26], [-28, 35]]), 1.8), stroke(m([[19, -30], [19, 26], [28, 26], [28, 35]]), 1.8), stroke(m([[-19, 0], [19, 0]]), 1.8)]; };
      k.X('mold', '상부 몰딩 BC-R401', 'alu', x0 + 12, x1 - 12, hp(y1 - 38, 1), { ...g, e: [0, 60, 0], seal: 1 }); k.X('mold', '하부 몰딩 BC-R401', 'alu', x0 + 12, x1 - 12, hp(y0 + 38, -1), { ...g, e: [0, -90, 0], seal: -1 });
      for (const s of [-1, 1]) { k.X('seal', '상부 씰', 'rubber', x0 + 12, x1 - 12, [rect(s * hs - 6, s * hs + 6, y1 - 6, y1 + 2)], { ...g, e: [0, 95, 0], seal: 1 }); k.X('seal', '하부 씰', 'rubber', x0 + 12, x1 - 12, [rect(s * hs - 6, s * hs + 6, y0 - 2, y0 + 6)], { ...g, e: [0, -125, 0], seal: -1 }); }
      for (const [a, b] of [[y0 + 70, y0 + 70 + pw[1]], [y1 - 130, y1 - 130 + pw[1]]]) k.X('pipe', `각관 ${pw[0]}×${pw[1]}×1.4T`, 'steel', x0 + 14, x1 - 14, [stroke([[-core + 1, a], [core - 1, a], [core - 1, b], [-core + 1, b], [-core + 1, a + 1.5]], 1.6)], g);
      k.B('core', ac ? '미네랄울 100K-25T·압축 허니컴' : '흡음·방음재', ac ? 'mineral' : 'wool', x0 + 50, x1 - 50, y0 + 74 + pw[1], y1 - 134, -core + 1, core - 1, g);
      k.Z('jack', '업·다운 장치', 'bolt', -12, 12, [circ(17, 8, mid + 330, 1100)], { ...g, e: [0, 0, 0] });
      for (const s of [-1, 1]) {
        k.B('stl', '강판 0.5T', 'steel', x0 + 6, x1 - 6, y0 + 10, y1 - 10, s * core, s * (core + .7), { ...g, e: [0, 0, s * 120] });
        for (const [a, b] of art ? [[y0 + 10, y1 - 112], [y1 - 88, y1 - 10]] : [[y0 + 10, y1 - 10]]) k.B('skin', 'MDF 7.5T + 마감재', 'skin', x0 + 6, x1 - 6, a, b, s * (core + .7), s * h, { ...g, e: [0, 0, s * 220] });
        if (art) k.X('pic', '걸이 레일(알루미늄 몰딩)', 'alu', x0 + 6, x1 - 6, [stroke([[s * (h - .4), y1 - 88.6], [s * (core - 6), y1 - 88.6], [s * (core - 6), y1 - 111.4], [s * (h - .4), y1 - 111.4], [s * (h - .4), y1 - 104]], 1.4)], { ...g, e: [0, 0, s * 220] });
      }
      /* 옆면 프레임: 한쪽은 볼록, 한쪽은 오목 */
      k.Y('side', '알루미늄 옆 프레임', 'alu', y0 + 8, y1 - 8, [stroke([[x0 + 40, -core + 1.2], [x0 + 4, -core + 1.2], [x0 + 4, -9], [x0 + 15, -6], [x0 + 15, 6], [x0 + 4, 9], [x0 + 4, core - 1.2], [x0 + 40, core - 1.2]], 1.8)], { ...g, e: [-60, 0, 0] });
      k.Y('side', '알루미늄 옆 프레임', 'alu', y0 + 8, y1 - 8, [stroke([[x1 - 40, -core + 1.2], [x1 - 4, -core + 1.2], [x1 - 4, -7], [x1 + 7, -4], [x1 + 7, 4], [x1 - 4, 7], [x1 - 4, core - 1.2], [x1 - 40, core - 1.2]], 1.8)], { ...g, e: [60, 0, 0] });
      k.Y('mag', '사이드 씰', 'rubber', y0 + 8, y1 - 8, [circ(3.4, 14, x0 + 11, 0)], { ...g, e: [-90, 0, 0] });
    }
    if (art) for (let i = 0; i < n; i++) { // 와이어와 그림(예시)
      const m = (i + .5) * W, g = { p: i, hung: 1, e: [0, 0, 420] }, w = i % 2 ? 620 : 520, hh = i % 2 ? 460 : 720, y = 1500, z = h + 2;
      for (const s of [-1, 1]) { k.Y('wire', '걸이 와이어', 'bolt', y + hh / 2 - 60, y1 - 100, [circ(1.4, 8, m + s * w * .36, z)], g); k.B('wire', '와이어 고리', 'bolt', m + s * w * .36 - 5, m + s * w * .36 + 5, y1 - 112, y1 - 92, h - 3, h + 5, g); k.B('wire', '높이 조절 고리', 'bolt', m + s * w * .36 - 7, m + s * w * .36 + 7, y + hh / 2 - 90, y + hh / 2 - 56, z - 2, z + 9, g); }
      k.Z('art', '그림(예시)', 'char', h + 8, h + 34, [rect(m - w / 2, m + w / 2, y - hh / 2, y - hh / 2 + 16), rect(m - w / 2, m + w / 2, y + hh / 2 - 16, y + hh / 2), rect(m - w / 2, m - w / 2 + 16, y - hh / 2 + 16, y + hh / 2 - 16), rect(m + w / 2 - 16, m + w / 2, y - hh / 2 + 16, y + hh / 2 - 16)], g);
      k.B('art', '그림(예시)', 'gyp', m - w / 2 + 16, m + w / 2 - 16, y - hh / 2 + 16, y + hh / 2 - 16, h + 10, h + 24, g);
      k.B('art', '그림(예시)', ['nylon', 'red', 'green', 'alu'][i], m - w * .28, m + w * .28, y - hh * .28, y + hh * .28, h + 24, h + 24.8, g);
    }
    return { parts: k.parts, L, H, T, ceil: H, n, W, d, rails: S, move: storage({ n, W, d, mode, D, pitch }), moveName: STO[mode], sealGap: 22, steps: [
      ['레일 달기', `구조체에 앵글로 ${rn} 레일을 매답니다. 앵글은 1000 mm 간격입니다.`, ['ang', 'rail', 'col']],
      ['패널 뼈대', '각관과 옆 프레임으로 뼈대를 짜고 속을 채웁니다.', ['pipe', 'side', 'mag', 'core', 'jack']],
      ['몰딩과 씰', '위아래 몰딩을 끼웁니다. 크랭크를 돌리면 25 mm 나와 천장과 바닥을 누릅니다.', ['mold', 'seal']],
      ['표면 붙이기', art ? '강판 0.5T와 MDF 7.5T를 붙이고 위에서 100 mm 아래에 걸이 레일을 넣습니다.' : '강판 0.5T와 MDF 7.5T를 양쪽에 붙입니다.', ['stl', 'skin', 'pic']],
      ['트롤리로 걸기', `패널마다 트롤리 ${r.tr[0]} 두 개를 레일에 겁니다.`, ['tro', 'tnut']], ...(art ? [['그림 걸기', '레일에 와이어를 걸고 고리로 높이를 맞춥니다. 격납할 때는 그림을 뗍니다. 그림은 예시입니다.', ['wire', 'art']]] : [])],
      spec: [['격납', { R: '직각: 90° 돌려 옆으로', G: '유도: 기둥을 비켜 옆으로', P: '평행: 돌리지 않고 앞으로' }[mode]], ['두께', `${T} mm${art ? ' 전시용' : ''}`], ['레일', `BNC ${rn} (${r.w}×${r.h})`], ['트롤리', `BNC-${r.tr[0]}`], ['표면', '강판 0.5T + MDF 7.5T'], ['위아래 틈', '각 25 mm, 씰로 막음'], ['하중 등급', { light: '저하중용', mid: '중하중용', heavy: '고하중용' }[load]]] };
  };

  /* ---------- 글라스월 511 ---------- */
  const gw = () => {
    const r = RAIL['AL-5000'], k = kit(), n = 4, W = 1000, L = n * W, d = 620;
    const S = rails(k, r, 'AL-5000', L, d, 'R', 0, n, 62);
    for (let x = 100; x < L; x += 1000) for (const s of [-1, 1]) k.B('ang', '스틸 앵글 30×30 @1000', 'steel', x - 15, x + 15, H + 80, H + 250, s * 46 - 2, s * 46 + 2, { e: [0, 320, 0], fix: 1, tilt: s });
    const cov = s => [[s * 8.6, 0], [s * 17, 3], [s * 17, 72], [s * 14.5, 88], [s * 10, 99], [s * 6.6, 100], [s * 6.6, 97], [s * 9, 94], [s * 12.6, 86], [s * 14.8, 71], [s * 14.8, 5], [s * 8.6, 3]];
    for (let i = 0; i < n; i++) {
      const x0 = i * W + 2, x1 = (i + 1) * W - 2, g = { p: i }, mid = (x0 + x1) / 2, yt = H - 38, yb = 14;
      for (const x of [mid - d / 2, mid + d / 2]) trolley(k, r, x, H, yt - 6, { ...g, e: [0, 130, 0] });
      for (const s of [-1, 1]) k.B('brush', '브러시', 'rubber', x0, x1, yt, H - 1, s * 16 - 1, s * 16 + 1, { ...g, e: [0, 60, s * 60] });
      k.B('uf', 'AL 상부 프레임', 'alu', x0, x1, yt - 72, yt, -8, 8, { ...g, e: [0, 50, 0] }); k.B('uf', 'AL 하부 프레임', 'alu', x0, x1, yb, yb + 72, -8, 8, { ...g, e: [0, -50, 0] });
      for (const s of [-1, 1]) { k.X('cov', 'AL 프레임 커버', 'alu', x0, x1, [cov(s).map(([a, b]) => [a, yt - b])], { ...g, e: [0, 20, s * 120] }); k.X('cov', 'AL 프레임 커버', 'alu', x0, x1, [cov(s).map(([a, b]) => [a, yb + b])], { ...g, e: [0, -20, s * 120] }); }
      k.B('glass', '강화유리 12 mm', 'glass', x0, x1, yb + 74, yt - 74, -6, 6, g);
      k.Y('bolt', '바닥 고정 볼트', 'bolt', -22, yb + 6, [circ(8, 20, x0 + 90, 0)], { ...g, seal: -1, e: [0, -120, 0] });
      for (const s of [-1, 1]) k.Z('hand', '손잡이', 'alu', ...(s > 0 ? [6, 30] : [-30, -6]), [circ(24, 32, x1 - 90, 1000)], { ...g, e: [0, 0, s * 160] });
    }
    return { parts: k.parts, L, H, T: 34, ceil: H, n, W, d, rails: S, move: storage({ n, W, d, pitch: 62 }), moveName: '격납', sealGap: 20, steps: [
      ['레일 달기', '구조체에 앵글로 AL-5000 레일을 매답니다.', ['ang', 'rail']],
      ['유리 물리기', '12 mm 강화유리 위아래를 AL 프레임으로 물립니다.', ['glass', 'uf']],
      ['커버와 손잡이', '프레임 커버를 끼우고 손잡이를 답니다.', ['cov', 'hand', 'brush']],
      ['러너로 걸기', '패널마다 러너 T201 두 개를 레일에 겁니다.', ['tro', 'tnut']],
      ['바닥 고정', '위치를 잡은 뒤 바닥 고정 볼트를 내립니다.', ['bolt']]],
      spec: [['유리', '강화 12 mm'], ['프레임', '위아래 100 mm, 옆 프레임 없음'], ['레일', 'BNC AL-5000 (80×80)'], ['러너', 'BNC-T201'], ['고정', '업다운 핀']] };
  };

  /* ---------- 폴딩도어 BNC-50 ---------- */
  const fd = one => {
    const k = kit(), n = 6, W = 640, side = 38.5, L = n * W + side * 2, y0 = 0, D = 50;
    const fr = [stroke([[-25, 0], [-25, 40], [25, 40], [25, 0], [-23, 0]], 1.8), stroke([[-13, 1], [-13, 39]], 1.6), stroke([[13, 1], [13, 39]], 1.6)], cov = [stroke([[-24, 40], [-24, 60], [-17, 60], [-17, 41]], 1.6), stroke([[24, 40], [24, 60], [18, 60]], 1.6)];
    const rl = [stroke([[-31, 1], [-31, 47.5], [-24, 47.5], [-24, 36], [-27, 30], [-27, 12], [-22, 6], [22, 6], [27, 12], [27, 30], [24, 36], [24, 47.5], [31, 47.5], [31, 1], [-29, 1]], 1.8)], T2 = p => up(p, H, -1).reverse();
    k.X('rail', '상부 레일 BCF-10', 'alu', 0, L, rl.map(T2), { e: [0, 170, 0], fix: 1 }); k.X('rail', '하부 레일', 'alu', 0, L, rl, { e: [0, -170, 0], fix: 1 });
    for (const x of [0, L - side]) k.Y('jamb', '벽 프레임', 'alu', 48, H - 48, [stroke([[x + 1, -25], [x + side - 1, -25], [x + side - 1, 25], [x + 1, 25], [x + 1, -23]], 1.8)], { e: [x ? 120 : -120, 0, 0], fix: 1 });
    for (let i = 0; i < n; i++) {
      const x0 = side + i * W + 9, x1 = side + (i + 1) * W - 9, g = { p: i }, a = 54, b = H - 54;
      k.X('lf', '문짝 프레임 BCF-01', 'alu', x0, x1, [...fr.map(p => up(p, a)), ...fr.map(p => up(p, b, -1).reverse())], { ...g, e: [0, 0, 0] });
      for (const [x, s] of [[x0, 1], [x1, -1]]) k.Y('lf', '문짝 프레임 BCF-01', 'alu', a + 40, b - 40, fr.map(p => p.map(([z, y]) => [x + s * y, z])).map(p => s < 0 ? p.slice().reverse() : p), g);
      k.X('gc', '유리 커버 BCF-02', 'alu', x0 + 40, x1 - 40, [...cov.map(p => up(p, a)), ...cov.map(p => up(p, b, -1).reverse())], { ...g, e: [0, 0, 110] });
      for (const [x, s] of [[x0, 1], [x1, -1]]) k.Y('gc', '유리 커버 BCF-02', 'alu', a + 60, b - 60, cov.map(p => p.map(([z, y]) => [x + s * y, z])).map(p => s < 0 ? p.slice().reverse() : p), { ...g, e: [0, 0, 110] });
      for (const s of [-1, 1]) k.B('glass', '16 mm 복층유리', 'glass', x0 + 46, x1 - 46, a + 46, b - 46, s > 0 ? 3 : -8, s > 0 ? 8 : -3, { ...g, e: [0, 0, 0] });
      k.Z('spc', '간봉', 'steel', -3, 3, [rect(x0 + 46, x1 - 46, a + 46, a + 56), rect(x0 + 46, x1 - 46, b - 56, b - 46), rect(x0 + 46, x0 + 56, a + 56, b - 56), rect(x1 - 56, x1 - 46, a + 56, b - 56)], g);
      const hz = i % 2 ? -34 : 34; // 경첩은 번갈아 앞뒤
      for (const y of [260, H / 2, H - 260]) k.Y('hin', '경첩', 'bolt', y - 45, y + 45, [circ(9, 24, side + i * W, i % 2 ? -32 : 32)], { ...g, e: [0, 0, hz * 3] });
      if (i % 2) { k.Y('run', '상부 러너 BCF-11', 'nylon', H - 46, H - 10, [circ(19, 28, side + (i + 1) * W, 0)], { ...g, run: 1, e: [0, 110, 0] }); k.Y('run', '하부 러너', 'nylon', 10, 44, [circ(17, 28, side + (i + 1) * W, 0)], { ...g, run: 1, e: [0, -110, 0] }); }
    }
    /* 접힘: 짝수 번째 경첩은 레일 위(z=0), 홀수 번째는 밖으로 나온다 */
    const move = t => { const out = [], th = t * 84 * Math.PI / 180, c = Math.cos(th), s = Math.sin(th), m = one ? n : n / 2; for (let i = 0; i < n; i++) { const left = i < m, j = left ? i : n - 1 - i, x = (j + .5) * W * c, z = W * s / 2, a = j % 2 ? th : -th; out.push(left ? [side + x, z, a] : [L - side - x, z, -a]); } return out; };
    return { parts: k.parts, L, H, T: D, ceil: H, n, W, off: side, move, moveName: '접기', steps: [
      ['레일과 벽 프레임', '상·하부 레일과 양쪽 벽 프레임을 고정합니다.', ['rail', 'jamb']],
      ['문짝 짜기', '50 mm 단열 프레임을 짜고 복층유리를 넣습니다.', ['lf', 'spc', 'glass', 'gc']],
      ['러너 달기', '두 장마다 한 곳에 상·하부 러너를 답니다.', ['run']],
      ['경첩으로 잇기', '경첩을 앞뒤로 번갈아 달아 문짝을 잇습니다.', ['hin']]],
      spec: [['프레임 두께', '50 mm 단열'], ['유리', '16 mm 복층'], ['문짝 프레임', '40 + 커버 20 mm'], ['상부 레일 높이', '48.5 mm'], ['열림', one ? '한쪽으로' : '양쪽으로']] };
  };

  /* ---------- 미세먼지 정화 패널 ---------- */
  const air = () => {
    const k = kit(), h = 40, x0 = 250, x1 = 850;
    k.B('fr', '뒤 프레임', 'steel', 0, 1100, 60, H - 30, -h, -h + 3, { e: [0, 0, -180] });
    for (const x of [0, x0 - 20, x1, 1080]) k.B('fr', '세로 프레임', 'steel', x, x + 20, 60, H - 30, -h + 3, h - 14, { e: [0, 0, -120] });
    k.X('base', '걸레받이', 'char', 0, 1100, [stroke([[-h + 1, 0], [-h + 1, 59], [h - 1, 59], [h - 1, 0]], 1.6)], { e: [0, -150, 0] });
    k.X('cc', '천장 채널', 'alu', 0, 1100, [stroke([[-h + 6, H - 60], [-h + 6, H - 1], [h - 6, H - 1], [h - 6, H - 60]], 1.6)], { e: [0, 120, 0] });
    k.Y('duct', '패널 내부 덕트', 'alu', 150, H - 4, [stroke([[390, -h + 6], [710, -h + 6], [710, h - 18], [390, h - 18], [390, -h + 8]], 1.6)], { e: [0, 0, 60] });
    for (const [a, b, nm] of [[62, 860, '하판'], [862, 1160, '중판'], [1162, H - 32, '상판']]) {
      k.Z('skin', `조립식 패널 ${nm}`, 'skin', h - 13, h, a < 100 ? [rect(x0 + 2, x1 - 2, a, 170), rect(x0 + 2, 400, 170, 330), rect(700, x1 - 2, 170, 330), rect(x0 + 2, x1 - 2, 330, b)] : [rect(x0 + 2, x1 - 2, a, b)], { e: [0, 0, 260] });
      k.Z('skin', '옆 패널', 'skin', h - 13, h, [rect(2, x0 - 2, a, b), rect(x1 + 2, 1098, a, b)], { e: [0, 0, 200] });
    }
    for (let i = 0; i < 9; i++) k.X('gril', '그릴 박스', 'alu', 402, 698, [[[h - 8, 176 + i * 17], [h + 3, 182 + i * 17], [h + 3, 184.5 + i * 17], [h - 8, 178.5 + i * 17]]], { e: [0, 0, 330] });
    k.B('ctl', '미세먼지 측정 컨트롤 박스', 'abs', 80, 175, 1240, 1340, h, h + 14, { e: [0, 0, 320] }); k.B('ctl', '화면', 'lcd', 88, 167, 1252, 1328, h + 14, h + 15, { e: [0, 0, 340] });
    /* 천장 속 유닛 */
    const U = H + 90, u0 = -480; k.Z('case', '케이싱 ABS', 'abs', -150, -140, [rect(u0, u0 + 420, U, U + 380)], { e: [0, 160, -140] });
    for (const [a, b, c, d] of [[u0, u0 + 420, U, U + 8], [u0, u0 + 420, U + 372, U + 380], [u0, u0 + 8, U + 8, U + 110], [u0, u0 + 8, U + 250, U + 372], [u0 + 412, u0 + 420, U + 8, U + 130], [u0 + 412, u0 + 420, U + 270, U + 372]]) k.Z('case', '케이싱 ABS', 'abs', -140, 150, [rect(a, b, c, d)], { e: [0, 160, 0] });
    k.B('pre', '프리 필터 10T', 'green', u0 + 60, u0 + 70, U + 12, U + 368, -136, 146, { e: [0, 300, 0] }); k.B('med', '미디엄 필터 15T', 'red', u0 + 82, u0 + 97, U + 12, U + 368, -136, 146, { e: [0, 420, 0] });
    k.Z('fan', '팬·모터', 'nylon', -110, 120, [circ(48, 32, u0 + 265, U + 190)], { e: [0, 160, 220], spin: [u0 + 265, U + 190] });
    for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), px = u0 + 265, py = U + 190; k.Z('fan', '팬 날개', 'bolt', -110, 120, [[[px + 92 * c, py + 92 * s], [px + 126 * Math.cos(t + .22), py + 126 * Math.sin(t + .22)], [px + 126 * Math.cos(t + .245), py + 126 * Math.sin(t + .245)], [px + 92 * Math.cos(t + .03), py + 92 * Math.sin(t + .03)]]], { e: [0, 160, 220], spin: [px, py] }); }
    /* 자바라 덕트 */
    const flex = (pts, id, nm) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.parts.push({ id, name: nm, mat: 'duct', kind: 'c', r: 62 + (i % 2 ? 0 : 5), l: l + 2, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], ang, e: [0, 200, 0] }); } };
    const arc = (cx, cy, r, a0, a1, m) => Array.from({ length: m + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / m; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    flex([...Array.from({ length: 24 }, (_, i) => [u0 + 420 + i * 16, U + 200]), ...arc(550 - 230 + 0, U + 200 - 230, 230, Math.PI / 2, 0, 22).map(p => p), ...[[550, H + 40], [550, H + 20], [550, H]]].filter((p, i, a) => !i || p[0] >= a[i - 1][0] - 1), 'flex', '타포린 후렉시블');
    flex([...arc(u0 - 0, U + 180 - 200, 200, Math.PI / 2, Math.PI, 22).map(p => p), [u0 - 200, H + 40], [u0 - 200, H + 20], [u0 - 200, H]], 'flex', '타포린 후렉시블');
    k.Y('dif', '디퓨저', 'abs', H - 14, H, [circ(95, 40, u0 - 200, 0)], { e: [0, -60, 0] });
    const flow = [[u0 - 200, H - 420], [u0 - 200, H - 30], [u0 - 200, H + 60], [u0 - 130, U + 130], [u0, U + 180], [u0 + 120, U + 185], [u0 + 265, U + 190], [u0 + 420, U + 200], [330, U + 200], [480, U + 130], [550, H + 60], [550, H - 200], [550, 1200], [550, 420], [550, 260, 60], [550, 220, 420], [550, 260, 900]];
    return { parts: k.parts, L: 1100, H, T: 80, ceil: H, flow, moveName: '공기 흐름', minX: -780, steps: [
      ['천장 속 유닛', '필터와 팬이 든 유닛을 천장 속에 답니다.', ['case', 'pre', 'med', 'fan']],
      ['덕트 잇기', '디퓨저에서 유닛으로, 유닛에서 벽 패널로 후렉시블을 잇습니다.', ['dif', 'flex']],
      ['패널 뼈대와 내부 덕트', '프레임을 세우고 가운데 600 mm 칸에 덕트를 넣습니다.', ['base', 'cc', 'fr', 'duct']],
      ['패널과 그릴', '상·중·하판을 끼우고 하판에 그릴을 답니다.', ['skin', 'gril']],
      ['컨트롤 박스', '측정값에 따라 운전하는 컨트롤 박스를 답니다.', ['ctl']]],
      spec: [['패널 폭', '1100 mm (덕트 칸 600)'], ['프리 필터', '10T 310×180'], ['미디엄 필터', '15T 308×178'], ['댐퍼', '지름 125'], ['제어', '미세먼지 측정 IAM 25']] };
  };

  /* 제품 목록: [키, 이름, 설명, 도면 수, 선택지, 만들기] */
  const LIST = [
    { id: 'sgp', name: 'SGP', ko: '석고 강판 칸막이', dw: '도면 5장', opt: [['T', '두께', [[65, '65T'], [75, '75T'], [100, '100T']], 100], ['y', '창', [['A', '없음'], ['B', '위쪽'], ['C', '가운데'], ['D', '전면']], 'B'], ['a', '속재', [[0, '일반형'], [1, '차음형']], 0], ['u', '문', [[0, '없음'], [1, '여닫이']], 0], ['c', '연결', [['I', '일자'], ['L', '코너'], ['T', 'T자']], 'I']], make: o => sgp(o.T, o.y, o.a, o.c, o.u) },
    { id: 'lsp', name: 'LSP', ko: '숨은 피스 강판 칸막이', dw: '도면 17장', opt: [['T', '두께', [[75, '75T'], [100, '100T'], [125, '125T'], [55, '벽체 55T']], 75], ['y', '창', [['A', '없음'], ['B', '위쪽'], ['C', '가운데']], 'A'], ['u', '문', [[0, '없음'], [1, '여닫이']], 0], ['c', '연결', [['I', '일자'], ['L', '코너'], ['T', 'T자']], 'I']], fix: o => { if (o.T === 55) { o.y = 'A'; o.u = 0; o.c = 'I'; } }, make: o => lsp(o.T, o.T === 55 ? 'A' : o.y, o.c, o.u) },
    { id: 'prem', name: '프리미엄', ko: '모노블록 칸막이', dw: '도면 2장', opt: [['y', '패널', [['AS', 'AS'], ['GT', 'GT'], ['HG', 'HG'], ['HGST', 'HGST'], ['MG', 'MG'], ['AG', 'AG']], 'HGST'], ['u', '문', [[0, '없음'], [1, '여닫이'], [2, '자동 슬라이딩']], 0], ['c', '연결', [['I', '일자'], ['L', '코너'], ['T', 'T자'], ['X', '십자'], ['A', '135°']], 'I']], make: o => prem('prem', 60, o.y, o.c, o.u) },
    { id: 'clip', name: '플러스 클립', ko: '클립 결합 칸막이', dw: '도면 12장', opt: [['T', '두께', [[60, '60T'], [80, '80T']], 80], ['y', '패널', [['AS', 'AS'], ['GT', 'GT'], ['HG', 'HG'], ['HGST', 'HGST'], ['MG', 'MG'], ['AG', 'AG']], 'HG'], ['u', '문', [[0, '없음'], [1, '여닫이'], [2, '자동 슬라이딩']], 0], ['c', '연결', [['I', '일자'], ['L', '코너'], ['T', 'T자'], ['X', '십자'], ['A', '135°']], 'I']], make: o => prem('clip', o.T, o.y, o.c, o.u) },
    { id: 'plus', name: '플러스', ko: '정션 키 칸막이', dw: '도면 1장', opt: [['y', '패널', [['AS', 'AS'], ['GT', 'GT'], ['HG', 'HG'], ['HGST', 'HGST'], ['MG', 'MG'], ['AG', 'AG']], 'AG'], ['u', '문', [[0, '없음'], [1, '여닫이'], [2, '자동 슬라이딩']], 0], ['c', '연결', [['I', '일자'], ['L', '코너'], ['T', 'T자'], ['X', '십자'], ['A', '135°']], 'I']], make: o => prem('plus', 60, o.y, o.c, o.u) },
    { id: 'a80', name: '알파 80', ko: '유리 칸막이', dw: '도면 2장', opt: [['d', '유리', [[0, '한 장'], [1, '두 장']], 0], ['u', '문', [[0, '없음'], [1, '여닫이']], 0], ['c', '연결', [['I', '일자'], ['L', '코너'], ['T', 'T자']], 'I']], make: o => a80(o.d, o.c, o.u) },
    { id: 'a35', name: '알파 35', ko: '얇은 유리 칸막이', dw: '도면 1장', opt: [['u', '문', [[0, '없음'], [1, '여닫이']], 0], ['c', '연결', [['I', '일자'], ['L', '코너'], ['T', 'T자']], 'I']], make: o => a35(o.c, o.u) },
    { id: 'mw', name: '무빙월', ko: '이동식 칸막이', dw: '도면 13장', opt: [['T', '두께', [[60, '60T'], [75, '75T'], [100, '100T']], 75], ['l', '하중', [['light', '저하중'], ['mid', '중하중'], ['heavy', '고하중']], 'mid'], ['a', '속재', [[0, '일반형'], [1, '차음형']], 0], ['s', '격납', [['R', '직각'], ['G', '유도'], ['P', '평행']], 'R'], ['f', '패널', [[0, '일반'], [1, '전시용 75T']], 0]], fix: (o, k) => { if (k === 'f' && o.f) o.T = 75; if (k === 'T' && o.T !== 75) o.f = 0; }, make: o => mw(o.T, o.l, o.a, o.s, o.f) },
    { id: 'gw', name: '글라스월', ko: '이동식 유리벽 511', dw: '도면 5장', opt: [], make: () => gw() },
    { id: 'fd', name: '폴딩도어', ko: 'BNC-50 단열 접이문', dw: '도면 15장', opt: [['o', '열림', [[0, '양쪽'], [1, '한쪽']], 0]], make: o => fd(o.o) },
    { id: 'air', name: '정화 패널', ko: '미세먼지 정화 조립식 패널', dw: '도면 1장', opt: [], make: () => air() },
  ];
  return { LIST, H, kit, stroke, bounds };
})();
if (typeof module !== 'undefined') module.exports = LU;
