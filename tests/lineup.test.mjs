// 전 제품 부품 데이터와 움직임 검사
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { LIST } = createRequire(import.meta.url)('../src/lineup.js');

const combos = p => p.opt.reduce((a, q) => a.flatMap(o => q[2].map(v => ({ ...o, [q[0]]: v[0] }))), [{}]);
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `기대 ${b}, 결과 ${a}`);

test('모든 제품과 사양 조합이 올바른 형상을 만든다', () => {
  for (const p of LIST) for (const o of combos(p)) {
    const m = p.make(o), ids = new Set(m.steps.flatMap(s => s[2]));
    for (const q of m.parts) {
      assert.ok(ids.has(q.id), `${p.id} ${JSON.stringify(o)}: ${q.id}가 조립 순서에 없습니다`);
      if (q.kind !== 'c') { assert.ok(q.b > q.a, `${p.id} ${q.id} 길이`); for (const g of q.polys) { assert.ok(g.length > 2); assert.ok(g.flat().every(Number.isFinite)); } }
    }
  }
});

const base = p => Object.fromEntries(p.opt.map(q => [q[0], q[3]]));
const onSeg = ([x, z], [a, b, c, d]) => a === c ? Math.abs(x - a) < .01 && z >= b - .01 && z <= d + .01 : Math.abs(z - b) < .01 && x >= a - .01 && x <= c + .01;

test('무빙월과 글라스월: 두 트롤리는 늘 레일 위에 있고 간격이 변하지 않는다 (직각·유도·평행)', () => {
  for (const [id, s] of [['mw', 'R'], ['mw', 'G'], ['mw', 'P'], ['gw']]) {
    const p = LIST.find(q => q.id === id), m = p.make({ ...base(p), s }), d = m.d;
    for (let t = 0; t <= 1; t += .005) for (const [x, z, a] of m.move(t)) {
      const A = [x - d / 2 * Math.cos(a), z + d / 2 * Math.sin(a)], B = [x + d / 2 * Math.cos(a), z - d / 2 * Math.sin(a)];
      for (const q of [A, B]) assert.ok(m.rails.some(r => onSeg(q, r)), `${id} ${s} t=${t.toFixed(3)} 트롤리가 레일을 벗어남 ${q}`);
    }
  }
});

/* 두 직사각형(중심, 반길이, 회전)이 겹치는지: 분리축 검사 */
const hitBox = (a, b) => {
  const ax = [a, b].flatMap(q => [[Math.cos(q.r), -Math.sin(q.r)], [Math.sin(q.r), Math.cos(q.r)]]);
  return ax.every(u => { const ext = q => q.l * Math.abs(u[0] * Math.cos(q.r) - u[1] * Math.sin(q.r)) + q.w * Math.abs(u[0] * Math.sin(q.r) + u[1] * Math.cos(q.r)); return Math.abs((a.x - b.x) * u[0] + (a.z - b.z) * u[1]) < ext(a) + ext(b) - .5; });
};
test('격납하는 내내 패널끼리, 패널과 기둥이 겹치지 않는다', () => {
  for (const [id, s, T] of [['mw', 'R', 60], ['mw', 'R', 100], ['mw', 'G', 75], ['mw', 'G', 100], ['mw', 'P', 75], ['mw', 'P', 100], ['gw', 'R', 34]]) {
    const p = LIST.find(q => q.id === id), m = p.make({ ...base(p), s, ...(id === 'mw' ? { T } : {}) }), c = m.parts.find(q => q.id === 'col');
    for (let t = 0; t <= 1; t += .005) {
      const B = m.move(t).map(([x, z, r]) => ({ x, z, r, l: m.W / 2 - 6, w: T / 2 }));
      if (c) { const zs = c.polys[0].map(q => q[0]), z0 = Math.min(...zs), z1 = Math.max(...zs); B.push({ x: (c.a + c.b) / 2, z: (z0 + z1) / 2, r: 0, l: (c.b - c.a) / 2, w: (z1 - z0) / 2 }); }
      for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) assert.ok(!hitBox(B[i], B[j]), `${id} ${s} ${T}T t=${t.toFixed(3)}: ${j}번과 ${i}번이 겹칩니다`);
    }
  }
});

