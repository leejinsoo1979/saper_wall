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

test('무빙월과 글라스월: 두 트롤리는 늘 레일 위에 있고 간격이 변하지 않는다', () => {
  for (const id of ['mw', 'gw']) {
    const p = LIST.find(q => q.id === id), m = p.make(Object.fromEntries(p.opt.map(q => [q[0], q[3]]))), d = 620;
    for (let t = 0; t <= 1; t += .01) for (const [x, z, a] of m.move(t)) {
      const A = [x - d / 2 * Math.cos(a), z + d / 2 * Math.sin(a)], B = [x + d / 2 * Math.cos(a), z - d / 2 * Math.sin(a)];
      for (const q of [A, B]) assert.ok(Math.abs(q[1]) < .01 || Math.abs(q[1] - d) < .01 || (Math.abs(q[0]) < .01 && q[1] > 0 && q[1] < d), `${id} t=${t.toFixed(2)} 트롤리가 레일을 벗어남 ${q}`);
    }
  }
});

test('격납이 끝나면 패널끼리 겹치지 않는다', () => {
  for (const [id, T] of [['mw', 75], ['gw', 34]]) {
    const p = LIST.find(q => q.id === id), m = p.make(Object.fromEntries(p.opt.map(q => [q[0], q[3]]))), x = m.move(1).map(a => a[0]).sort((a, b) => a - b);
    for (let i = 1; i < x.length; i++) assert.ok(x[i] - x[i - 1] >= T);
  }
});

test('폴딩도어: 접혀도 이웃한 문짝의 경첩 위치가 맞는다', () => {
  const m = LIST.find(q => q.id === 'fd').make({ o: 1 }), W = m.W;
  for (const t of [0, .3, .7, 1]) {
    const L = m.move(t), end = (l, s) => [l[0] + s * W / 2 * Math.cos(l[2]), l[1] - s * W / 2 * Math.sin(l[2])];
    for (let i = 1; i < L.length; i++) { const a = end(L[i - 1], 1), b = end(L[i], -1); near(a[0], b[0], .01); near(a[1], b[1], .01); }
  }
});
