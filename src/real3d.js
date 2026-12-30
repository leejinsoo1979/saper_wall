/* ---- 전 제품 실시간 3D: 도면 부품에 실제 재질과 조명을 입혀 보여 준다. 끌어서 돌리고, 눌러서 작동시킨다 ---- */
const makeReal = (T, X, st) => {
  const { EffectComposer, RenderPass, GTAOPass, OutputPass } = X, k = .001, phone = Math.min(innerWidth, innerHeight) < 600, FOV = 28, tn = Math.tan(FOV / 2 * Math.PI / 180);
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); let pr = Math.min(phone ? 1.75 : 2, devicePixelRatio || 1); r.setPixelRatio(pr); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  const el = r.domElement; el.tabIndex = 0; el.setAttribute('role', 'application'); el.setAttribute('aria-label', '제품 3D. 방향키로 돌리고, 더하기와 빼기로 확대하고, 엔터로 작동시킵니다'); st.prepend(el);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .01, 80), BG = new T.Color('#dfe3e8'); sc.background = BG; sc.fog = new T.Fog(BG, 14, 30);
  /* 빛: 큰 확산판이 있는 촬영실 반사와, 위에서 비추는 주광 */
  { const e = new T.Scene(); e.add(new T.Mesh(new T.BoxGeometry(16, 10, 16), new T.MeshBasicMaterial({ color: new T.Color(.30, .31, .33), side: T.BackSide })));
    const c = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * .985), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    for (const z of [-5, -1.6, 1.8, 5.2]) c(13, 1.1, 0, 4.7, z, 6.2); c(2, 6.4, -7.4, .4, 2.6, 5); c(1.4, 6.4, 7.4, .4, 1.2, 3.6); c(1.2, 5, -2.4, .6, 7.5, 2.6); c(.8, 5, 3.4, .6, 7.5, 1.6); c(16, 16, 0, -4.8, 0, .24); c(3, 5, 5, 1, -7, 2.4); c(1.2, 5, -4, 1, -7, 1.8);
    const pm = new T.PMREMGenerator(r); sc.environment = pm.fromScene(e, .012).texture; pm.dispose(); sc.environmentIntensity = .72; }
  const key = new T.DirectionalLight(new T.Color(1, .985, .96), 2.1); key.castShadow = true; key.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); key.shadow.radius = 5; key.shadow.normalBias = .004; key.shadow.bias = -.0003; sc.add(key, key.target);
  const D = { dirty: true }, tl = new T.TextureLoader(), tx = (n, size, srgb) => { const t = tl.load('tex/' + n + '.jpg', () => { D.dirty = true; }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / size, 1 / size); t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; }, nv = v => new T.Vector2(v, v);
  const S = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .5, metalness: 0, ...o }), galv = z => ({ map: tx('t_galv', z, 1), roughnessMap: tx('t_galvr', z), metalness: 1, roughness: .85 });
  const mat = {
    alu: S('#d9dcdf', { metalness: 1, roughness: .34 }), steel: S('#e4e5e5', galv(.16)), char: S('#34373b', { roughness: .46 }),
    skin: new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: .36, clearcoat: .35, clearcoatRoughness: .25, normalMap: tx('t_skinn', 1.25), normalScale: nv(.2) }),
    gyp: S('#ffffff', { map: tx('t_board', .5, 1), roughness: .96 }), wool: S('#ffe58c', { map: tx('t_wool', .15, 1), roughness: 1 }), mineral: S('#c4b189', { roughness: 1 }),
    glass: new T.MeshPhysicalMaterial({ color: '#dff0ec', roughness: .03, metalness: 0, transparent: true, opacity: .07, depthWrite: false, envMapIntensity: 1.25, specularIntensity: 1 }), edge: S('#4f9c87', { roughness: .15, transparent: true, opacity: .8 }),
    rubber: S('#17181a', { roughness: .78 }), pvc: S('#25282b', { roughness: .55 }), bolt: S('#c9cdd1', { metalness: 1, roughness: .26 }), conc: S('#aaa69f', { map: tx('t_wall', 1.6, 1), roughness: .95 }),
    poly: S('#e6f4f3', { roughness: .2, transparent: true, opacity: .45, depthWrite: false }), nylon: S('#3d434a', { roughness: .45 }), red: S('#c9281d', { roughness: .4 }), green: S('#2f8f4c', { roughness: .6 }), duct: S('#cdd2d6', { metalness: .9, roughness: .38 }), abs: S('#e9eaeb', { roughness: .45 }), lcd: S('#0d2733', { emissive: '#3fa9d6', emissiveIntensity: 1.1 }),
  };
  /* 유리: 비치는 빛은 옅게 두고, 반사는 옅어지지 않게 */
  mat.glass.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float sr = clamp(max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b)), 0., .9); float ga = clamp(diffuseColor.a + sr, 0., 1.); outgoingLight = (totalDiffuse * diffuseColor.a + totalSpecular) / max(ga, .001); diffuseColor.a = ga;\n#include <opaque_fragment>'); };
  const ghost = {}; for (const n of Object.keys(mat)) { const g = ghost[n] = mat[n].clone(); g.transparent = true; g.opacity = n === 'glass' ? .07 : .10; g.depthWrite = false; }
  /* 나무결과 단색 마감 */
  const WT = {}; let GI = null, want = null; const finish = f => { want = f; for (const s of [mat.skin, ghost.skin]) { if (!f[2]) { s.color.set(f[1]); if (s.map) { s.map = null; s.needsUpdate = true; } } } if (f[2]) { const go = () => { if (want !== f) return; let t = WT[f[0]]; if (!t) { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'); x.drawImage(GI, 0, 0, 512, 1024); const d = x.getImageData(0, 0, 512, 1024), h = v => [1, 3, 5].map(i => parseInt(v.substr(i, 2), 16)), a = h(f[2][0]), b = h(f[2][1]); for (let i = 0; i < d.data.length; i += 4) { const q = d.data[i] / 255; for (let j = 0; j < 3; j++) d.data[i + j] = a[j] + (b[j] - a[j]) * q; } x.putImageData(d, 0, 0); t = WT[f[0]] = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.wrapT = T.MirroredRepeatWrapping; t.repeat.set(1 / 1.2, 1 / 2.7); t.anisotropy = 8; } for (const s of [mat.skin, ghost.skin]) { s.color.set('#ffffff'); s.map = t; s.needsUpdate = true; } D.dirty = true; }; if (GI) go(); else { const m = new Image(); m.onload = () => { GI = m; go(); }; m.src = 'tex/grain.webp'; } } D.dirty = true; };
  /* 방: 카메라를 등진 면만 그려, 어느 쪽에서 봐도 앞을 가리지 않는다 */
  const fm = S('#c3c4c4', { map: tx('t_floor', 2.6, 1), roughnessMap: tx('t_floorr', 2.6), roughness: .8, envMapIntensity: .8 }), wm = S('#c9cbcc', { map: tx('t_wall', 2.4, 1), roughness: .96 }), sm = S('#8e9296', { roughness: .6 }), wuv = (w, h) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h); return g; };
  const floor = new T.Mesh(wuv(60, 60).rotateX(-Math.PI / 2), fm); floor.position.y = -.0008; floor.receiveShadow = true; sc.add(floor);
  const room = new T.Group(); sc.add(room); let rk = '';
  D.room = b => { const x0 = b[0] * k - 2.6, x1 = b[1] * k + 2.6, z0 = b[2] * k - 2.3, z1 = b[3] * k + 2.6, h = Math.max(3.3, b[4] * k + .35), s = [x0, x1, z0, z1, h].join(); if (s === rk) return; rk = s; for (const o of room.children) o.geometry.dispose(); room.clear();
    const w = x1 - x0, d = z1 - z0, put = (l, x, z, ry) => { for (const [hh, m, o] of [[h, wm, 0], [.08, sm, .008]]) { const p = new T.Mesh(wuv(l, hh), m); p.position.set(x + Math.sin(ry) * o, hh / 2 - .001, z + Math.cos(ry) * o); p.rotation.y = ry; p.receiveShadow = true; room.add(p); } }; put(w, (x0 + x1) / 2, z0, 0); put(w, (x0 + x1) / 2, z1, Math.PI); put(d, x0, (z0 + z1) / 2, Math.PI / 2); put(d, x1, (z0 + z1) / 2, -Math.PI / 2); };

  /* 도면 부품 → 삼각형. 모서리가 완만한 곳은 매끈하게, 꺾인 곳은 각지게 */
  const tri = (geos) => {
    let n = 0; const G = geos.map(g => g.index ? g.toNonIndexed() : g); for (const g of G) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0; const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e = new T.Vector3(), f = new T.Vector3();
    for (const g of G) {
      const p = g.attributes.position, q = g.attributes.normal, m = p.count, o0 = o, fn = [], map = new Map();
      for (let i = 0; i < m; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); e.subVectors(b, a); f.subVectors(c, a); e.cross(f); f.fromBufferAttribute(q, i); const fl = e.dot(f) < 0, V = fl ? [a, c, b] : [a, b, c]; if (fl) e.negate(); const ar = e.length() || 1; for (let j = 0; j < 3; j++) { P[(o + j) * 3] = V[j].x; P[(o + j) * 3 + 1] = V[j].y; P[(o + j) * 3 + 2] = V[j].z; const h = Math.round(V[j].x * 2e4) + ',' + Math.round(V[j].y * 2e4) + ',' + Math.round(V[j].z * 2e4); (map.get(h) || map.set(h, []).get(h)).push(fn.length); } fn.push([e.x, e.y, e.z, ar]); o += 3; }
      const keyOf = i => Math.round(P[i * 3] * 2e4) + ',' + Math.round(P[i * 3 + 1] * 2e4) + ',' + Math.round(P[i * 3 + 2] * 2e4);
      for (let i = o0; i < o; i++) { const t = fn[(i - o0) / 3 | 0]; let x = 0, y = 0, z = 0; for (const j of map.get(keyOf(i))) { const s = fn[j]; if ((s[0] * t[0] + s[1] * t[1] + s[2] * t[2]) > .78 * s[3] * t[3]) { x += s[0]; y += s[1]; z += s[2]; } } const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; const X1 = Math.abs(t[0]), Y1 = Math.abs(t[1]), Z1 = Math.abs(t[2]), px = P[i * 3], py = P[i * 3 + 1], pz = P[i * 3 + 2]; if (Y1 >= X1 && Y1 >= Z1) { U[i * 2] = px; U[i * 2 + 1] = pz; } else if (X1 >= Z1) { U[i * 2] = pz; U[i * 2 + 1] = py; } else { U[i * 2] = px; U[i * 2 + 1] = py; } }
      g.dispose();
    }
    return { P, N, U };
  };
  const geo = ({ P, N, U }) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); return g; };
  /* 유리는 넓은 두 면만 투명하게, 옆면은 초록빛 단면으로 */
  const splitGlass = t => { const n = t.P.length / 9, ax = [0, 0, 0]; for (let i = 0; i < n; i++) { const j = i * 9, u = [t.P[j + 3] - t.P[j], t.P[j + 4] - t.P[j + 1], t.P[j + 5] - t.P[j + 2]], v = [t.P[j + 6] - t.P[j], t.P[j + 7] - t.P[j + 1], t.P[j + 8] - t.P[j + 2]]; ax[0] += Math.abs(u[1] * v[2] - u[2] * v[1]); ax[1] += Math.abs(u[2] * v[0] - u[0] * v[2]); ax[2] += Math.abs(u[0] * v[1] - u[1] * v[0]); } const m = ax.indexOf(Math.max(...ax)), out = [[], []]; for (let i = 0; i < n; i++) out[Math.abs(t.N[i * 9 + m]) > .7 ? 0 : 1].push(i); return out.map(l => { const P = new Float32Array(l.length * 9), N = new Float32Array(l.length * 9), U = new Float32Array(l.length * 6); l.forEach((i, j) => { P.set(t.P.subarray(i * 9, i * 9 + 9), j * 9); N.set(t.N.subarray(i * 9, i * 9 + 9), j * 9); U.set(t.U.subarray(i * 6, i * 6 + 6), j * 6); }); return { P, N, U }; }); };
  const GH = /^(opc|skin|stl|gyp|wool|core|dcore|cap|pcap|gfr|leaf|rail|cov|outer|skirt|mold|post|dfr|side|lf|fr|duct|case|frame|bead)$/;
  const mk = (t, name, q) => { const m = new T.Mesh(geo(t), mat[name]); m.userData.n = name; m.castShadow = name !== 'glass' && name !== 'edge' && name !== 'poly'; m.receiveShadow = name !== 'glass'; m.renderOrder = name === 'glass' ? 5 : 0; return m; };
  D.mesh = (qs, geoOf) => { const q = qs[0], t = tri(qs.flatMap(w => geoOf(w))); if (q.mat === 'glass') { const [a, b] = splitGlass(t); return [mk(a, 'glass', q), mk(b, 'edge', q)].filter(m => m.geometry.attributes.position.count); } return [mk(t, mat[q.mat] ? q.mat : 'abs', q)]; };
  D.isGhost = id => GH.test(id);
  D.ghost = (parts, on) => { for (const p of parts) { const g = on && GH.test(p.q.id); p.gh = g; for (const m of p.ms) { m.material = (g ? ghost : mat)[m.userData.n]; m.castShadow = !g && !/glass|edge|poly/.test(m.userData.n); m.renderOrder = g ? 6 : m.userData.n === 'glass' ? 5 : 0; } } D.dirty = true; };
  /* 고른 부품: 파란 막을 덧씌운다 */
  const hlM = new T.MeshBasicMaterial({ color: '#2f6bff', transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false, fog: false });
  D.mark = (p, on) => { if (on && !p.hl) { p.hl = p.ms.map(m => { const h = new T.Mesh(m.geometry, hlM); h.renderOrder = 8; h.raycast = () => {}; p.inn.add(h); return h; }); } if (p.hl) for (const h of p.hl) h.visible = !!on; };

  let comp = null, gt = null; const mkComp = () => { if (comp) comp.dispose(); const t = new T.WebGLRenderTarget(D.W * pr, D.H * pr, { type: T.HalfFloatType, samples: phone ? 2 : 4 }); comp = new EffectComposer(r, t); comp.setPixelRatio(pr); comp.setSize(D.W, D.H); comp.addPass(new RenderPass(sc, cam)); gt = new GTAOPass(sc, cam, D.W, D.H); gt.output = GTAOPass.OUTPUT.Default; gt.blendIntensity = 1; gt.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, radiusExponent: 1, rings: 2, samples: phone ? 8 : 16 }); gt.overrideVisibility = function () { const c = this._visibilityCache; this.scene.traverse(o => { c.set(o, o.visible); if (o.isPoints || o.isLine || (o.isMesh && o.material.transparent)) o.visible = false; }); }; comp.addPass(gt); comp.addPass(new OutputPass()); };
  D.size = () => { const b = st.getBoundingClientRect(); if (!b.width) return; D.W = b.width; D.H = b.height; r.setPixelRatio(pr); r.setSize(D.W, D.H, false); cam.aspect = D.W / D.H; mkComp(); D.dirty = true; };
  /* 화면 맞춤: 점들이 위·아래·옆 여백(px) 안에 들어오는 거리와 가운데 */
  D.fit = (P, th, ph, [pt, pb, ps]) => {
    const d = new T.Vector3(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)), R = new T.Vector3(Math.cos(th), 0, -Math.sin(th)), U = new T.Vector3().crossVectors(d, R), tg = new T.Vector3(), v = new T.Vector3(), a = D.W / D.H; for (const p of P) tg.add(v.set(...p)); tg.divideScalar(P.length); let s = 5;
    const T1 = 1 - 2 * pt / D.H, B1 = -1 + 2 * pb / D.H, X1 = 1 - 2 * ps / D.W;
    for (let i = 0; i < 24; i++) { const di = s / 2 / tn, m = [9, -9, 9, -9]; for (const p of P) { v.set(...p).sub(tg); const z = Math.max(.2, di - v.dot(d)) * tn, x = v.dot(R) / z / a, y = v.dot(U) / z; m[0] = Math.min(m[0], x); m[1] = Math.max(m[1], x); m[2] = Math.min(m[2], y); m[3] = Math.max(m[3], y); } tg.addScaledVector(R, (m[0] + m[1]) / 2 * a * s / 2).addScaledVector(U, ((m[2] + m[3]) / 2 - (T1 + B1) / 2) * s / 2); s *= Math.max((m[1] - m[0]) / 2 / X1, (m[3] - m[2]) / (T1 - B1)); }
    return { tg, s };
  };
  let slow = 0, lv = 0, t0 = 0;
  D.draw = (L, M) => {
    if (!comp) D.size(); const s = L.size / L.z, dist = s / 2 / tn, d = new T.Vector3(Math.sin(L.th) * Math.cos(L.ph), Math.sin(L.ph), Math.cos(L.th) * Math.cos(L.ph)); cam.position.copy(L.tg).addScaledVector(d, dist); cam.up.set(0, 1, 0); cam.lookAt(L.tg); cam.near = Math.max(.004, dist * .02); cam.far = dist + 60; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    sc.fog.near = dist + 9; sc.fog.far = dist + 26; floor.visible = cam.position.y > 0; room.visible = floor.visible;
    const c = new T.Vector3(M.L / 2 * k, M.H / 2 * k, .3), R = Math.max(M.L, M.H) * k * .75 + .9; key.position.copy(c).add(new T.Vector3(-2.6, 5.2, 4.6)); key.target.position.copy(c); const q = key.shadow.camera; if (q.right !== R) { q.left = -R; q.right = R; q.top = R; q.bottom = -R; q.near = .5; q.far = 16; q.updateProjectionMatrix(); } r.shadowMap.needsUpdate = true;
    if (lv < 2) { gt.updateGtaoMaterial({ radius: Math.min(.32, Math.max(.012, s * .075)), distanceExponent: 1.4, thickness: 1, scale: 1.15, samples: phone || lv ? 8 : 14, distanceFallOff: 1, screenSpaceRadius: false }); comp.render(); } else r.render(sc, cam);
    /* 느린 기기에서는 차례로 가볍게 */
    const t = performance.now(); if (!D.lock && t - t0 < 400 && t - t0 > 45) { if (++slow > 14 && lv < 3) { lv++; slow = 0; pr = Math.max(1, pr * .78); D.size(); } } else slow = Math.max(0, slow - 1); t0 = t;
  };
  const rc = new T.Raycaster(), v2 = new T.Vector2();
  D.hit = (parts, x, y) => { const b = el.getBoundingClientRect(); v2.set((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2); rc.setFromCamera(v2, cam); const ms = []; for (const p of parts) if (p.g.visible) for (const m of p.ms) { m.userData.p = p; ms.push(m); } const h = rc.intersectObjects(ms, false); const pick = h.find(a => !a.object.userData.p.gh) || h[0]; return pick ? { p: pick.object.userData.p, pt: pick.point } : null; };
  return Object.assign(D, { r, el, sc, cam, finish, floor });
};
