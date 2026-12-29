// src/ 를 하나의 public/index.html 로 합친다. 외부 의존성 없음: node scripts/build.mjs
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = f => read(join(root, 'src', f), 'utf8');
const { cameras, photos, lineup, pano } = JSON.parse(src('photos.json'));

const parts = {
  '/*CSS*/': src('style.css'),
  '/*SIM*/': src('sim.js').split('if(typeof module')[0], // 끝의 module.exports 는 테스트용
  '/*DATA*/': src('products.js'),
  '/*GFX*/': src('realtime.js'),
  '/*GEO*/': src('geometry.js') + src('profiles.js'),
  '/*LINE*/': src('line.js'),
  '/*PHOTOS*/': `const PCAM=${JSON.stringify(cameras)},PHAV=${JSON.stringify(photos)};`,
  '/*PHOTO*/': src('photo.js'),
  '/*PANO*/': `const P360=${JSON.stringify(pano || [])};\n` + src('pano.js'),
  '/*LINEUP*/': `const LPH=${JSON.stringify(lineup || {})};\n` + src('lineup.js').split('if (typeof module')[0] + src('quake.js').split('if (typeof module')[0] + src('lineup-view.js'),
};

let html = src('index.html');
for (const [mark, text] of Object.entries(parts)) {
  if (!html.includes(mark)) throw new Error(`src/index.html 에 ${mark} 자리가 없습니다`);
  html = html.replace(mark, () => text);
}
write(join(root, 'public', 'index.html'), html);
console.log(`public/index.html ${(html.length / 1024).toFixed(0)} KB`);

const i = process.argv.indexOf('--check'); // 다른 빌드와 비교할 때
if (i > 0) {
  const norm = s => s.replace(/\s+/g, '').replace(/(\d)\.0(?=[,\]])/g, '$1').replace(/-0(?=[,\]])/g, '0');
  if (norm(read(process.argv[i + 1], 'utf8')) !== norm(html)) throw new Error('비교한 빌드와 다릅니다');
  console.log('비교한 빌드와 같습니다');
}
