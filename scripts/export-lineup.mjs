// lineup.js 의 부품과 움직임을 블렌더가 읽을 JSON으로 내보낸다: node scripts/export-lineup.mjs [프레임 수]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const LU = createRequire(import.meta.url)('../src/lineup.js');
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'blender', 'geometry', 'lineup'), N = Number(process.argv[2]) || 16;
mkdirSync(out, { recursive: true });
for (const p of LU.LIST) {
  const o = Object.fromEntries(p.opt.map(q => [q[0], q[3]])), m = p.make(o);
  const frames = m.move ? Array.from({ length: N }, (_, i) => m.move(i / (N - 1)).map(a => a.map(v => +v.toFixed(5)))) : null;
  const parts = m.parts.map(({ name, e, ...q }) => ({ ...q, polys: q.polys && q.polys.map(a => a.map(b => b.map(v => +v.toFixed(3)))) }));
  writeFileSync(join(out, p.id + '.json'), JSON.stringify({ id: p.id, L: m.L, H: m.H, W: m.W || 0, off: m.off || 0, sealGap: m.sealGap || 0, frames, parts }));
  console.log(p.id, parts.length, frames ? frames.length : '');
}
