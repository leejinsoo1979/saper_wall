// 일반 제품 지진 비교: 확장한 엔진이 정해진 답을 내는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url), { simulate } = req('../src/sim.js'), QK = req('../src/quake.js'), { LIST } = req('../src/lineup.js');
const G = 9.80665, near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m || ''} 기대 ${b}, 결과 ${a}`);
const still = { wave: 'sin', seed: 1, dur: 4, pga: 0, rx: 1, ry: 0, rz: 0, fg: 2.5, fs: 2, Tb: .5, drift: 0, dz: 0, H: 2.6, B: 1, n: 1, m: 70, inset: .06, ks: 0, F0: 0, Kc: 5e5, Kp: 3e6, zc: .2, zs: .05, mu: .3, gd: 0, gb: .01, gt: .01, gv: .05, gj: .01, ge: .5, slot: 1, ends: true, dt: 1e-4 };
const end = (r, k, i = 0) => r.rec[k][(r.nr - 1) * r.n + i];
const base = p => Object.fromEntries(p.opt.map(q => [q[0], q[3]]));

test('SAPER WALL 계산은 새 선택값을 0으로 주어도 비트까지 같다', () => {
  const p = { ...still, pga: .3, drift: .01, n: 3, ks: 8e4, F0: 450, gd: .006, slot: .015, ge: .01 }, a = simulate(p), b = simulate({ ...p, kpin: p.Kp, cb: 0, ct: 0, kh: 0, h0: 0, kt: 0, tc: 0 });
  for (const k in a.rec) assert.deepEqual(a.rec[k], b.rec[k]); for (const k in a.mx) assert.equal(a.mx[k].v, b.mx[k].v);
});
test('매달린 벽: 처음 장력이 무게와 같으면 그대로 있고, 절반이면 (무게 - 장력)/강성만큼 처진다', () => {
  const W = still.m * G, h = { ...still, kh: 1.5e6, gd: .02 };
  near(end(simulate({ ...h, h0: W / 2 }), 'z'), 0, 1e-6); near(end(simulate({ ...h, h0: W / 4 }), 'z'), -(W / 4) / 1.5e6, 2e-6);
});
test('매달린 벽의 상·하부 씰은 서로 비겨 벽을 들어 올리지 않는다', () => near(end(simulate({ ...still, kh: 1.5e6, h0: still.m * G / 2, F0: 300, ks: 2e4, gd: .02 }), 'z'), 0, 1e-6));
test('바닥에 얹힌 벽: 가속도가 마찰계수보다 작으면 안 미끄러지고, 크면 미끄러진다. 고정부가 있으면 견딘다', () => {
  const p = { ...still, kpin: 0, B: 3, gv: .5, dur: 6 }, slip = q => simulate({ ...p, ...q }).mx.slip.v * 1e3;
  assert.ok(slip({ pga: .2 }) < .5); assert.ok(slip({ pga: .5 }) > 5); assert.ok(slip({ pga: .5, cb: 1000 }) < .5);
});
test('들림: 붙잡는 것이 없는 벽은 가속도가 (폭/높이)를 크게 넘을 때 모서리가 들린다', () => {
  const p = { ...still, kpin: 0, B: .5, inset: 0, mu: 2, gv: .5, dur: 6 }, up = pga => simulate({ ...p, pga }).mx.lift.v * 1e3; // 폭/높이 = 0.19
  assert.ok(up(.12) < .5, `0.12g ${up(.12)}`); assert.ok(up(.35) > 2, `0.35g ${up(.35)}`);
});
test('옆 패널과 묶는 힘은 정한 내력을 넘지 않는다', () => { const r = simulate({ ...still, n: 3, pga: .5, drift: .01, kt: 1e6, tc: 1000, ge: .01 }); assert.ok(r.mx.tie.v <= 1.0001 && r.mx.tie.v > .1); });
test('전 제품과 짝이 되는 SAPER WALL이 네 가지 세기에서 모두 계산된다', () => {
  for (const p of LIST) for (const lv of [0, 3]) { const o = base(p), M = p.make(o), q = QK.pairOf(p.id, o, M, lv, 0); near(q.a.B * q.a.n, q.b.B * q.b.n, 1e-9); assert.equal(q.a.pga, q.b.pga);
    for (const a of [q.a, q.b]) { const r = simulate({ ...a, dur: 8 }); assert.ok(!r.bad, `${p.id} ${lv}`); for (const k in r.mx) assert.ok(Number.isFinite(r.mx[k].v)); assert.ok(r.mx.lift.v < .1, `${p.id} 들림 ${r.mx.lift.v}`); } }
});
test('시간 간격을 절반으로 줄여도 결과가 크게 바뀌지 않는다', () => {
  for (const id of ['sgp', 'clip', 'mw']) { const p = LIST.find(q => q.id === id), o = base(p), q = QK.pairOf(id, o, p.make(o), 1, 0), a = simulate({ ...q.a, dur: 8 }), b = simulate({ ...q.a, dur: 8, dt: 5e-5 }), x = a.mx.lift.v * 1e3, y = b.mx.lift.v * 1e3; near(x, y, Math.max(.4, y * .25), id); }
});
