// lineup.js 의 부품과 움직임을 블렌더가 읽을 JSON으로 내보낸다: node scripts/export-lineup.mjs [프레임 수]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const LU = createRequire(import.meta.url)('../src/lineup.js');
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'blender', 'geometry', 'lineup'), N = Number(process.argv[2]) || 16;
mkdirSync(out, { recursive: true });
/* 기본 사양 하나와, 문·연결부·격납 방식 사진용 변형 */
const JOIN = { sgp: 'L', lsp: 'T', prem: 'A', clip: 'L', plus: 'X', a80: 'T', a35: 'L' }, SLIDE = { clip: 1 };
const jobs = LU.LIST.flatMap(p => [[p, '', {}], ...(JOIN[p.id] ? [[p, 'door', { u: SLIDE[p.id] ? 2 : 1 }], [p, 'join', { c: JOIN[p.id] }]] : []), ...(p.id === 'mw' ? [[p, 'guide', { s: 'G' }], [p, 'par', { s: 'P' }], [p, 'art', { f: 1 }]] : [])]);
for (const [p, v, x] of jobs) {
  const o = { ...Object.fromEntries(p.opt.map(q => [q[0], q[3]])), ...x }; p.fix && p.fix(o, 'f'); const m = p.make(o);
  const still = { guide: .46, par: .46, art: 0 }[v], ex = {};
  if (still != null) ex.v = v; if (m.rails) ex.rails = m.rails;
  if (m.door) { ex.door = m.door; ex.dt = m.door.kind === 'slide' ? .62 : .5; ex.v = 'door'; }
  if (v === 'join') { // 벽 끝 위치와, 갈라진 벽 끝에 세울 기둥 [원점 x, z, 회전, 길이]
    ex.v = o.c; ex.jx = m.jt[0]; const main = m.parts.filter(q => q.xf && !q.xf[2] && q.kind === 'x').map(q => q.xf[0] + q.b); ex.x1 = Math.max(m.L, o.c === 'L' ? m.jt[0] + m.T / 2 : 0, ...main);
    const by = new Map(); for (const q of m.parts) if (q.xf && q.xf[2] && q.kind === 'x') by.set(q.xf.join(), [...q.xf, Math.max(q.b, (by.get(q.xf.join()) || [0, 0, 0, 0])[3])]); ex.ends = [...by.values()];
  }
  const frames = m.move && still != null ? [m.move(still)] : m.move ? Array.from({ length: N }, (_, i) => m.move(i / (N - 1)).map(a => a.map(v => +v.toFixed(5)))) : null;
  const parts = m.parts.map(({ name, e, ...q }) => ({ ...q, polys: q.polys && q.polys.map(a => a.map(b => b.map(v => +v.toFixed(3)))) }));
  writeFileSync(join(out, p.id + (v && '-' + v) + '.json'), JSON.stringify({ id: p.id, ...ex, L: m.L, H: m.H, W: m.W || 0, off: m.off || 0, sealGap: m.sealGap || 0, frames, parts }));
  console.log(p.id, v, parts.length, frames ? frames.length : '');
}
