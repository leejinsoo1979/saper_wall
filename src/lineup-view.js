/* ---- 전 제품 보기: lineup.js의 부품을 선 그림으로 세우고, 조립·분해·작동을 보여 준다. 실사는 블렌더로 렌더한 사진 ---- */
const makeLineup = (T, X) => {
  const { LineSegments2, LineSegmentsGeometry, LineMaterial } = X, root = $('lu'), st = $('lust'), k = .001;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2.5, devicePixelRatio || 1)); r.outputColorSpace = T.LinearSRGBColorSpace;
  const el = r.domElement; el.tabIndex = 0; el.setAttribute('role', 'application'); el.setAttribute('aria-label', '제품 3D 그림. 방향키로 돌리고 더하기와 빼기로 확대합니다'); st.prepend(el);
  const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, -40, 80), RES = new T.Vector2(1, 1);
  const hex = h => new T.Color(h).convertLinearToSRGB(), INK = hex('#15171a');
  const COL = { alu: '#dbe1e8', steel: '#cfd6de', char: '#59606b', skin: '#fbfcfd', gyp: '#efe7d8', wool: '#ffe08a', mineral: '#e9d3b0', glass: '#bfe6ea', rubber: '#3c4148', pvc: '#4d525a', bolt: '#eceef0', conc: '#e4e5e6', poly: '#dff3f6', nylon: '#8d97a5', red: '#e5372b', green: '#6cbf7b', duct: '#dfe4ea', abs: '#eef0f3', lcd: '#7ec3e6' };
  const VD = { value: new T.Vector3(0, 0, 1) };
  const face = (c, op) => new T.ShaderMaterial({ transparent: true, depthWrite: op > .9, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 1.2, side: T.DoubleSide, uniforms: { c: { value: hex(c) }, o: { value: op }, v: VD }, vertexShader: 'varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;uniform vec3 c,v;uniform float o;void main(){vec3 N=normalize(n);if(dot(N,v)<0.)N=-N;float d=dot(N,normalize(vec3(-.35,1.,.62)));float s=d>.72?1.02:d>.42?.965:d>.0?.915:.865;gl_FragColor=vec4(min(vec3(1.),c*s),o);}' });
  const L = { o: { pr: 'sgp' }, th: -.62, ph: .36, z: 1, tg: new T.Vector3(), size: 4, step: -1, ex: 0, exT: 0, t: 0, lvv: 0, view: 'all', look: '3d', M: null, G: null, dirty: true, on: false, play: false };
  const def = p => Object.fromEntries(p.opt.map(o => [o[0], o[3]])), opts = {}, P0 = id => LU.LIST.find(p => p.id === id);
  LU.LIST.forEach(p => opts[p.id] = def(p));

  const geoOf = q => {
    if (q.kind === 'c') { const g = new T.CylinderGeometry(q.r * k, q.r * k, q.l * k, 28); g.rotateZ(Math.PI / 2 + q.ang); g.translate(q.c[0] * k, q.c[1] * k, q.c[2] * k); return [g]; }
    return q.polys.map(p => {
      const s = new T.Shape(p.map(a => new T.Vector2(a[0] * k, a[1] * k))), g = new T.ExtrudeGeometry(s, { depth: (q.b - q.a) * k, bevelEnabled: false });
      if (q.kind === 'x') { g.applyMatrix4(new T.Matrix4().set(0, 0, 1, q.a * k, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); } // (z,y,깊이) → (깊이,y,z)
      else if (q.kind === 'y') g.applyMatrix4(new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, q.a * k, 0, 1, 0, 0, 0, 0, 0, 1)); // (x,z,깊이) → (x,깊이,z)
      else g.translate(0, 0, q.a * k);
      if (q.at) g.translate(q.at[0] * k, 0, q.at[1] * k);
      return g;
    });
  };
  const free = g => g && g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  const build = () => {
    const p = P0(L.o.pr), M = L.M = p.make(opts[p.id]); if (L.G) { sc.remove(L.G); free(L.G); }
    const G = L.G = new T.Group(); L.parts = []; const by = new Map();
    for (const q of M.parts) { const key = [q.id, q.p ?? '', q.e.join(), q.seal || '', q.lv ? (q.id === 'inner' ? 'i' : q.a + '_' + q.polys[0][0][0]) : '', q.run || '', q.spin || ''].join('|'); (by.get(key) || by.set(key, []).get(key)).push(q); }
    for (const [, qs] of by) {
      const q = qs[0], g = new T.Group(), pos = [], nor = [], ln = [];
      for (const w of qs) for (const g0 of geoOf(w)) {
        const e = new T.EdgesGeometry(g0, w.kind === 'c' ? 50 : 28).attributes.position.array; for (let i = 0; i < e.length; i++) ln.push(e[i]);
        const n = g0.index ? g0.toNonIndexed() : g0, a = n.attributes.position.array, b = n.attributes.normal.array; for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(b[i]); } g0.dispose();
      }
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      const op = q.mat === 'glass' ? .42 : q.mat === 'poly' ? .55 : 1, m = new T.Mesh(ge, face(COL[q.mat] || '#dddddd', op)), lm = new LineMaterial({ linewidth: q.mat === 'glass' ? 1.1 : 1.25, transparent: true }); lm.color.copy(INK); lm.resolution.copy(RES);
      const lg = new LineSegmentsGeometry(); lg.setPositions(ln); const l = new LineSegments2(lg, lm); m.renderOrder = op < 1 ? 5 : 0; l.renderOrder = op < 1 ? 6 : 2; m.frustumCulled = l.frustumCulled = false;
      const inn = new T.Group(); inn.add(m, l); g.add(inn); G.add(g); L.parts.push({ q, g, inn, m, l, op, cx: q.p == null || !M.W ? 0 : ((q.p + .5) * M.W + (M.off || 0)) * k });
    }
    /* 바닥과 천장 */
    const mk = (y, c) => { const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new T.Mesh(g, face(c, 1)); m.scale.set((M.L + 1400) * k, 1, 2.2); m.position.set(M.L / 2 * k, y * k, .15); m.renderOrder = -2; return m; };
    L.fl = mk(-.6, '#f1f3f6'); G.add(L.fl);
    if (M.flow) { const cv = new T.CatmullRomCurve3(M.flow.map(a => new T.Vector3(a[0] * k, a[1] * k, (a[2] || 0) * k)), false, 'centripetal'), n = 90, bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); bg.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); const pt = new T.Points(bg, new T.PointsMaterial({ size: 7, sizeAttenuation: false, vertexColors: true, depthTest: false, transparent: true, opacity: .9 })); pt.renderOrder = 9; pt.frustumCulled = false; G.add(pt); L.flow = { cv, pt, n, j: Array.from({ length: n }, () => [Math.random() - .5, Math.random() - .5, Math.random() - .5]) }; } else L.flow = null;
    sc.add(G); L.dirty = true;
  };
  const frameTo = (now) => {
    const M = L.M, w = L.view, pre = matchMedia('(max-width:899px)').matches, x0 = (M.minX ?? (M.sealGap ? -900 : 0)), top = M.minX != null ? M.H + 520 : M.move && M.sealGap ? M.H + 200 : M.H;
    const o = w === 'all' ? { tg: [(x0 + M.L) / 2, top / 2 - (pre ? .13 : .035) * top, 0], w: (M.L - x0) * 1.02 + 500, h: top * (pre ? 1.55 : 1.27) + (L.exT ? 700 : 0) } : w === 'low' ? { tg: [90, 95, 0], w: 420, h: 330 } : w === 'jt' ? { tg: [(M.off || 0) + (M.W || (M.L / Math.round(M.L / 950))), 900, 0], w: 300, h: 240 } : { tg: [90, M.H - 55 + (M.sealGap ? 45 : 0), 0], w: 460, h: 370 };
    const a = L.W / L.Hh; const s = Math.max(o.h, o.w / a * (w === 'all' ? .92 : 1)) * k; L.goal = { tg: new T.Vector3(o.tg[0] * k, o.tg[1] * k, 0), s, th: w === 'top' ? -.62 : -.62, ph: w === 'top' ? -.30 : w === 'low' ? .34 : w === 'jt' ? .7 : .30 }; if (now) { L.tg.copy(L.goal.tg); L.size = s; L.th = L.goal.th; L.ph = L.goal.ph; L.goal = null; } L.dirty = true;
  };
  const ss = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const pose = tm => {
    const M = L.M, S = M.steps, mv = M.move ? M.move(L.t) : null, ret = ss(L.t / .05);
    for (const p of L.parts) {
      const q = p.q, si = S.findIndex(s => s[2].includes(q.id)), on = L.step < 0 || si <= L.step, cur = L.step >= 0 && si === L.step, dr = cur ? 1 - ss(L.an) : 0;
      p.g.visible = on; if (!on) continue;
      const ex = L.ex, e = q.e, f = Math.max(ex, dr * .8);
      let x = e[0] * f, y = e[1] * f, z = e[2] * f; if (ex < .01 && dr > 0 && !x && !y && !z) y = 260 * dr;
      if (q.seal && M.sealGap) y -= q.seal * M.sealGap * ret * (1 - ex);
      p.g.position.set(0, 0, 0); p.g.rotation.set(0, 0, 0); p.inn.position.set(x * k, y * k, z * k); p.inn.rotation.set(0, 0, 0); p.inn.scale.set(1, 1, 1);
      if (mv && q.p != null) { const w = mv[q.p]; p.g.position.set(w[0] * k, 0, w[1] * k); p.g.rotation.y = w[2]; p.inn.position.x -= p.cx; }
      if (M.level && q.lv) { const v = L.lvv, fl = X => v * (X / M.L - .5) - Math.abs(v) / 2; if (q.id === 'inner') { p.inn.rotation.z = Math.atan(v / M.L); p.inn.position.y += fl(0) * k; } else { const X = q.polys[0].reduce((a, b) => a + b[0], 0) / q.polys[0].length, d = fl(X); if (q.id === 'lev') { const H0 = q.b - q.a, s = (H0 - d) / H0; p.inn.scale.y = s; p.inn.position.y += (q.b - q.b * s) * k; } else if (q.a < 20) p.inn.position.y += d * k; } }
      if (q.spin && L.flow && !calm) { const c = q.spin, a = tm * 6; p.inn.rotation.z = a; p.inn.position.x += (c[0] - c[0] * Math.cos(a) + c[1] * Math.sin(a)) * k; p.inn.position.y += (c[1] - c[0] * Math.sin(a) - c[1] * Math.cos(a)) * k; }
      const dim = L.step >= 0 && !cur && L.an < 5, c = p.m.material.uniforms; c.o.value = p.op; p.l.material.opacity = dim ? .45 : 1; if (cur && q.mat !== 'glass') { c.c.value.copy(hex(COL[q.mat] || '#ddd')).lerp(hex('#a8c0f5'), .55); } else c.c.value.copy(hex(COL[q.mat] || '#ddd'));
    }
    if (M.level) { const v = L.lvv; L.fl.rotation.z = Math.atan(v / M.L); L.fl.position.y = (-Math.abs(v) / 2 - .6) * k; }
    if (L.flow) { const { cv, pt, n, j } = L.flow, a = pt.geometry.attributes, v = new T.Vector3(); pt.visible = L.step < 0 && L.ex < .3; for (let i = 0; i < n; i++) { const u = ((i / n) + (calm ? 0 : tm * .055)) % 1; cv.getPointAt(u, v); const s = u < .1 || u > .9 ? .16 : .07; a.position.setXYZ(i, v.x + j[i][0] * s, v.y + j[i][1] * s, v.z + j[i][2] * s); const cl = u > .36; a.color.setXYZ(i, cl ? .12 : .47, cl ? .42 : .43, cl ? .84 : .40); } a.position.needsUpdate = a.color.needsUpdate = true; }
  };
  const draw = () => { const a = L.W / L.Hh, h = L.size / 2 / L.z; cam.left = -h * a; cam.right = h * a; cam.top = h; cam.bottom = -h; const d = new T.Vector3(Math.sin(L.th) * Math.cos(L.ph), Math.sin(L.ph), Math.cos(L.th) * Math.cos(L.ph)); VD.value.copy(d); cam.position.copy(L.tg).addScaledVector(d, 20); cam.up.set(0, 1, 0); cam.lookAt(L.tg); cam.updateProjectionMatrix(); r.render(sc, cam); };
  const size = () => { const b = st.getBoundingClientRect(); if (!b.width) return; L.W = b.width; L.Hh = b.height; r.setSize(L.W, L.Hh, false); r.getDrawingBufferSize(RES); RES.divideScalar(r.getPixelRatio()); for (const p of L.parts || []) p.l.material.resolution.copy(RES); L.dirty = true; };
  let last = 0; const loop = t => {
    if (!L.on) return; requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (L.look !== '3d' && !L.play) return; let mv = L.dirty || !!L.flow; L.dirty = false;
    const E = v => calm ? 1 : 1 - Math.exp(-dt * v); if (Math.abs(L.exT - L.ex) > .002) { L.ex += (L.exT - L.ex) * E(7); mv = true; } else L.ex = L.exT;
    if (L.goal) { const g = L.goal, e = E(6); L.tg.lerp(g.tg, e); L.size += (g.s - L.size) * e; L.th += (g.th - L.th) * e; L.ph += (g.ph - L.ph) * e; if (Math.abs(g.s - L.size) < .001 && L.tg.distanceTo(g.tg) < .001) L.goal = null; mv = true; }
    if (L.step >= 0 && L.an < 1) { L.an = calm ? 1 : Math.min(1, L.an + dt * 1.3); mv = true; }
    if (L.play) { L.t += dt / 9 * L.dir; if (L.t >= 1 || L.t <= 0) { L.t = Math.max(0, Math.min(1, L.t)); L.play = false; ui(); } op(); mv = true; }
    if (mv && L.look === '3d') { pose(t / 1000); draw(); }
  };
  /* 사진 */
  const shots = () => { const p = L.o.pr, q = P0(p); return LPH[p] ? { ...LPH[p] } : null; }, im = {};
  const photo = () => { const s = shots(), I = $('luimg'); I.hidden = L.look !== 'ph'; el.style.visibility = L.look === 'ph' ? 'hidden' : ''; if (L.look !== 'ph' || !s) return; const n = s.n, i = n ? Math.round(L.t * (n - 1)) : 0, f = n && L.view === 'all' ? `lu/${L.o.pr}_${String(i).padStart(2, '0')}.webp` : `lu/${L.o.pr}_${L.view === 'all' ? 'all' : 'det'}.webp`; if (I.dataset.f !== f) { I.dataset.f = f; I.src = f; } if (n && !im[L.o.pr]) im[L.o.pr] = Array.from({ length: n }, (_, j) => { const x = new Image(); x.src = `lu/${L.o.pr}_${String(j).padStart(2, '0')}.webp`; return x; }); };
  const op = () => { const M = L.M, o = $('luop'), i = $('lurg'); if (!i) return; i.value = M.level ? L.lvv : L.t; i.style.setProperty('--p', (M.level ? (L.lvv + M.level) / (2 * M.level) : L.t) * 100 + '%'); $('luov').textContent = M.level ? (L.lvv > 0 ? '+' : '') + L.lvv.toFixed(0) + ' mm' : Math.round(L.t * 100) + '%'; photo(); };
  const ui = () => {
    const p = P0(L.o.pr), M = L.M, o = opts[p.id], ph = shots(), b = (a, v, on, t) => `<button data-${a}="${v}" aria-pressed="${on}">${t}</button>`;
    $('lul').innerHTML = LU.LIST.map(q => `<button data-lp="${q.id}" aria-pressed="${q.id === p.id}"><b>${q.name}</b><span>${q.ko}</span></button>`).join('');
    $('lulook').style.display = LPH[p.id] ? '' : 'none'; $('lulook').innerHTML = b('ll', '3d', L.look === '3d', '3D') + b('ll', 'ph', L.look === 'ph', '실사');
    $('luv').innerHTML = (L.look === 'ph' ? [['all', '전체'], ['low', '상세']] : [['all', '전체'], ['low', '하부'], ['top', '상부'], ['jt', '조인트']]).map(a => b('lv', a[0], a[0] === L.view, a[1])).join('');
    $('luex').setAttribute('aria-pressed', L.exT === 1); $('luex').hidden = L.look === 'ph';
    const has = M.move || M.level; $('luop').hidden = !has || (L.look === 'ph' && (!ph || !ph.n || L.view !== 'all'));
    $('luop').innerHTML = has ? (M.move ? `<button id="lupl" class="ib" aria-label="${L.play ? '멈춤' : '재생'}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${L.play ? 'M7 5v10M13 5v10' : 'M7 4.5v11l8.5-5.5z'}"/></svg></button>` : '') + `<label for="lurg">${M.level ? '바닥 높이 차' : M.moveName}</label><input id="lurg" type="range" min="${M.level ? -M.level : 0}" max="${M.level || 1}" step="${M.level ? 1 : .005}"><output id="luov"></output>` : '';
    $('lup').innerHTML = `<div class="luh"><h2>${p.name}</h2><p>${p.ko}</p><p class="s">비앤씨 자료실 ${p.dw}</p></div>` + (L.look === 'ph' ? (p.opt.length ? `<p class="s">실사는 기본 사양(${p.opt.map(q => q[2].find(v => v[0] === q[3])[1]).join(', ')})으로 찍었습니다. 다른 사양은 3D에서 볼 수 있습니다.</p>` : '') : p.opt.map(q => `<div class="luo"><p>${q[1]}</p><div class="seg">${q[2].map(v => `<button data-lo="${q[0]}" data-v="${v[0]}" aria-pressed="${o[q[0]] === v[0]}">${v[1]}</button>`).join('')}</div></div>`).join(''))
      + (L.look === 'ph' ? '' : `<div class="lus"><p>조립 순서</p><ol>${M.steps.map((s, i) => `<li><button data-ls="${i}" aria-pressed="${i === L.step}"><i>${i + 1}</i><span><b>${s[0]}</b>${i === L.step ? `<small>${s[1]}</small>` : ''}</span></button></li>`).join('')}</ol>${L.step >= 0 ? '<button class="btn" data-ls="-1">완성 상태로</button>' : ''}</div>`)
      + `<dl>${M.spec.map(s => `<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join('')}</dl><p class="s">치수가 적힌 값은 도면 그대로이고, 치수가 없는 곡면과 조립 순서는 도면 그림에서 옮긴 것입니다.</p>`;
    op(); photo();
  };
  const reset = () => { L.step = -1; L.exT = L.ex = 0; L.t = 0; L.lvv = 0; L.play = false; L.view = 'all'; L.z = 1; L.th = -.62; L.ph = .3; };
  const pick = id => { L.o.pr = id; reset(); build(); if (L.look === 'ph' && !LPH[id]) L.look = '3d'; ui(); frameTo(true); $('lup').scrollTop = 0; const b = $('lul').querySelector('[aria-pressed=true]'); if (b) { const l = $('lul'); l.scrollLeft = b.offsetLeft - l.offsetLeft - (l.clientWidth - b.offsetWidth) / 2; l.scrollTop = b.offsetTop - l.offsetTop - l.clientHeight / 2; } };
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset, foc = Object.entries(d).map(([a, v]) => `[data-${a}="${v}"]`).join('') || (b.id ? '#' + b.id : '');
    if (b.id === 'lux') { close(); return; } if (d.lp) pick(d.lp); else if (d.ll) { L.look = d.ll; L.play = false; if (L.look === 'ph') { L.step = -1; if (L.view !== 'all') L.view = 'low'; } ui(); L.dirty = true; frameTo(true); }
    else if (d.lv) { L.view = d.lv; L.z = 1; if (d.lv !== 'all') { L.t = 0; L.play = false; } ui(); frameTo(); } else if (d.lo) { const o = P0(L.o.pr).opt.find(q => q[0] === d.lo), v = o[2].find(v => String(v[0]) === d.v)[0]; opts[L.o.pr][d.lo] = v; if (L.o.pr === 'lsp' && v === 55) opts.lsp.y = 'A'; build(); if (L.step >= L.M.steps.length) L.step = -1; ui(); frameTo(); }
    else if (d.ls) { L.step = +d.ls === L.step ? -1 : +d.ls; L.an = 0; L.exT = 0; L.t = 0; ui(); L.dirty = true; } else if (b.id === 'luex') { L.exT = L.exT ? 0 : 1; L.step = -1; L.t = 0; L.view = 'all'; ui(); frameTo(); }
    else if (b.id === 'lupl') { L.play = !L.play; L.step = -1; L.exT = 0; L.dir = L.t >= 1 ? -1 : L.dir && L.t > 0 ? L.dir : 1; if (L.play && L.t <= 0) L.dir = 1; const v = L.view; L.view = 'all'; if (v !== 'all' || L.t === 0) { L.t = Math.max(.001, L.t); frameTo(); } ui(); }
    if (foc && !document.contains(document.activeElement) || document.activeElement === document.body) { const n = root.querySelector(foc); n && n.focus({ preventScroll: true }); }
  });
  root.addEventListener('input', e => { if (e.target.id !== 'lurg') return; L.play = false; L.step = -1; L.exT = 0; if (L.M.level) L.lvv = +e.target.value; else { const z = L.t === 0; L.t = +e.target.value; if (z && L.view === 'all') frameTo(); } op(); L.dirty = true; });
  const pt = new Map(); let pd = 0; const zoom = f => { L.z = Math.max(.6, Math.min(12, L.z * f)); L.dirty = true; };
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; L.goal = null; });
  el.addEventListener('pointermove', e => { const q = pt.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) { const [a, b] = [...pt.values()], D = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoom(D / pd); pd = D; } if (pt.size === 2 || e.shiftKey) { const s = L.size / L.z / L.Hh / (pt.size || 1); L.tg.add(new T.Vector3(-dx * s * Math.cos(L.th), dy * s, dx * s * Math.sin(L.th))); } else { L.th -= dx * .006; L.ph = Math.max(-1.2, Math.min(1.4, L.ph + dy * .005)); } L.dirty = true; });
  const up = e => { pt.delete(e.pointerId); pd = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .006)); }, { passive: false }); el.addEventListener('dblclick', () => zoom(1.6));
  el.addEventListener('keydown', e => { const a = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (a) { L.th += a[0]; L.ph = Math.max(-1.2, Math.min(1.4, L.ph + a[1])); L.dirty = true; } else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(.8); else return; e.preventDefault(); });
  new ResizeObserver(() => { if (L.on) { size(); frameTo(true); } }).observe(st);
  let back = null; const close = () => { L.on = false; root.hidden = true; document.documentElement.style.overflow = ''; document.querySelector('main').inert = false; back && back.focus(); if (A) A.dirty = true; };
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  return Object.assign(L, { open: b => { back = b; root.hidden = false; document.querySelector('main').inert = true; document.documentElement.style.overflow = 'hidden'; L.on = true; size(); if (!L.M) pick('sgp'); else { ui(); frameTo(true); } last = performance.now(); requestAnimationFrame(loop); $('lux').focus({ preventScroll: true }); }, pick, ui, frameTo });
};
