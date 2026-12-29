/* ---- 지진 비교: 같은 크기의 벽과 같은 지진파에서 일반 제품과 SAPER WALL을 나란히 계산한다.
   도면에 있는 틈과 물림 깊이는 그대로 쓰고, 고정부 내력·강성·중량처럼 도면에 없는 값은 가정이다(note에 '가정'으로 표시) ---- */
const QK = (() => {
  const k = .001, FREE = { ks: 0, F0: 0, gd: 0, kpin: 0, slot: .5 };
  const SP = {
    SAGP: { ko: '석고보드', m: 28.6, gd: 6.4, gb: .7, gt: .4, gv: 9.7, eg: 56.5, gj: 10, ge: 10 },
    SASP: { ko: '스틸', m: 18.1, gd: 5, gb: .5, gt: .6, gv: 30.6, eg: 31, gj: 2, ge: 10 },
    SAAP: { ko: '유리', m: 27.4, gd: 4.9, gb: .5, gt: 1.3, gv: 10.7, eg: 12.8, gj: 2, ge: 10.6 },
    SAWC: { ko: '벽체 마감', m: 16.1, gd: 6.4, gb: .5, gt: .3, gv: 14.9, eg: 51.6, gj: 10, ge: 10 },
  };
  /* 제품별: 짝, 면적당 무게(kg/m²), 계산값(m, N), 고정 방식 설명 */
  const pin = { ks: 0, F0: 0, gd: 0, kpin: 2e6, cb: 750, ct: 375 }, clip = { ...FREE, kt: 1e6, tc: 1000, gb: .5, gt: .6, gv: 32, gj: .5, ge: 10 };
  const hang = { ...FREE, kh: 1.5e6, free: 1, gb: 60, gt: 2 };
  const G = {
    sgp: o => ({ pair: 'SAGP', m: { 65: 25.6, 75: 26.4, 100: 28.6 }[o.T] + (o.a ? 4 : 0), v: { ...pin, gb: .3, gt: .3, gv: 10, gj: 10, ge: 10 }, eg: 38, how: ['바닥: 힐티 핀 600 간격으로 고정', '천장: 상부 채널에 피스로 고정'], as: ['핀 한 개의 전단 내력 약 1.0 kN', '상부 피스 한 개의 전단 내력 약 0.5 kN'] }),
    lsp: o => ({ pair: o.T === 55 ? 'SAWC' : 'SAGP', m: { 55: 16, 75: 27, 100: 45, 125: 45.5 }[o.T], v: { ...pin, gb: .3, gt: .3, gv: 4, gj: 1, ge: 5 }, eg: 41, how: ['바닥: 콘크리트 못 600 간격으로 고정', '천장: 상부 찬넬에 피스로 고정', '패널끼리 겹쳐 피스로 이음'], as: ['못 한 개의 전단 내력 약 1.0 kN', '상부 피스 한 개의 전단 내력 약 0.5 kN', '겹침 이음의 틈 1 mm'] }),
    prem: () => ({ pair: 'SASP', m: 14, v: clip, eg: 34, how: ['바닥: 고정 없이 얹힘', '천장: 채널에 끼워짐', '패널끼리 각관과 클립으로 이음'], as: ['이음 한 곳의 내력 약 1 kN'] }),
    clip: o => ({ pair: 'SASP', m: o.T === 80 ? 17.6 : 15, v: clip, eg: 34, how: ['바닥: 고정 없이 얹힘', '천장: 채널에 끼워짐', '패널끼리 포인트 클립으로 이음'], as: ['이음 한 곳의 내력 약 1 kN'] }),
    plus: () => ({ pair: 'SASP', m: 15, v: { ...clip, kt: 4e5, tc: 600 }, eg: 34, how: ['바닥: 고정 없이 얹힘', '천장: 채널에 끼워짐', '패널끼리 정션 키로 이음'], as: ['이음 한 곳의 내력 약 0.6 kN'] }),
    a80: o => ({ pair: 'SAAP', m: o.d ? 52 : 27.4, v: { ...FREE, gb: .5, gt: 1.3, gv: 10.7, gj: 3, ge: 10.6 }, eg: 12.8, how: ['바닥: 레벨러 위에 얹힘', '천장: 채널에 끼워짐', '유리 사이는 폴리카보네이트'], as: ['유리 사이 틈 3 mm'] }),
    a35: () => ({ pair: 'SAAP', m: 26, v: { ...FREE, gb: 1, gt: 1, gv: 6, gj: 3, ge: 6 }, eg: 19, how: ['바닥: 고임목 위에 얹힘', '천장: 채널에 끼워지고 고무로 잡음'], as: ['유리와 채널 안쪽 바닥 사이 6 mm', '고무의 버팀은 계산에 넣지 않음'] }),
    mw: o => ({ pair: 'SASP', m: { 60: 24, 75: 27, 100: 31 }[o.T] + (o.a ? 4 : 0), v: { ...hang, F0: 300, ks: 2e4, gd: 25, gv: 25, gj: 2, ge: 10 }, eg: 25, how: ['천장: 트롤리 두 개로 레일에 매달림', '바닥: 씰이 눌러서 버팀'], as: ['바닥 씰이 누르는 힘 한쪽에 약 300 N', '레일과 앵글의 강성 1500 N/mm'] }),
    gw: () => ({ pair: 'SAAP', m: 32, v: { ...hang, F0: 0, ks: 0, gd: 14, cb: 1000, gb: 1, gv: 20, gj: 4, ge: 6 }, eg: 20, how: ['천장: 러너 두 개로 레일에 매달림', '바닥: 고정 볼트를 내려 잡음'], as: ['바닥 고정 볼트의 내력 약 1 kN', '레일과 앵글의 강성 1500 N/mm'] }),
    fd: () => ({ pair: 'SAAP', m: 28, v: { ...hang, F0: 0, ks: 0, gd: 10, gb: 2, gv: 10, gj: 2, ge: 5, kt: 1e6, tc: 3000 }, eg: 20, how: ['천장: 러너로 상부 레일에 매달림', '바닥: 하부 레일이 앞뒤만 잡음', '문짝끼리 경첩으로 이음'], as: ['경첩 이음의 내력 약 3 kN', '러너마다 같은 무게를 받는다고 봄'] }),
    air: () => ({ pair: 'SASP', m: 18, v: clip, eg: 34, how: ['바닥: 고정 없이 얹힘', '천장: 채널에 끼워짐'], as: ['천장 속 유닛과 덕트의 무게는 넣지 않음'] }),
  };
  const LV = [['약', .1, .3], ['중', .2, .6], ['강', .3, 1], ['극한', .5, 2]];
  /* 비교 한 쌍의 입력: a = 일반 제품, b = SAPER WALL */
  const pairOf = (id, o, M, lv = 2, dir = 0) => {
    const g = G[id](o), s = SP[g.pair], n = M.n || (id === 'air' ? 1 : id === 'a80' || id === 'a35' ? 4 : 3), H = M.H * k, B = M.L / n * k, [, pga, dr] = LV[lv], d = [[1, .3], [.3, 1]][dir];
    const c = { wave: 'q', seed: 1, dur: 20, pga, rx: d[0], ry: d[1], rz: .65, fg: 2.5, fs: 2, Tb: .5, drift: dr / 100, dz: .003, H, B, n, inset: Math.min(.06, B * .1), Kc: 5e5, Kp: 3e6, zc: .2, zs: .05, mu: .3, slot: .015, ends: true, dt: 1e-4 };
    const mm = q => Object.fromEntries(Object.entries(q).map(([a, v]) => [a, 'gd gb gt gv gj ge slot'.includes(a) ? v * k : v]));
    const mA = g.m * B * H; const a = { ...c, m: mA, ...mm(g.v) };
    if (g.v.kh) { a.h0 = mA * 9.80665 / 2; a.slot = 1; }
    if (g.v.slot && !g.v.kh) a.slot = 1; // 붙잡는 핀이 없으므로 이동 제한이 없다
    const b = { ...c, m: s.m * B * H, ks: 8e4, F0: 450, ...mm({ gd: s.gd, gb: s.gb, gt: s.gt, gv: s.gv, gj: s.gj, ge: s.ge }) };
    return { a, b, g, s, n, B, H };
  };
  /* SAPER WALL을 같은 크기로 세운 부품(products.js의 도면값). ro = 어디에 붙어 움직이는가: f 바닥, c 천장, p 패널 */
  const saper = (P, prod, n, W, H, LU) => {
    const q = P[prod], L = n * W, k = LU.kit(), st = LU.stroke, up = (p, d) => p.map(([a, b]) => [a, b + d]), M = { base: 'char', slide: 'steel', rein: 'steel', chan: 'steel', alu: 'alu', wool: 'wool', board: 'gyp', skin: 'skin', glass: 'glass' }, box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
    for (const [m, t, p] of q.bf) k.X('f', '', M[m], 0, L, [st(p, t)], { ro: ['f'] });
    for (const [m, t, p] of q.tf) k.X('c', '', M[m], 0, L, [st(up(p, H), t)], { ro: ['c'] });
    if (q.wall) k.B('w', '', 'conc', 0, L, 0, H, -140, -40, { ro: ['f'] });
    for (let i = 0; i < n; i++) {
      const g = q.gj / 2, x0 = i * W + g, x1 = (i + 1) * W - g, r = { ro: ['p', i] };
      for (const [m, t, p] of q.bm) k.X('b', '', M[m], x0, x1, [st(p, t)], r);
      for (const [m, t, p] of q.tm) k.X('t', '', M[m], x0, x1, [st(up(p, H), t)], r);
      for (const [m, a, b, y0, y1] of q.bd) k.B('d', '', M[m], x0, x1, y0, H + y1, a, b, r);
      for (const x of [x0 + 60, x1 - 60]) { k.Y('s', '', 'red', 18, 47, [Array.from({ length: 20 }, (_, j) => [x + 13 * Math.cos(j * Math.PI / 10), 13 * Math.sin(j * Math.PI / 10)])], { ro: ['f'] }); k.Y('s', '', 'bolt', 0, 60, [Array.from({ length: 12 }, (_, j) => [x + 5 * Math.cos(j * Math.PI / 6), 5 * Math.sin(j * Math.PI / 6)])], { ro: ['f'] }); }
      if (i && q.pvc) for (const s of q.wall ? [1] : [-1, 1]) k.Y('v', '', 'pvc', 98, H - 21, [box(i * W - 4.5, i * W + 4.5, s > 0 ? 44 : -48, s > 0 ? 48 : -44)], { ro: ['j', i] });
    }
    return { parts: k.parts, L, H, n, W };
  };
  /* 일반 제품 부품이 어디에 붙어 있는지 */
  const role = (q, M, id) => {
    if (q.p != null) return ['p', q.p];
    const f = q.polys ? q.polys.flat() : [], y = q.kind === 'c' ? M.H : q.kind === 'y' ? (q.a + q.b) / 2 : f.reduce((s, p) => s + p[1], 0) / f.length;
    if (id === 'air') return q.id === 'base' ? ['f'] : /^(cc|flex|dif|case|pre|med|fan)$/.test(q.id) ? ['c'] : ['p', 0];
    if (/^(pin|lev|levn|pad|plate|conc|jamb|base|skirt)$/.test(q.id)) return ['f'];
    if (q.id === 'ang' || q.kind === 'x') return [y < M.H / 2 ? 'f' : 'c'];
    const x = q.kind === 'z' || q.kind === 'y' ? f.reduce((s, p) => s + p[0], 0) / f.length : 0;
    return ['j', Math.max(0, Math.min(M.n || 4, Math.round((x - (M.off || 0)) / (M.W || 900))))];
  };
  /* 시각마다 가장 많이 들린 모서리(mm) */
  const lift = (r, p) => { const o = new Float32Array(r.nr), s = p.B / 2 - p.inset; for (let f = 0; f < r.nr; f++) for (let i = 0; i < r.n; i++) { const j = f * r.n + i; o[f] = Math.max(o[f], (r.rec.z[j] + s * Math.abs(r.rec.th[j])) * 1e3); } return o; };
  return { G, SP, LV, pairOf, saper, role, lift };
})();
if (typeof module !== 'undefined') module.exports = QK;
