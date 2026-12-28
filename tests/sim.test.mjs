// 물리 엔진을 손계산 값과 비교한다: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { simulate } = createRequire(import.meta.url)('../src/sim.js');

const g = 9.80665;
const base = { wave: 'q', seed: 1, dur: 20, pga: .3, rx: 1, ry: .85, rz: .65, fg: 2.5, fs: 2, Tb: .5, drift: .01, dz: .003, H: 2.7, B: .9, n: 4, m: 70, inset: .06, ks: 80e3, F0: 400, Kc: 5e5, Kp: 3e6, zc: .2, zs: .05, mu: .3, gd: .0064, gb: .0007, gt: .0004, gv: .0097, gj: .01, ge: .01, slot: .015, ends: true };
const still = { ...base, wave: 'sin', pga: 0, drift: 0, dz: 0, n: 1, dur: 4, ends: false };
const near = (got, want, rel) => assert.ok(Math.abs(got - want) <= Math.abs(want) * rel, `기대 ${want}, 결과 ${got}`);

test('정적 처짐 = (W/2 - F0) / k', () => {
  const r = simulate({ ...still, F0: 200 });
  near(r.rec.z[r.nr - 1], -(70 * g / 2 - 200) / 80e3, .005);
});

test('이탈방지핀 정지 장력 = F0 - W/2', () => {
  const r = simulate(still);
  near(r.R.pin[r.nr - 1], 400 - 70 * g / 2, .04);
});

test('마찰 한계 아래에서는 거의 미끄러지지 않고, 넘으면 미끄러진다', () => {
  const N = 2 * 400 + 2 * (400 - 70 * g / 2), crit = .3 * N / 70 / g;
  const run = a => simulate({ ...still, H: .05, pga: crit * a, rx: 1, ry: 0, rz: 0, fs: 1, slot: 1, dur: 6, gt: 1, gv: 1 }).mx.slip.v * 1000;
  assert.ok(run(.9) < .3);
  assert.ok(run(1.1) > 2);
});

test('수직 강제진동 진폭이 1자유도 해와 맞는다', () => {
  const r = simulate({ ...still, F0: 200, rz: 1, rx: 0, ry: 0, pga: .02, zs: 0, zc: 0, mu: 0, gt: 1, gv: 1, fs: 3, dur: 10 });
  const z = Array.from({ length: r.nr }, (_, i) => r.rec.z[i]), mean = z.reduce((a, b) => a + b) / z.length;
  const amp = Math.max(...z.slice(300, 700).map(v => Math.abs(v - mean)));
  near(amp, .02 * g / (160e3 / 70 - (6 * Math.PI) ** 2), .03);
});

test('극단 입력에서도 발산하지 않는다', () => {
  assert.equal(!!simulate({ ...base, m: 12, B: .6, H: 2.1, n: 14, pga: 1, drift: .03, Kp: 1e7, Kc: 2e6, ry: 1 }).bad, false);
});
