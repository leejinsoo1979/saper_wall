/* ---- 360° 둘러보기: 블렌더로 찍은 등장방형 사진 안에 서서 끄는 만큼만 돌아본다. 자리는 둘(정면, 벽 가까이) ---- */
const makePano = (T, api) => {
  const root = $('tour'), st = $('trst'), SP0 = { A: { p: [-.10, -3.30, 1.5], t: '정면' }, B: { p: [.25, -1.30, 1.5], t: '벽 가까이' } };
  /* 제품 목록: 이름, 유리인지, 벽 왼쪽 끝과 패널 폭(m), 강판 앞면의 위치, 자리 */
  const SAPER = Object.keys(P).map(id => ({ id, t: id, glass: P[id].glass, x0: -1.8, W: .9, y: -.05, sp: SP0 }));
  const AIR = { A: { p: [-.10, -2.10, 1.5], t: '정면' }, B: { p: [.10, -.95, 1.4], t: '벽 가까이' } };
  const OTHER = LU.LIST.filter(p => P360.includes(p.id)).map(p => { const m = p.make(Object.fromEntries(p.opt.map(o => [o[0], o[3]]))); return { id: p.id, t: p.name, glass: /^(gw|fd|a80|a35)$/.test(p.id), x0: -m.L / 2000, W: (m.W || m.L) / 1000, y: -m.T / 2000, sp: p.id === 'air' ? AIR : SP0, fin: { lsp: 5, prem: 7, mw: 8, clip: 1, plus: 2 }[p.id] || 0 }; });
  let SET = SAPER, D = SAPER[0], SP = SP0;
  const r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.outputColorSpace = T.LinearSRGBColorSpace;
  const el = r.domElement; el.tabIndex = 0; el.setAttribute('role', 'application'); el.setAttribute('aria-label', '360도 실사. 방향키로 둘러보고 더하기와 빼기로 확대합니다'); st.prepend(el);
  const U = { t: { value: null }, m: { value: null }, g: { value: null }, hm: { value: 0 }, wd: { value: 0 }, c1: { value: new T.Vector3(1, 1, 1) }, c2: { value: new T.Vector3(1, 1, 1) }, R: { value: new T.Vector3(1, 0, 0) }, V: { value: new T.Vector3(0, 0, 1) }, F: { value: new T.Vector3(0, 1, 0) }, P: { value: new T.Vector3() }, w: { value: new T.Vector3(-1.8, .9, -.05) }, k: { value: new T.Vector2() } };
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, uniforms: U, vertexShader: 'out vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    /* 가운데가 벽 쪽(+y). 강판의 나무결은 시선이 벽면(w = 왼쪽 끝, 패널 폭, 앞면 y)과 만나는 곳의 좌표로 입힌다 */
    fragmentShader: 'precision highp float;in vec2 v;out vec4 o;uniform sampler2D t,m,g;uniform float hm,wd;uniform vec3 c1,c2,R,V,F,P,w;uniform vec2 k;void main(){vec3 d=normalize(F+R*v.x*k.x+V*v.y*k.y);vec2 u=vec2(.5+atan(d.x,d.y)/6.2831853,.5+asin(clamp(d.z,-1.,1.))/3.14159265);vec2 a=dFdx(u),b=dFdy(u);a.x-=floor(a.x+.5);b.x-=floor(b.x+.5);vec3 c=textureGrad(t,u,a,b).rgb;if(hm>.5){float s=textureGrad(m,u,a,b).r;float n=(w.z-P.y)/max(d.y,.001);vec2 h=vec2(P.x+n*d.x,P.z+n*d.z);vec2 e=vec2(h.x/1.2,h.y/2.7);vec2 ex=dFdx(e),ey=dFdy(e);float i=floor((h.x-w.x)/w.y);vec3 M=wd>.5?mix(c1,c2,textureGrad(g,e+vec2(i*.37,0.),ex,ey).r):c1;c=mix(c,c*M,s);}o=vec4(c,1.);}' }));
  q.frustumCulled = false; const sc = new T.Scene(), cam = new T.Camera(); sc.add(q);
  const L = { on: false, sp: 'A', yaw: 0, pit: -.04, fov: 60, tex: {}, dirty: false, job: 0 }, load = new T.TextureLoader();
  const tex = (n, col) => L.tex[n] || (L.tex[n] = new Promise((ok, no) => load.load('ph360/' + n + '.webp', x => { const mx = r.capabilities.maxTextureSize; if (x.image.width > mx) { const c = document.createElement('canvas'); c.width = mx; c.height = mx / 2; c.getContext('2d').drawImage(x.image, 0, 0, mx, mx / 2); x.image = c; } x.colorSpace = T.NoColorSpace; x.wrapS = T.RepeatWrapping; x.wrapT = T.ClampToEdgeWrapping; x.minFilter = T.LinearMipmapLinearFilter; x.anisotropy = col ? 8 : 1; ok(x); }, undefined, () => { delete L.tex[n]; no(Error(n)); })));
  const gr = load.load('tex/grain.webp', () => { L.dirty = true; }); gr.colorSpace = T.NoColorSpace; gr.wrapS = T.RepeatWrapping; gr.wrapT = T.MirroredRepeatWrapping; gr.anisotropy = 8; U.g.value = gr;
  const paint = () => { const f = FIN[L.fin], hx = h => { const c = new T.Color(); c.setStyle(h, T.LinearSRGBColorSpace); return c; }, w = hx(FIN[0][1]), v = (o, h) => { const c = hx(h); o.value.set(c.r / w.r, c.g / w.g, c.b / w.b); }; U.wd.value = f[2] ? 1 : 0; v(U.c1, f[2] ? f[2][0] : f[1]); v(U.c2, f[2] ? f[2][1] : f[1]); L.dirty = true; };
  const ui = () => {
    const g = D.glass, ps = $('trp').scrollLeft;
    $('trp').innerHTML = SET.filter(k => P360.includes(k.id)).map(k => `<button data-tp="${k.id}" aria-pressed="${k.id === L.pr}">${k.t}</button>`).join(''); $('trp').scrollLeft = ps; { const b = $('trp').querySelector('[aria-pressed=true]'), s = $('trp'); if (b && (b.offsetLeft < s.scrollLeft || b.offsetLeft + b.offsetWidth > s.scrollLeft + s.clientWidth)) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; }
    $('trw').setAttribute('d', `M-3.3 0H${D.x0}M${-D.x0} 0H${Math.max(-D.x0 + .5, 2.7)}`); $('trwp').setAttribute('d', `M${D.x0} 0H${-D.x0}`);
    $('trs').innerHTML = Object.entries(SP).map(([k, s]) => `<button data-ts="${k}" aria-pressed="${k === L.sp}">${s.t}</button>`).join('');
    $('trc').hidden = !!g; $('trc').innerHTML = g ? '' : FIN.map((c, i) => `<button data-tf="${i}" aria-label="${c[0]}" title="${c[0]}" aria-pressed="${i === L.fin}" style="--c:${c[2] ? `linear-gradient(100deg,${c[2][0]},${c[2][1]} 45%,${c[1]} 60%,${c[2][0]})` : c[1]}"></button>`).join('');
    const o = SP[L.sp === 'A' ? 'B' : 'A']; $('trh').innerHTML = `<i></i><span>${o.t}</span>`; $('trh').dataset.ts = L.sp === 'A' ? 'B' : 'A'; $('trh').setAttribute('aria-label', o.t + ' 자리로 옮기기');
  };
  const axes = () => { const y = L.yaw, p = L.pit, f = [Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)], R = [Math.cos(y), -Math.sin(y), 0], V = [-Math.sin(y) * Math.sin(p), -Math.cos(y) * Math.sin(p), Math.cos(p)]; return { f, R, V }; };
  const draw = () => {
    const { f, R, V } = axes(), ky = Math.tan(L.fov * Math.PI / 360), kx = ky * L.W / L.H; U.F.value.set(...f); U.R.value.set(...R); U.V.value.set(...V); U.k.value.set(kx, ky); r.render(sc, cam);
    /* 바닥의 이동 점. 발밑이라 화면 아래로 벗어나면 아래쪽에 붙여 둔다 */
    const a = SP[L.sp].p, b = SP[L.sp === 'A' ? 'B' : 'A'].p, d = [b[0] - a[0], b[1] - a[1], -a[2] + .01], dot = u => d[0] * u[0] + d[1] * u[1] + d[2] * u[2], z = dot(f), x = dot(R) / z / kx, y = Math.max(-1 + 330 / L.H, dot(V) / z / ky), h = $('trh'), on = U.t.value && z > .05 && Math.abs(x) < .95 && y < .92; h.style.visibility = on ? 'visible' : 'hidden'; if (on) h.style.transform = `translate(${((x + 1) / 2 * L.W).toFixed(1)}px,${((1 - y) / 2 * L.H).toFixed(1)}px) translate(-50%,-22px)`;
    $('trn').setAttribute('transform', `translate(${a[0]} ${-a[1]}) rotate(${(L.yaw * 180 / Math.PI).toFixed(1)})`); $('trna').setAttribute('cx', b[0]); $('trna').setAttribute('cy', -b[1]);
  };
  const size = () => { const b = st.getBoundingClientRect(); if (!b.width) return; L.W = b.width; L.H = b.height; r.setSize(L.W, L.H, false); L.dirty = true; };
  const loop = () => { if (!L.on) return; requestAnimationFrame(loop); if (L.dirty && L.W) { L.dirty = false; draw(); } };
  /* 사진 바꾸기: 화면을 옮기지 않고 서서히 바꾼다 */
  const show = async () => {
    const pr = L.pr; D = SET.find(q => q.id === pr); SP = D.sp; const id = pr + '_' + L.sp, job = ++L.job, d0 = D, g = D.glass, tm = setTimeout(() => job === L.job && msg('사진을 불러오는 중'), 200); ui();
    try {
      const [t, m] = await Promise.all([tex(id, 1), g ? null : tex(id + '_m')]); clearTimeout(tm); if (job !== L.job || !L.on) return; msg('');
      const old = U.t.value; if (old && !calm) { const c = $('trf'); c.width = el.width; c.height = el.height; draw(); c.getContext('2d').drawImage(el, 0, 0); c.style.transition = 'none'; c.style.opacity = 1; c.offsetWidth; c.style.transition = 'opacity .45s'; c.style.opacity = 0; }
      U.t.value = t; U.m.value = m; U.hm.value = g ? 0 : 1; U.P.value.set(...SP[L.sp].p); U.w.value.set(d0.x0, d0.W, d0.y); paint(); draw();
      for (const n of Object.keys(L.tex)) if (!n.startsWith(pr + '_')) { L.tex[n].then(x => x.dispose()); delete L.tex[n]; } // 다른 제품의 큰 사진은 비운다
      const o = pr + '_' + (L.sp === 'A' ? 'B' : 'A'); setTimeout(() => { if (L.on && job === L.job) { tex(o, 1).catch(() => {}); if (!g) tex(o + '_m').catch(() => {}); } }, 600);
    } catch (e) { clearTimeout(tm); if (job === L.job) msg('사진을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', 1); }
  };
  const msg = (s, e) => { $('trm').innerHTML = s ? `<p>${s}</p>${e ? '<button class="btn" id="trr">다시 시도</button>' : ''}` : ''; $('trm').hidden = !s; };
  const fov0 = () => (L.W < L.H ? 74 : 62) + (L.sp === 'B' ? 12 : 0);
  const spot = k => { if (k === L.sp) return; $('trt').hidden = true; L.sp = k; L.fov = fov0(); show(); }, zoom = f => { L.fov = Math.max(28, Math.min(88, L.fov * f)); L.dirty = true; }, home = () => { L.yaw = 0; L.pit = L.sp === 'A' ? -.04 : 0; L.fov = fov0(); L.dirty = true; };
  const turn = (dx, dy) => { const k = L.fov * Math.PI / 180 / L.H; L.yaw -= dx * k / Math.max(.4, Math.cos(L.pit)); L.pit = Math.max(-1.35, Math.min(1.35, L.pit + dy * k)); L.dirty = true; $('trt').hidden = true; };
  const pt = new Map(); let pd = 0;
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; });
  el.addEventListener('pointermove', e => { const o = pt.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) { const [a, b] = [...pt.values()], D = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoom(pd / D); pd = D; turn(dx / 2, dy / 2); } else turn(dx, dy); });
  const up = e => { pt.delete(e.pointerId); pd = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); return; } if (e.target !== el) return; const a = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] }[e.key]; if (a) turn(...a); else if (e.key === '+' || e.key === '=') zoom(.85); else if (e.key === '-') zoom(1.18); else return; e.preventDefault(); });
  let back = null, cb = null, keep = ['', false]; const fins = {}; const close = () => { L.on = false; L.job++; root.hidden = true; document.documentElement.style.overflow = keep[0]; document.querySelector('main').inert = keep[1]; $('lu').inert = false; for (const n of Object.keys(L.tex)) L.tex[n].then(x => x.dispose()); L.tex = {}; U.t.value = U.m.value = null; cb(L.pr, L.fin); back && back.focus({ preventScroll: true }); };
  root.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const d = b.dataset;
    if (b.id === 'trx') close(); else if (b.id === 'trr') show(); else if (b.id === 'tri') zoom(.8); else if (b.id === 'tro') zoom(1.25); else if (b.id === 'trn0') home(); else if (d.ts) { const h = b.id === 'trh'; spot(d.ts); if (!h) $('trs').querySelector(`[data-ts=${d.ts}]`).focus({ preventScroll: true }); }
    else if (d.tp && d.tp !== L.pr) { L.pr = d.tp; if (SET === OTHER) L.fin = fins[L.pr] ?? SET.find(q => q.id === L.pr).fin; show(); $('trp').querySelector(`[data-tp=${d.tp}]`).focus({ preventScroll: true }); } else if (d.tf) { L.fin = +d.tf; if (SET === OTHER) fins[L.pr] = L.fin; paint(); ui(); $('trc').querySelector(`[data-tf="${d.tf}"]`).focus({ preventScroll: true }); } });
  new ResizeObserver(() => { if (L.on) size(); }).observe(st);
  return Object.assign(L, { draw, turn, open: (b, id, done) => { back = b; cb = done || api.done; SET = id ? OTHER : SAPER; L.pr = id || api.S().prod; L.fin = id ? fins[id] ?? OTHER.find(q => q.id === id).fin : api.S().fin; keep = [document.documentElement.style.overflow, document.querySelector('main').inert]; $('lu').inert = !!id; root.hidden = false; document.querySelector('main').inert = true; document.documentElement.style.overflow = 'hidden'; L.on = true; L.sp = 'A'; size(); home(); $('trt').hidden = false; $('trz').hidden = !id && api.std(); $('trz').textContent = id ? '360° 사진은 기본 사양입니다.' : '360° 사진은 기본 크기(3.6 × 2.7 m) 벽입니다.'; show(); requestAnimationFrame(loop); el.focus({ preventScroll: true }); } });
};
