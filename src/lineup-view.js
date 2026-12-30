/* ---- 전 제품 보기: lineup.js의 부품을 실제 재질로 세우고(real3d.js), 조립·분해·작동을 보여 준다. 지진 비교만 선 그림으로 그린다. 실사는 블렌더로 렌더한 사진 ---- */
const makeLineup = (T, X) => {
  const { LineSegments2, LineSegmentsGeometry, LineMaterial } = X, root = $('lu'), st = $('lust'), k = .001;
  const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2.5, devicePixelRatio || 1)); r.outputColorSpace = T.LinearSRGBColorSpace;
  const el = r.domElement; el.tabIndex = 0; el.setAttribute('role', 'application'); el.setAttribute('aria-label', '지진 비교 그림. 방향키로 돌리고 더하기와 빼기로 확대합니다'); st.prepend(el);
  const R3 = makeReal(T, X, st);
  const sc = R3.sc, cam = new T.OrthographicCamera(-1, 1, 1, -1, -40, 80), RES = new T.Vector2(1, 1);
  const hex = h => new T.Color(h).convertLinearToSRGB(), INK = hex('#15171a');
  const COL = { alu: '#dbe1e8', steel: '#cfd6de', char: '#59606b', skin: '#fbfcfd', gyp: '#efe7d8', wool: '#ffe08a', mineral: '#e9d3b0', glass: '#bfe6ea', rubber: '#3c4148', pvc: '#4d525a', bolt: '#eceef0', conc: '#e4e5e6', poly: '#dff3f6', nylon: '#8d97a5', red: '#e5372b', green: '#6cbf7b', duct: '#dfe4ea', abs: '#eef0f3', lcd: '#7ec3e6' };
  const VD = { value: new T.Vector3(0, 0, 1) };
  const face = (c, op) => new T.ShaderMaterial({ transparent: true, depthWrite: op > .9, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 1.2, side: T.DoubleSide, uniforms: { c: { value: hex(c) }, o: { value: op }, v: VD }, vertexShader: 'varying vec3 n;void main(){n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 n;uniform vec3 c,v;uniform float o;void main(){vec3 N=normalize(n);if(dot(N,v)<0.)N=-N;float d=dot(N,normalize(vec3(-.35,1.,.62)));float s=d>.72?1.02:d>.42?.965:d>.0?.915:.865;gl_FragColor=vec4(min(vec3(1.),c*s),o);}' });
  const L = { o: { pr: 'sgp' }, th: -.62, ph: .36, z: 1, tg: new T.Vector3(), size: 4, step: -1, ex: 0, exT: 0, t: 0, lvv: 0, view: 'all', look: '3d', M: null, G: null, dirty: true, on: false, play: false };
  const def = p => Object.fromEntries(p.opt.map(o => [o[0], o[3]])), opts = {}, P0 = id => LU.LIST.find(p => p.id === id);
  LU.LIST.forEach(p => { opts[p.id] = def(p); if ('u' in opts[p.id]) opts[p.id].u = p.id === 'clip' ? 2 : 1; }); // 3D는 문이 달린 상태로 연다
  const fin = { lsp: 5, prem: 7, mw: 8, clip: 1, plus: 2 };

  /* 조인트 보기는 높이 y에서 수평으로 잘라 속을 보여 준다 */
  const cutAt = (q, y) => {
    if (q.kind === 'c') return null; if (q.kind === 'y') return q.a >= y ? null : { ...q, b: Math.min(q.b, y) };
    const polys = q.polys.map(p => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], A = a[1] <= y, B = b[1] <= y; if (A) o.push(a); if (A !== B) o.push([a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y]); } return o; }).filter(p => p.length > 2);
    return polys.length ? { ...q, polys } : null;
  };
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
  const free = (g, keep) => g && g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !keep) o.material.dispose(); });
  const build = () => {
    const p = P0(L.o.pr), M = L.M = p.make(opts[p.id]); L.cut = L.view === 'jt'; const parts = L.cut ? M.parts.map(q => cutAt(q, 900)).filter(Boolean) : M.parts; if (L.G) { sc.remove(L.G); free(L.G, 1); }
    const G = L.G = new T.Group(); L.parts = []; const by = new Map();
    for (const q of parts) { const key = [q.id, q.mat === 'glass' ? '' : q.mat, q.p ?? '', q.w || '', q.dr || '', q.e.join(), q.seal || '', q.lv ? (q.id === 'inner' ? 'i' : q.a + '_' + q.polys[0][0][0]) : '', q.run || '', q.spin || '', q.lvr ? 'v' : ''].join('|'); (by.get(key) || by.set(key, []).get(key)).push(q); }
    for (const [, qs] of by) {
      const q = qs[0], g = new T.Group(), inn = new T.Group(), ms = R3.mesh(qs, geoOf); inn.add(...ms); g.add(inn); G.add(g); L.parts.push({ q, g, inn, ms, cx: q.p == null || !M.W ? 0 : ((q.p + .5) * M.W + (M.off || 0)) * k });
    }
    { const b = LU.bounds(M.parts); R3.room([Math.min(b[0], M.minX ?? 0), b[1], b[2], b[3], M.H]); }
    R3.ghost(L.parts, L.gh); R3.finish(FIN[fin[p.id] || 0]); L.sel = null; tag();
    if (M.flow) { const cv = new T.CatmullRomCurve3(M.flow.map(a => new T.Vector3(a[0] * k, a[1] * k, (a[2] || 0) * k)), false, 'centripetal'), n = 90, bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); bg.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); const pt = new T.Points(bg, new T.PointsMaterial({ size: 7, sizeAttenuation: false, vertexColors: true, depthTest: false, transparent: true, opacity: .9 })); pt.renderOrder = 9; pt.frustumCulled = false; G.add(pt); L.flow = { cv, pt, n, j: Array.from({ length: n }, () => [Math.random() - .5, Math.random() - .5, Math.random() - .5]) }; } else L.flow = null;
    sc.add(G); L.dirty = true;
  };
  const recut = () => { if (L.cut !== (L.view === 'jt')) { build(); size(); } };
  const frameTo = (now) => {
    const M = L.M, w = L.view, pre = matchMedia('(max-width:899px)').matches, x0 = (M.minX ?? (M.sealGap ? -900 : 0)), top = M.minX != null ? M.H + 520 : M.move && M.sealGap ? M.H + 200 : M.H;
    const set = (tg, s, th, ph) => { L.goal = { tg, s, th, ph }; if (now) { L.tg.copy(tg); L.size = s; L.th = th; L.ph = ph; L.goal = null; } L.dirty = true; };
    if (w === 'all' || w === 'dr') { // 문이 열리는 자리와 격납 자리까지 담아, 단추에 가리지 않게 맞춘다
      const d = M.door, P = [], add = (x0, x1, y0, y1, z0, z1) => { for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) P.push([x, y, z]); }, pb = LU.bounds(M.parts), db = d && LU.bounds(M.parts.filter(q => q.dr)), e = L.exT ? 260 : 0;
      if (w === 'all') add(Math.min(x0, pb[0]) - e, Math.max(M.L, pb[1]) + e, 0, top + e, pb[2] - e, pb[3] + e); else add(db[0], db[1], 0, 2250, db[2], db[3]);
      if (d && !L.exT) d.kind === 'slide' ? add(db[0] + d.dx, db[1] + d.dx, 0, 2200, db[2], db[3]) : add(d.x - 60, d.x + 60, 0, 2100, 0, db[1] - db[0]);
      if (M.move && M.moveName === '접기' && w === 'all') add(-110, M.L + 110, 0, M.H, 0, (M.W || 700) * .95); // 접힌 문짝이 앞으로 나온다
      const cn = !!M.box, th = w === 'dr' ? -.42 : cn ? -.55 : -.46, ph = w === 'dr' ? .1 : cn ? .4 : .13, f = R3.fit(P.map(v => v.map(u => u * k)), th, ph, pre ? [108, 124, 14] : [L.used ? 78 : 116, 84, 44]);
      set(f.tg, f.s, th, ph); return;
    }
    if (w === 'hw') { // 경첩, 레일과 모터
      const d = M.door, b = LU.bounds(M.parts.filter(q => q.dr)), sl = d.kind === 'slide', o = sl ? { tg: [b[0] + 420, 2170, 90], w: 1150, h: 620, th: -.45, ph: .22 } : M.parts.some(q => q.id === 'pat') ? { tg: [d.x - 20, 2130, 0], w: 620, h: 780, th: -.5, ph: .1 } : { tg: [d.x, 1850, 40], w: 460, h: 380, th: -.75, ph: .3 };
      set(new T.Vector3(...o.tg.map(v => v * k)), Math.max(o.h, o.w / (L.W / L.Hh)) * k, o.th, o.ph); return;
    }
    const o = w === 'low' ? { tg: [90, 95, 0], w: 420, h: 330 } : w === 'jt' && M.jv ? { tg: [M.jv[0], 898, M.jv[1]], w: M.jv[2], h: M.jv[2] * .8 } : w === 'jt' ? { tg: M.jt ? [M.jt[0], 880, M.jt[1]] : [(M.off || 0) + (M.W || (M.L / Math.round(M.L / 950))), 880, 0], w: M.jt ? 420 : 320, h: M.jt ? 340 : 250 } : { tg: [90, M.H - 55 + (M.sealGap ? 45 : 0), 0], w: 460, h: 370 };
    set(new T.Vector3(...o.tg.map(v => v * k)), Math.max(o.h, o.w / (L.W / L.Hh)) * 1.12 * k, -.62, w === 'top' ? -.30 : w === 'low' ? .34 : .95);
  };
  const ss = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const pose = tm => {
    const M = L.M, S = M.steps, mv = M.move ? M.move(L.t) : null, ret = ss(L.t / .05);
    for (const p of L.parts) {
      const q = p.q, si = S.findIndex(s => s[2].includes(q.id)), on = L.step < 0 || si <= L.step, cur = L.step >= 0 && si === L.step, dr = cur ? 1 - ss(L.an) : 0;
      p.g.visible = on && !(q.hung && L.t > .002) && !(/^p?clip$/.test(q.id) && L.view === 'all' && L.step < 0 && L.ex < .02); if (!p.g.visible) continue;
      const ex = L.ex, e = q.e, f = Math.max(ex, dr * .8);
      let x = e[0] * f, y = e[1] * f, z = e[2] * f; if (ex < .01 && dr > 0 && !x && !y && !z) y = 260 * dr;
      if (q.seal && M.sealGap) y -= q.seal * M.sealGap * ret * (1 - ex);
      p.g.position.set(0, 0, 0); p.g.rotation.set(0, 0, 0); p.inn.position.set(x * k, y * k, z * k); p.inn.rotation.set(0, 0, 0); p.inn.scale.set(1, 1, 1);
      if (mv && q.p != null) { const w = mv[q.p]; p.g.position.set(w[0] * k, 0, w[1] * k); p.g.rotation.y = w[2]; p.inn.position.x -= p.cx; }
      if (q.xf) { p.g.position.set(q.xf[0] * k, 0, q.xf[1] * k); p.g.rotation.y = q.xf[2]; }
      if (q.dr && M.door) { const d = M.door; if (d.kind === 'slide') p.g.position.x = d.dx * ss(L.t) * k; else { const a = d.sg * ss((L.t - .1) / .9) * 95 * Math.PI / 180, C = Math.cos(a), s = Math.sin(a); p.g.rotation.y = a; p.g.position.set((d.x - d.x * C - d.z * s) * k, 0, (d.z + d.x * s - d.z * C) * k); } }
      if (M.level && q.lv) { const v = L.lvv, fl = X => v * (X / M.L - .5) - Math.abs(v) / 2; if (q.id === 'inner') { p.inn.rotation.z = Math.atan(v / M.L); p.inn.position.y += fl(0) * k; } else { const X = q.polys[0].reduce((a, b) => a + b[0], 0) / q.polys[0].length, d = fl(X); if (q.id === 'lev') { const H0 = q.b - q.a, s = (H0 - d) / H0; p.inn.scale.y = s; p.inn.position.y += (q.b - q.b * s) * k; } else if (q.a < 20) p.inn.position.y += d * k; } }
      if (q.spin && L.flow && !calm) { const c = q.spin, a = tm * 6; p.inn.rotation.z = a; p.inn.position.x += (c[0] - c[0] * Math.cos(a) + c[1] * Math.sin(a)) * k; p.inn.position.y += (c[1] - c[0] * Math.sin(a) - c[1] * Math.cos(a)) * k; }
      R3.mark(p, cur || L.sel === p.q.id + '|' + p.q.name);
      if (q.lvr && M.door) { const a = -Math.sin(Math.min(1, L.t / .16) * Math.PI) * .62, C = Math.cos(a), s = Math.sin(a), [X, Y] = q.lvr; p.inn.rotation.z = a; p.inn.position.x += (X - X * C + Y * s) * k; p.inn.position.y += (Y - X * s - Y * C) * k; } // 손잡이를 내렸다가 놓는다
    }
    if (M.level) { const v = L.lvv; R3.floor.rotation.z = Math.atan(v / M.L); R3.floor.position.y = (-Math.abs(v) - .8) * k; } else { R3.floor.rotation.z = 0; R3.floor.position.y = -.0008; }
    if (L.flow) { const { cv, pt, n, j } = L.flow, a = pt.geometry.attributes, v = new T.Vector3(); pt.visible = L.step < 0 && L.ex < .3; for (let i = 0; i < n; i++) { const u = ((i / n) + (calm ? 0 : tm * .055)) % 1; cv.getPointAt(u, v); const s = u < .1 || u > .9 ? .16 : .07; a.position.setXYZ(i, v.x + j[i][0] * s, v.y + j[i][1] * s, v.z + j[i][2] * s); const cl = u > .36; a.color.setXYZ(i, cl ? .12 : .47, cl ? .42 : .43, cl ? .84 : .40); } a.position.needsUpdate = a.color.needsUpdate = true; }
  };
  const draw = () => R3.draw(L, L.M);
  const size = () => { const b = st.getBoundingClientRect(); if (!b.width) return; L.W = b.width; L.Hh = b.height; r.setSize(L.W, L.Hh, false); r.getDrawingBufferSize(RES); RES.divideScalar(r.getPixelRatio()); R3.size(); L.dirty = true; };
  let last = 0; const loop = t => {
    if (!L.on) return; requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (L.look === 'eq') { if (QS.play && QS.R) { const D = (QS.R[0].nr - 2) * QS.R[0].fdt; QS.t += dt; if (QS.t >= D) { QS.t = D; QS.play = false; ui(); } L.dirty = true; } if (L.dirty) { L.dirty = false; qPose(); qDraw(); qHud(); } return; }
    if (L.look !== '3d' && !L.play) return; let mv = L.dirty || R3.dirty || !!L.flow; L.dirty = R3.dirty = false;
    const E = v => calm ? 1 : 1 - Math.exp(-dt * v); if (Math.abs(L.exT - L.ex) > .002) { L.ex += (L.exT - L.ex) * E(7); mv = true; } else L.ex = L.exT;
    if (L.goal) { const g = L.goal, e = E(6); L.tg.lerp(g.tg, e); L.size += (g.s - L.size) * e; L.th += (g.th - L.th) * e; L.ph += (g.ph - L.ph) * e; if (Math.abs(g.s - L.size) < .001 && L.tg.distanceTo(g.tg) < .001) L.goal = null; mv = true; }
    if (L.step >= 0 && L.an < 1) { L.an = calm ? 1 : Math.min(1, L.an + dt * 1.3); mv = true; }
    if (L.play) { L.t += dt / (L.M.door ? 1.9 : 8) * L.dir; if (L.t >= 1 || L.t <= 0) { L.t = Math.max(0, Math.min(1, L.t)); L.play = false; ui(); } op(); hint(); mv = true; }
    if (L.look === '3d') { if (mv) { pose(t / 1000); draw(); } else R3.refine(); }
  };
  /* 지진 비교: 위는 일반 제품, 아래는 같은 크기의 SAPER WALL. 같은 지진파로 따로 계산해 같은 시각을 보여 준다 */
  const QS = { lv: 2, dir: 0, mag: 10, t: 0, play: false, key: '', job: 0, th: -.3, ph: .12, R: null }, QC = [];
  const qPart = (parts, M, sc, id) => {
    const by = new Map(), put = (r, q) => { const a = r.join('_') + '|' + q.mat; (by.get(a) || by.set(a, { r, mat: q.mat, qs: [] }).get(a)).qs.push(q); };
    for (const q of parts) { if (q.hung || q.id === 'col' || q.id === 'clip' || q.at || (q.id === 'rail' && q.kind === 'z')) continue; put(q.ro || QK.role(q, M, id), q.kind === 'x' && q.a < 0 && id !== 'air' ? { ...q, a: 0 } : q); }
    const out = [];
    for (const { r, mat, qs } of by.values()) {
      const pos = [], nor = [], ln = [];
      for (const w of qs) for (const g0 of geoOf(w)) { const e = new T.EdgesGeometry(g0, w.kind === 'c' ? 50 : 28).attributes.position.array; for (let i = 0; i < e.length; i++) ln.push(e[i]); const n = g0.index ? g0.toNonIndexed() : g0, a = n.attributes.position.array, b = n.attributes.normal.array; for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(b[i]); } g0.dispose(); }
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      const op = mat === 'glass' ? .42 : mat === 'poly' ? .55 : 1, m = new T.Mesh(ge, face(COL[mat] || '#dddddd', op)), lm = new LineMaterial({ linewidth: 1.1 }); lm.color.copy(INK); lm.resolution.copy(RES);
      const lg = new LineSegmentsGeometry(); lg.setPositions(ln); const l = new LineSegments2(lg, lm); m.renderOrder = op < 1 ? 5 : 0; l.renderOrder = op < 1 ? 6 : 2; m.frustumCulled = l.frustumCulled = false;
      const g = new T.Group(), inn = new T.Group(); inn.add(m, l); g.add(inn); sc.add(g); out.push({ r, g, inn, l });
    }
    return out;
  };
  const qBuild = () => {
    const p = P0(L.o.pr), o = { ...opts[p.id] }; if ('u' in o) o.u = 0; if ('c' in o) o.c = 'I'; if ('s' in o) o.s = 'R';
    const key = JSON.stringify([p.id, o, QS.lv, QS.dir]); if (key === QS.key && QS.R) { L.dirty = true; return; } const geo = JSON.stringify([p.id, o]);
    const M = p.make(o), q = QK.pairOf(p.id, o, M, QS.lv, QS.dir);
    if (geo !== QS.geo) {
      QS.geo = geo; for (const c of QC) free(c.sc); QC.length = 0; const S = QK.saper(P, q.g.pair, q.n, M.L / q.n, M.H, LU);
      for (const [m, id] of [[M, p.id], [S, 'saper']]) {
        const sc = new T.Scene(), box = (w, h, d, x, y, z, c) => { const g = new T.BoxGeometry(w, h, d), me = new T.Mesh(g, face(c, 1)), lg = new LineSegmentsGeometry(); me.position.set(x, y, z); lg.setPositions(Array.from(new T.EdgesGeometry(g).attributes.position.array)); const lm = new LineMaterial({ linewidth: 1 }); lm.color.copy(hex('#9aa3b0')); lm.resolution.copy(RES); const l = new LineSegments2(lg, lm); l.position.copy(me.position); const G = new T.Group(); G.add(me, l); sc.add(G); return { G, l }; };
        const W = M.L * k, h = M.H * k, ge = q[id === 'saper' ? 'b' : 'a'].ge, E = [box(.12, h, .5, -.06 - ge, h / 2, 0, '#e6e9ee'), box(.12, h, .5, W + .06 + ge, h / 2, 0, '#e6e9ee')], fl = box(W + .8, .06, .9, W / 2, -.031, 0, '#eef1f5'), ce = box(W + .8, .06, .5, W / 2, h + .031 + (m.sealGap ? .12 : 0), 0, '#e6e9ee');
        QC.push({ sc, E, ce, fl, parts: qPart(m.parts, m, sc, id), n: q.n, B: M.L * k / q.n, H: h });
      }
    }
    QS.key = key; QS.q = q; QS.R = null; QS.t = 0; const job = ++QS.job, pr = [q.a, q.b], res = [], fin = (r, i) => { if (job !== QS.job) return; res[i] = r; if (res[0] && res[1]) { QS.R = res; QS.up = [QK.lift(res[0], q.a), QK.lift(res[1], q.b)]; QS.play = !calm; ui(); L.dirty = true; } };
    pr.forEach((a, i) => { try { const u = URL.createObjectURL(new Blob([$('sim').textContent + ';onmessage=e=>postMessage(simulate(e.data))'], { type: 'text/javascript' })), w = new Worker(u); w.onmessage = e => { fin(e.data, i); w.terminate(); URL.revokeObjectURL(u); }; w.onerror = () => { w.terminate(); setTimeout(() => fin(simulate(a), i), 30); }; w.postMessage(a); } catch (e) { setTimeout(() => fin(simulate(a), i), 30); } });
    L.dirty = true;
  };
  const qPose = () => {
    if (!QS.R) { for (const c of QC) for (const p of c.parts) { p.g.position.set(0, 0, 0); p.g.rotation.set(0, 0, 0); p.inn.position.set(0, 0, 0); } return; }
    QC.forEach((c, j) => {
      const r = QS.R[j], f = Math.max(0, Math.min(r.nr - 1.001, QS.t / r.fdt)), a = Math.floor(f), u = f - a, m = QS.mag, at = (A, i, s = r.n) => A[a * s + i] * (1 - u) + A[(a + 1) * s + i] * u, cx = at(r.mo.cx, 0, 1) * m, cy = at(r.mo.cy, 0, 1) * m, cz = at(r.mo.cz, 0, 1) * m;
      const D = i => [at(r.rec.x, i), at(r.rec.z, i) - r.sag, at(r.rec.y, i), at(r.rec.th, i), at(r.rec.ph, i)].map(v => v * m);
      for (const p of c.parts) {
        const [t, i] = p.r; if (t === 'f') continue; if (t === 'c') { p.g.position.set(cx, cz, cy); continue; }
        let X, d; if (t === 'p') { d = D(i); X = (i + .5) * c.B; } else { const A = Math.max(0, i - 1), B = Math.min(c.n - 1, i), e = D(A), g = D(B); X = i * c.B; const s = (q, w) => [q[0], q[1] - w * q[3], q[2], q[3], q[4]], q = s(e, i === 0 ? -c.B / 2 : c.B / 2), w = s(g, i === c.n ? c.B / 2 : -c.B / 2); d = q.map((v, n) => (v + w[n]) / 2); }
        p.g.position.set(X + d[0], c.H / 2 + d[1], d[2]); p.g.rotation.set(d[4], 0, -d[3]); p.inn.position.set(-X, -c.H / 2, 0);
      }
      c.ce.G.position.set(cx, cz, cy); c.E.forEach(e => { const h = Math.atan(cx / c.H), v = Math.atan(cy / c.H); e.G.rotation.set(v, 0, -h); });
    });
  };
  const qDraw = () => {
    const W = L.W, h2 = Math.floor(L.Hh / 2), c0 = QC[0]; if (!c0) return; const bar = matchMedia('(max-width:899px)').matches ? 62 : 74, hd = 34, u0 = h2 - bar - hd, S = Math.max((c0.H + .42) * 1.06, (c0.B * c0.n + .7) * u0 / W) / L.z / u0, dir = new T.Vector3(Math.sin(QS.th) * Math.cos(QS.ph), Math.sin(QS.ph), Math.cos(QS.th) * Math.cos(QS.ph)); VD.value.copy(dir); r.setScissorTest(true);
    QC.forEach((c, j) => {
      const y = j ? 0 : h2, h = j ? h2 : L.Hh - h2, use = j ? h - bar - hd : h - hd, a = W / use, w = c.B * c.n, s = S * use; r.setViewport(0, y, W, h); r.setScissor(0, y, W, h);
      RES.set(W, h); for (const p of c.parts) p.l.material.resolution.copy(RES); for (const e of [...c.E, c.ce, c.fl]) e.l.material.resolution.copy(RES);
      const px = s / use, top = s / 2 + hd * px, bot = -s / 2 - (j ? bar * px : 0); cam.left = -s * a / 2; cam.right = s * a / 2; cam.top = top; cam.bottom = bot; const tg = new T.Vector3(w / 2, c.H / 2 + .03, 0); cam.position.copy(tg).addScaledVector(dir, 20); cam.up.set(0, 1, 0); cam.lookAt(tg); cam.updateProjectionMatrix(); r.render(c.sc, cam);
    });
    r.setScissorTest(false); r.setViewport(0, 0, W, L.Hh);
  };
  const N1 = v => v < .05 ? '0' : v.toFixed(1), KN = v => v < 50 ? '없음' : (v / 1000).toFixed(1);
  const qHud = () => { const e = $('luq'); if (!e || L.look !== 'eq') return; const f = QS.R ? Math.min(QS.R[0].nr - 1, Math.round(QS.t / QS.R[0].fdt)) : 0; ['qa', 'qb'].forEach((i, j) => { $(i).textContent = QS.R ? `들림 ${N1(QS.up[j][f])} mm` : '계산 중'; }); const g = $('lurg'); if (g && QS.R) { const T0 = QS.R[0].nr * QS.R[0].fdt; g.value = QS.t / T0; g.style.setProperty('--p', QS.t / T0 * 100 + '%'); $('luov').textContent = QS.t.toFixed(1) + '초'; } const c = $('qcur'); if (c && QS.R) c.setAttribute('transform', `translate(${(QS.t / (QS.R[0].nr * QS.R[0].fdt) * 300).toFixed(1)} 0)`); };
  /* 받침에 맞는 조사: SGP와, 프리미엄과 */
  const jo = (s, a, b) => { const h = s.charCodeAt(s.length - 1), f = h >= 0xac00 && h <= 0xd7a3 ? (h - 0xac00) % 28 > 0 : /[013678LMNR]$/.test(s); return s + (f ? a : b); };
  const qPanel = p => {
    const q = QS.q, g = q.g, s = q.s, R = QS.R, sg = (k, a, v) => `<div class="seg">${a.map(([x, t]) => `<button data-${k}="${x}" aria-pressed="${x === v}">${t}</button>`).join('')}</div>`;
    let h = `<div class="luo"><p>지진 세기</p>${sg('ql', QK.LV.map((v, i) => [i, v[0]]), QS.lv)}<p class="s qn">바닥 최대 가속도 ${QK.LV[QS.lv][1]} g, 층간변위 ${QK.LV[QS.lv][2]}%</p></div><div class="luo"><p>주로 흔들리는 방향</p>${sg('qd', [[0, '벽 방향'], [1, '벽 직각']], QS.dir)}</div><div class="luo"><p>움직임 크게 보기</p>${sg('qm', [[1, '실제 크기'], [10, '10배']], QS.mag)}</div>`;
    if (!R) return h + '<p class="s" role="status">두 벽을 계산하고 있습니다.</p>';
    const [a, b] = R.map(r => r.mx), e = [q.a, q.b], left = (m, d) => Math.max(0, d - Math.max(0, m.open.v * 1e3)), row = (t, x, y) => `<tr><th scope="row">${t}</th><td>${x}</td><td>${y}</td></tr>`;
    const lim = v => v > .995 ? '내력 도달' : (v * 100).toFixed(0) + '%', dn = b.down.v * 1e3;
    h += `<table class="qt"><caption>20초 동안의 최댓값</caption><thead><tr><td></td><th scope="col">${p.name}</th><th scope="col">${g.pair}</th></tr></thead><tbody>` + row('바닥에서 들림 (mm)', N1(a.lift.v * 1e3), N1(b.lift.v * 1e3)) + row('옆으로 밀림 (mm)', N1(a.slip.v * 1e3), N1(b.slip.v * 1e3)) + row('옆 벽·패널과 충돌 (kN)', KN(a.edge.v), KN(b.edge.v)) + row(`천장에 남은 걸림 (mm)<small>처음 ${g.eg} / ${s.eg}</small>`, left(a, g.eg).toFixed(1), left(b, s.eg).toFixed(1)) + '</tbody></table>';
    h += `<dl>${q.a.ct ? `<div><dt>${p.name} 상부 피스</dt><dd>${lim(a.tfix.v)}</dd></div>` : ''}${q.a.kt && q.n > 1 ? `<div><dt>${p.name} 패널 이음</dt><dd>${lim(a.tie.v)}</dd></div>` : ''}<div><dt>${g.pair} 이탈방지핀</dt><dd>${(b.pin.v / 1000).toFixed(1)} kN</dd></div><div><dt>${g.pair} 스프링 눌림</dt><dd>${dn >= s.gd ? `${s.gd} mm 한계까지` : `${dn.toFixed(1)} mm (한계 ${s.gd})`}</dd></div></dl>`;
    const mx = Math.max(1, ...QS.up[0], ...QS.up[1]), path = u => { let d = ''; const n = u.length, st = Math.ceil(n / 300); for (let i = 0; i < n; i += st) { let m = 0; for (let j = i; j < Math.min(n, i + st); j++) m = Math.max(m, u[j]); d += (i ? 'L' : 'M') + (i / n * 300).toFixed(1) + ' ' + (88 - m / mx * 76).toFixed(1); } return d; };
    h += `<figure class="qf"><figcaption>시간에 따른 들림 <span>최대 ${mx.toFixed(1)} mm</span></figcaption><svg viewBox="0 0 300 92" preserveAspectRatio="none" role="img" aria-label="시간에 따른 들림. ${p.name} 최대 ${N1(a.lift.v * 1e3)} mm, ${g.pair} 최대 ${N1(b.lift.v * 1e3)} mm"><path d="M0 88H300" class="ax"/><path d="${path(QS.up[0])}" class="a"/><path d="${path(QS.up[1])}" class="b"/><path id="qcur" d="M0 0V92" class="c"/></svg><p><i class="a"></i>${p.name}<i class="b"></i>${g.pair}</p></figure>`;
    return h + `<div class="qd"><p>${jo(p.name, '을', '를')} 이렇게 보고 계산했습니다</p><ul>${g.how.map(v => `<li>${v}</li>`).join('')}</ul></div><div class="qd"><p>가정한 값</p><ul>${[...g.as, `${p.name} ${g.m.toFixed(1)} kg/m², ${g.pair} ${s.m} kg/m²`, '스프링 80 N/mm, 초기 압축력 450 N', '마찰계수 0.3'].map(v => `<li>${v}</li>`).join('')}</ul></div><p class="s">두 벽은 길이와 높이가 같고 같은 지진파를 받습니다. 틈과 걸림 깊이는 도면값이고, 위의 가정한 값이 바뀌면 결과도 바뀝니다. 계산 결과이며 성능 시험 성적이 아닙니다.</p>`;
  };
  /* 사진 */
  const shots = () => { const p = L.o.pr, q = P0(p); return LPH[p] ? { ...LPH[p] } : null; }, im = {};
  const JO = { sgp: 'L', lsp: 'T', prem: 'A', clip: 'L', plus: 'X', a80: 'T', a35: 'L' }, JP = { L: '코너', T: 'T자', X: '십자', A: '135° 코너' };
  const XV = { door: ['문', p => p === 'clip' ? '자동 슬라이딩 도어입니다.' : '여닫이문입니다.'], join: ['연결부', p => JP[JO[p]] + ' 연결입니다. 끝의 흰 기둥은 배경입니다.'], guide: ['유도 격납', () => '건물 기둥을 비켜 격납하는 중입니다.'], par: ['평행 격납', () => '패널을 돌리지 않고 앞으로 쌓는 중입니다.'], art: ['전시용', () => '전시용 75T입니다. 그림은 예시입니다.'] };
  /* 사진 옆에는 3D에서 고른 사양이 아니라 그 사진의 사양을 적는다 */
  const shotSpec = p => { const o = { ...def(p), ...({ door: { u: p.id === 'clip' ? 2 : 1 }, join: { c: JO[p.id] }, guide: { s: 'G' }, par: { s: 'P' }, art: { f: 1 } }[L.view] || {}) }; return p.make(o).spec; };
  const photo = () => { const s = shots(), I = $('luimg'); I.hidden = L.look !== 'ph'; el.style.display = L.look === 'eq' ? '' : 'none'; R3.el.style.display = L.look === '3d' ? '' : 'none'; if (L.look !== 'ph' || !s) return; const n = s.n, i = n ? Math.round(L.t * (n - 1)) : 0, f = XV[L.view] ? `lu/${L.o.pr}_${L.view}.webp` : n && L.view === 'all' ? `lu/${L.o.pr}_${String(i).padStart(2, '0')}.webp` : `lu/${L.o.pr}_${L.view === 'all' ? 'all' : 'det'}.webp`; if (I.dataset.f !== f) { I.dataset.f = f; I.src = f; } if (n && !im[L.o.pr]) im[L.o.pr] = Array.from({ length: n }, (_, j) => { const x = new Image(); x.src = `lu/${L.o.pr}_${String(j).padStart(2, '0')}.webp`; return x; }); };
  const op = () => { if (L.look === 'eq') return; hint(); const M = L.M, o = $('luop'), i = $('lurg'); if (!i) return; i.value = M.level ? L.lvv : L.t; i.style.setProperty('--p', (M.level ? (L.lvv + M.level) / (2 * M.level) : L.t) * 100 + '%'); $('luov').textContent = M.level ? (L.lvv > 0 ? '+' : '') + L.lvv.toFixed(0) + ' mm' : Math.round(L.t * 100) + '%'; photo(); };
  const ui = () => {
    const p = P0(L.o.pr), M = L.M, o = opts[p.id], ph = shots(), b = (a, v, on, t) => `<button data-${a}="${v}" aria-pressed="${on}">${t}</button>`;
    $('lul').innerHTML = LU.LIST.map(q => `<button data-lp="${q.id}" aria-pressed="${q.id === p.id}"><b>${q.name}</b><span>${q.ko}</span></button>`).join('');
    $('lulook').innerHTML = b('ll', '3d', L.look === '3d', '3D') + (LPH[p.id] ? b('ll', 'ph', L.look === 'ph', '사진') : '') + b('ll', 'eq', L.look === 'eq', '지진 비교');
    $('luv').innerHTML = (L.look === 'ph' ? [['all', '전체'], ['low', '상세'], ...Object.keys(XV).filter(v => ph && ph[v]).map(v => [v, XV[v][0]])] : [['all', '전체'], ...(M.door ? [['dr', '문'], ['hw', M.door.kind === 'slide' ? '레일·모터' : '경첩']] : []), ['low', '하부'], ['top', '상부'], ['jt', '조인트']]).map(a => b('lv', a[0], a[0] === L.view, a[1])).join('');
    $('luex').setAttribute('aria-pressed', L.exT === 1); $('luex').hidden = L.look === 'ph'; $('lugh').hidden = L.look !== '3d'; $('lugh').setAttribute('aria-pressed', !!L.gh); $('lutag').hidden = L.look !== '3d' || !L.tag; $('luhint').hidden = L.look !== '3d' || !act(); $('lutip').hidden = L.look !== '3d' || L.used;
    const eq = L.look === 'eq'; $('luq').hidden = !eq; $('luv').hidden = eq;
    if (eq) {
      const pl = `<button id="lupl" class="ib" aria-label="${QS.play ? '멈춤' : '재생'}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${QS.play ? 'M7 5v10M13 5v10' : 'M7 4.5v11l8.5-5.5z'}"/></svg></button>`;
      $('luop').hidden = false; $('luex').hidden = true; $('luop').innerHTML = pl + `<label for="lurg">시간</label><input id="lurg" type="range" min="0" max="1" step=".001"><output id="luov"></output>`;
      $('luq').innerHTML = `<p><b>${p.name}</b><span id="qa"></span></p><p><b>SAPER WALL ${QS.q.g.pair}</b><span id="qb"></span></p>${QS.mag > 1 ? '<em>움직임 10배</em>' : ''}`;
      $('lup').innerHTML = `<div class="luh"><h2>${jo(p.name, '과', '와')} ${QS.q.g.pair}</h2><p>같은 지진에서 움직임 비교</p></div>` + qPanel(p); photo(); qHud(); return;
    }
    const mv = M.move || M.door, has = mv || M.level; $('luop').hidden = !has || (L.look === 'ph' && (!ph || !ph.n || L.view !== 'all'));
    $('luop').innerHTML = has ? (mv ? `<button id="lupl" class="ib" aria-label="${L.play ? '멈춤' : '재생'}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${L.play ? 'M7 5v10M13 5v10' : 'M7 4.5v11l8.5-5.5z'}"/></svg></button>` : '') + `<label for="lurg">${M.level ? '바닥 높이 차' : M.moveName}</label><input id="lurg" type="range" min="${M.level ? -M.level : 0}" max="${M.level || 1}" step="${M.level ? 1 : .005}"><output id="luov"></output>` : '';
    $('lup').innerHTML = `<div class="luh"><h2>${p.name}</h2><p>${p.ko}</p><p class="s">비앤씨 자료실 ${p.dw}</p></div>` + (L.look === '3d' && how() ? `<div class="lus how"><p>작동 방식</p><p>${how()}</p></div>` : '') + (L.look === 'ph' ? (XV[L.view] ? `<p class="s">${XV[L.view][1](p.id)} 3D에서 사양을 바꿔 가며 볼 수 있습니다.</p>` : p.opt.length ? `<p class="s">실사는 기본 사양(${p.opt.filter(q => !'uc'.includes(q[0])).map(q => q[2].find(v => v[0] === q[3])[1]).join(', ')})으로 찍었습니다. 다른 사양은 3D에서 볼 수 있습니다.</p>` : '') : p.opt.map(q => `<div class="luo"><p>${q[1]}</p><div class="seg">${q[2].map(v => `<button data-lo="${q[0]}" data-v="${v[0]}" aria-pressed="${o[q[0]] === v[0]}">${v[1]}</button>`).join('')}</div></div>`).join(''))
      + (L.look === '3d' && M.parts.some(q => q.mat === 'skin') ? `<div class="luo"><p>마감 색상: ${FIN[fin[p.id] || 0][0]}</p><div class="lufin">${FIN.map((c, i) => `<button data-lf="${i}" aria-label="${c[0]}" title="${c[0]}" aria-pressed="${i === (fin[p.id] || 0)}" style="--c:${c[2] ? `linear-gradient(100deg,${c[2][0]},${c[2][1]} 45%,${c[1]} 60%,${c[2][0]})` : c[1]}"></button>`).join('')}</div></div>` : '')
      + (L.look === 'ph' ? '' : `<div class="lus"><p>조립 순서</p><ol>${M.steps.map((s, i) => `<li><button data-ls="${i}" aria-pressed="${i === L.step}"><i>${i + 1}</i><span><b>${s[0]}</b>${i === L.step ? `<small>${s[1]}</small>` : ''}</span></button></li>`).join('')}</ol>${L.step >= 0 ? '<button class="btn" data-ls="-1">완성 상태로</button>' : ''}</div>`)
      + `<dl>${(L.look === 'ph' ? shotSpec(p) : M.spec).map(s => `<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join('')}</dl><p class="s">치수가 적힌 값은 도면 그대로이고, 치수가 없는 곡면과 조립 순서는 도면 그림에서 옮긴 것입니다.</p>`;
    op(); photo(); hint();
  };
  /* 누르면 움직이는 것: 문, 무빙월·글라스월 패널, 폴딩도어 문짝 */
  const act = () => L.M && (L.M.door || L.M.move);
  const verb = () => { const o = L.play ? L.dir > 0 : L.t > .5; return L.M.door || L.M.moveName === '접기' ? (L.M.door ? (o ? '닫기' : '열기') : o ? '펴기' : '접기') : o ? '벽 세우기' : '격납하기'; };
  const hint = () => { const h = $('luhint'); if (L.look !== '3d' || !act()) { h.hidden = true; return; } h.hidden = false; const s = `${L.M.door ? '문' : L.M.moveName === '접기' ? '문짝' : '패널'}을 눌러 ${verb()}`; if (h.textContent !== s) h.textContent = s; };
  const toggle = () => { if (!act()) return; L.step = -1; L.exT = 0; L.sel = null; if (L.view === 'jt') { L.view = 'all'; recut(); frameTo(); } if (L.play) L.dir *= -1; else L.dir = L.t >= .5 ? -1 : 1; L.play = true; if (calm) { L.t = L.dir > 0 ? 1 : 0; L.play = false; } tag(); ui(); L.dirty = true; };
  const how = () => { const M = L.M, o = opts[L.o.pr], id = L.o.pr; if (!M) return ''; if (M.door) return M.door.kind === 'slide' ? '모터가 벨트를 돌리면 행거에 매달린 문짝이 레일을 타고 옆 칸 앞으로 지나갑니다. 바닥의 이탈 방지기가 문짝 아래를 잡아 줍니다. 레일과 모터는 투시를 켜면 보입니다.' : M.parts.some(q => q.id === 'pat') ? '프레임 없이 유리끼리 맞닿습니다. 힌지 쪽 모서리를 위아래 물림쇠가 물고, 바닥에 묻은 힌지를 축으로 돕니다. 문 위 유리는 꺾인 팔이 옆 유리에 잡아 줍니다.' : '손잡이를 내리면 열리고, 경첩 세 개를 축으로 앞쪽으로 돕니다. 닫으면 문틀 고무에 닿아 멈춥니다.';
    if (id === 'mw') return '먼저 위아래 씰이 들어가 바닥과 천장에서 떨어집니다. 그다음 패널마다 달린 트롤리 두 개로 레일을 따라 움직입니다. ' + ({ R: '분기 레일에서 90° 돌아 옆으로 쌓입니다.', G: '90° 돈 뒤 건물 기둥을 비켜 내려가 옆으로 쌓입니다.', P: '돌지 않고 분기 레일 둘을 따라 앞으로 쌓입니다.' })[o.s || 'R'];
    if (id === 'gw') return '바닥 고정 볼트를 올린 뒤, 유리 패널이 러너 두 개로 레일을 따라 움직이고 분기 레일에서 90° 돌아 쌓입니다.'; if (id === 'fd') return '문짝끼리 경첩으로 이어져 있고, 위 레일의 러너가 문짝을 끌며 병풍처럼 접힙니다.'; if (M.level) return '바닥이 기울어도 하부 레벨러의 높이를 돌려 맞추면 벽은 수평으로 섭니다. 아래 슬라이더로 바닥을 기울여 보세요.'; if (id === 'air') return '더러운 공기를 아래로 빨아들여 필터를 거친 뒤 천장 디퓨저로 내보냅니다.'; return ''; };
  /* 부품 이름표 */
  const tag = (q, x, y) => { L.tag = q || null; const t = $('lutag'); if (!t) return; if (!q) { t.hidden = true; return; } const s = L.M.steps.find(s => s[2].includes(q.id)); t.innerHTML = `<b>${q.name || ''}</b>${s ? `<span>${s[1]}</span>` : ''}`; t.hidden = false; const W = L.W, w = Math.min(280, W - 24); t.style.width = 'max-content'; t.style.maxWidth = w + 'px'; const b = t.getBoundingClientRect(); t.style.left = Math.max(12, Math.min(W - b.width - 12, x - b.width / 2)) + 'px'; t.style.top = Math.max(52, y - b.height - 18) + 'px'; };
  const press = (x, y) => { L.used = true; $('lutip').hidden = true; const h = R3.hit(L.parts, x, y), b = st.getBoundingClientRect(); if (!h) { L.sel = null; tag(); L.dirty = true; return; } const q = h.p.q, mov = act() && (L.M.door ? q.dr : q.p != null); if (mov && L.step < 0 && L.exT < .5 && !(L.gh && !h.p.gh)) { toggle(); return; } const key = q.id + '|' + q.name; if (L.sel === key) { L.sel = null; tag(); } else { L.sel = key; tag(q, x - b.left, y - b.top); } L.dirty = true; };
  const reset = () => { L.step = -1; L.exT = L.ex = 0; L.t = 0; L.lvv = 0; L.play = false; L.view = 'all'; L.z = 1; L.th = -.5; L.ph = .16; };
  const pick = id => { L.o.pr = id; reset(); build(); if (L.look === 'ph' && !LPH[id]) L.look = '3d'; if (L.look === 'eq') qBuild(); ui(); frameTo(true); $('lup').scrollTop = 0; const b = $('lul').querySelector('[aria-pressed=true]'); if (b) { const l = $('lul'); l.scrollLeft = b.offsetLeft - l.offsetLeft - (l.clientWidth - b.offsetWidth) / 2; l.scrollTop = b.offsetTop - l.offsetTop - l.clientHeight / 2; } };
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset, foc = Object.entries(d).map(([a, v]) => `[data-${a}="${v}"]`).join('') || (b.id ? '#' + b.id : '');
    if (b.id === 'lux') { close(); return; } if (d.lp) pick(d.lp); else if (d.ql) { QS.lv = +d.ql; qBuild(); ui(); } else if (d.qd) { QS.dir = +d.qd; qBuild(); ui(); } else if (d.qm) { QS.mag = +d.qm; ui(); L.dirty = true; } else if (L.look === 'eq' && b.id === 'lupl') { if (!QS.R) return; QS.play = !QS.play; if (QS.play && QS.t >= (QS.R[0].nr - 3) * QS.R[0].fdt) QS.t = 0; ui(); }
    else if (d.ll) { L.look = d.ll; L.play = false; QS.play = false; L.z = 1; if (L.look === 'eq') qBuild(); else size(); if (L.look === 'ph') { L.step = -1; if (L.view !== 'all') L.view = 'low'; } else if (XV[L.view]) L.view = 'all'; if (L.look === '3d') recut(); ui(); L.dirty = true; frameTo(true); }
    else if (d.lv) { L.view = d.lv; L.z = 1; L.sel = null; tag(); if (d.lv === 'jt') { L.t = 0; L.play = false; } if (d.lv === 'hw' && L.M.door.kind === 'slide' && !L.gh) { L.gh = true; R3.ghost(L.parts, true); } recut(); ui(); frameTo(); } else if (d.lo) { const o = P0(L.o.pr).opt.find(q => q[0] === d.lo), v = o[2].find(v => String(v[0]) === d.v)[0]; const p = P0(L.o.pr), q = opts[p.id]; q[d.lo] = v; p.fix && p.fix(q, d.lo); L.t = 0; L.lvv = 0; L.play = false; if (L.view !== 'all' && !(d.lo === 'u' && L.view === 'dr' && v)) L.view = 'all'; build(); if (L.step >= L.M.steps.length) L.step = -1; ui(); frameTo(); }
    else if (d.ls) { L.sel = null; tag(); L.step = +d.ls === L.step ? -1 : +d.ls; L.an = 0; L.exT = 0; L.t = 0; ui(); L.dirty = true; } else if (b.id === 'luex') { L.sel = null; tag(); L.exT = L.exT ? 0 : 1; L.step = -1; L.t = 0; L.view = 'all'; recut(); ui(); frameTo(); }
    else if (b.id === 'lugh') { L.gh = !L.gh; R3.ghost(L.parts, L.gh); L.sel = null; tag(); ui(); } else if (b.id === 'luhint') toggle(); else if (d.lf) { fin[L.o.pr] = +d.lf; R3.finish(FIN[+d.lf]); ui(); }
    else if (b.id === 'lupl') { if (L.look === '3d' && !L.play) toggle(); else { L.play = !L.play; if (L.play) L.dir = L.t >= 1 ? -1 : 1; ui(); } }
    if (foc && !document.contains(document.activeElement) || document.activeElement === document.body) { const n = root.querySelector(foc); n && n.focus({ preventScroll: true }); }
  });
  root.addEventListener('input', e => { if (e.target.id !== 'lurg') return; if (L.look === 'eq') { if (!QS.R) return; const w = QS.play; QS.play = false; QS.t = +e.target.value * (QS.R[0].nr - 2) * QS.R[0].fdt; if (w) $('lupl').innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5v11l8.5-5.5z"/></svg>', $('lupl').setAttribute('aria-label', '재생'); L.dirty = true; return; } L.play = false; L.step = -1; L.exT = 0; if (L.M.level) L.lvv = +e.target.value; else L.t = +e.target.value; op(); L.dirty = true; });
  /* 끌기 회전, 두 손가락이나 오른쪽 단추로 이동, 바퀴와 벌리기로 확대. 거의 움직이지 않고 떼면 누른 것으로 본다 */
  const pt = new Map(); let pd = 0, pm = null, dn = null; const zoom = (f, x, y) => { const z0 = L.z; L.z = Math.max(.45, Math.min(40, L.z * f)); if (x != null && L.look === '3d') { const b = st.getBoundingClientRect(), s = L.size * (1 / z0 - 1 / L.z), u = ((x - b.left) / b.width - .5) * b.width / b.height, v = .5 - (y - b.top) / b.height; shift(u * s, v * s); } L.goal = null; L.dirty = true; };
  const shift = (a, b) => { const th = L.th, ph = L.ph; L.tg.add(new T.Vector3(a * Math.cos(th) - b * Math.sin(th) * Math.sin(ph), b * Math.cos(ph), -a * Math.sin(th) - b * Math.cos(th) * Math.sin(ph))); };
  for (const el of [r.domElement, R3.el]) {
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; pm = null; dn = pt.size === 1 && e.button === 0 ? [e.clientX, e.clientY, performance.now()] : null; L.goal = null; });
    el.addEventListener('pointermove', e => {
      const q = pt.get(e.pointerId); if (!q) { if (el === R3.el && e.pointerType === 'mouse' && !L.play) { const h = R3.hit(L.parts || [], e.clientX, e.clientY), a = h && act() && (L.M.door ? h.p.q.dr : h.p.q.p != null); el.style.cursor = a ? 'pointer' : h ? 'help' : ''; } return; }
      const dx = e.clientX - q[0], dy = e.clientY - q[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); if (dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) { dn = null; L.used = true; $('lutip').hidden = true; if (L.tag) { tag(); L.sel = null; } } if (dn) return;
      const eq = L.look === 'eq', s = L.size / L.z / L.Hh;
      if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pd) zoom(d / pd, ...m); if (pm && !eq) shift(-(m[0] - pm[0]) * s, (m[1] - pm[1]) * s); pd = d; pm = m; }
      else if (!eq && (e.shiftKey || e.buttons & 6)) shift(-dx * s, dy * s);
      else { const o = eq ? QS : L; o.th -= dx * .006; o.ph = eq ? Math.max(-.2, Math.min(1.2, o.ph + dy * .005)) : Math.max(-1.3, Math.min(1.5, o.ph + dy * .005)); }
      L.dirty = true;
    });
    const up = e => { pt.delete(e.pointerId); pd = 0; pm = null; if (e.type === 'pointerup' && dn && performance.now() - dn[2] < 600 && el === R3.el) press(e.clientX, e.clientY); dn = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('wheel', e => { e.preventDefault(); if (L.tag) { tag(); L.sel = null; } zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .006 : .0014)), e.clientX, e.clientY); }, { passive: false });
    el.addEventListener('keydown', e => { const a = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key]; if (a) { const o = L.look === 'eq' ? QS : L; o.th += a[0]; o.ph = Math.max(-1.2, Math.min(1.4, o.ph + a[1])); L.goal = null; L.dirty = true; } else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(.8); else if ((e.key === 'Enter' || e.key === ' ') && el === R3.el) toggle(); else return; e.preventDefault(); });
  }
  new ResizeObserver(() => { if (L.on) { size(); frameTo(true); } }).observe(st);
  let back = null; const close = () => { L.on = false; root.hidden = true; document.documentElement.style.overflow = ''; document.querySelector('main').inert = false; back && back.focus(); if (A) A.dirty = true; };
  root.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  return Object.assign(L, { QS, R3, press, toggle, open: (b, id) => { back = b; root.hidden = false; document.querySelector('main').inert = true; document.documentElement.style.overflow = 'hidden'; L.on = true; size(); if (id || !L.M) pick(id || 'sgp'); else { ui(); frameTo(true); } last = performance.now(); requestAnimationFrame(loop); $('lux').focus({ preventScroll: true }); }, pick, ui, frameTo });
};