test('폴딩도어: 접혀도 이웃한 문짝의 경첩 위치가 맞는다', () => {
  const m = LIST.find(q => q.id === 'fd').make({ o: 1 }), W = m.W;
  for (const t of [0, .3, .7, 1]) {
    const L = m.move(t), end = (l, s) => [l[0] + s * W / 2 * Math.cos(l[2]), l[1] - s * W / 2 * Math.sin(l[2])];
    for (let i = 1; i < L.length; i++) { const a = end(L[i - 1], 1), b = end(L[i], -1); near(a[0], b[0], .01); near(a[1], b[1], .01); }
  }
});

/* 부품의 세계 좌표 상자 */
const boxOf = q => {
  const f = q.polys.flat(), x = q.kind === 'x' ? [q.a, q.b] : f.map(p => p[0]), y = q.kind === 'y' ? [q.a, q.b] : f.map(p => p[1]), z = q.kind === 'z' ? [q.a, q.b] : q.kind === 'x' ? f.map(p => p[0]) : f.map(p => p[1]);
  return [x, y, z].map(v => [Math.min(...v), Math.max(...v)]);
};
test('문: 문짝은 개구부 안에 있고, 문이 지나갈 바닥에 채널이 남지 않는다', () => {
  for (const p of LIST) { const u = p.opt.find(q => q[0] === 'u'); if (!u) continue;
    for (const [v] of u[2]) for (const [c] of p.opt.find(q => q[0] === 'c')[2]) { if (!v) continue;
      const m = p.make({ ...base(p), u: v, c }), D = m.parts.filter(q => q.dr && /leaf|dgl/.test(q.id)).map(boxOf), x = [Math.min(...D.map(b => b[0][0])), Math.max(...D.map(b => b[0][1]))], y = Math.min(...D.map(b => b[1][0]));
      assert.ok(m.door, `${p.id} 문`); assert.ok(y > 0 && y < 70); assert.ok(x[1] - x[0] > 780, `${p.id} 문 폭 ${x[1] - x[0]}`);
      const floor = m.parts.filter(q => !q.xf && !q.dr && q.polys && !/dfr|dgs|dhin|gid|conc/.test(q.id)).map(q => [q, boxOf(q)]).filter(([, b]) => b[1][0] < 60 && b[1][1] > 0);
      const mid = [x[0] + 60, x[1] - 60]; for (const [q, b] of floor) assert.ok(b[0][1] < mid[0] || b[0][0] > mid[1], `${p.id} ${c}: ${q.id}가 문 자리에 있습니다`);
      if (m.door.kind === 'slide') assert.ok(x[1] + m.door.dx <= m.L + 1, `${p.id} 문짝이 벽 밖으로 나갑니다`);
    } }
});
test('연결부: 갈라지는 벽의 유리와 강판이 지나가는 벽과 겹치지 않는다', () => {
  for (const p of LIST) { const c = p.opt.find(q => q[0] === 'c'); if (!c) continue;
    for (const [v] of c[2]) { if (v === 'I') continue; const m = p.make({ ...base(p), c: v }), R = q => { const b = boxOf(q), [ox, oz, r] = q.xf || [0, 0, 0], X = (b[0][0] + b[0][1]) / 2, Z = (b[2][0] + b[2][1]) / 2; return { x: ox + X * Math.cos(r) + Z * Math.sin(r), z: oz - X * Math.sin(r) + Z * Math.cos(r), r, l: (b[0][1] - b[0][0]) / 2, w: (b[2][1] - b[2][0]) / 2, y: b[1], id: q.id }; };
      const S = m.parts.filter(q => /^(skin|glass|gyp|core|post|pcap|gpo)$/.test(q.id)), a = S.filter(q => !q.xf && /skin|glass|gyp|core/.test(q.id)).map(R), b = S.filter(q => q.xf && q.id !== 'post').map(R);
      assert.ok(b.length, `${p.id} ${v}`); for (const i of a) for (const j of b) if (i.y[0] < j.y[1] - 1 && j.y[0] < i.y[1] - 1) assert.ok(!hitBox(i, j), `${p.id} ${v}: ${i.id}와 ${j.id}가 겹칩니다`); } }
});
