// film3d: small real things on a table under a lamp, filmed by a camera (Nerd 22.12: "we don't like text visualisations, we want
// visual things"). A film script asks for it with F.T3; three.js (MIT) is loaded only then. Everything is a pure function of t.
//   const S = F.T3.set({...})      a table, a warm lamp, the room's reflections; S.scene, S.cam, S.add(...objects)
//   F.T3.shot(g, S, {eye, at, fov, h, focus, blur})   draws the set into the area above her, with the shallow depth of a close-up
'use strict';
let THREE3 = null, FILM3D = null;
async function loadFilm3d() {
  if (FILM3D) return FILM3D;
  const [T, rb, re] = await Promise.all([import('/three/three.module.min.js'), import('/three/RoundedBoxGeometry.js'), import('/three/RoomEnvironment.js')]); THREE3 = T;
  const VW = 1080, VH = 1200, c = document.createElement('canvas'); c.width = VW; c.height = VH;
  const R = new T.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); R.setSize(VW, VH, false);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping;   /* keeps a brand's own colours; ACES washed them out */ R.toneMappingExposure = 1.05; R.outputColorSpace = T.SRGBColorSpace;
  const pm = new T.PMREMGenerator(R), env = pm.fromScene(new re.RoomEnvironment(), .04).texture;
  const col = x => new T.Color(x), P = filmLook();
  // materials: painted wood, plastic, brushed metal, glass
  const paint = (hex, o = {}) => new T.MeshPhysicalMaterial({ color: col(hex), roughness: .42, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: .55, ...o });
  const matte = (hex, o = {}) => new T.MeshStandardMaterial({ color: col(hex), roughness: .85, envMapIntensity: .4, ...o });
  const metal = (hex = '#b9b4ad', o = {}) => new T.MeshStandardMaterial({ color: col(hex), roughness: .32, metalness: .9, ...o });
  const glass = (o = {}) => new T.MeshPhysicalMaterial({ color: col('#ffffff'), roughness: .04, transparent: true, opacity: .16, envMapIntensity: 1.7, side: T.DoubleSide, depthWrite: false, clearcoat: 1, ...o });
  const lit = (hex, k = 2) => new T.MeshStandardMaterial({ color: col(hex), emissive: col(hex), emissiveIntensity: k, roughness: .5 });
  const bulb = hex => new T.MeshBasicMaterial({ color: col(hex), toneMapped: false });   // a light you look into: its colour as it is
  const sh = m => { m.traverse(x => { if (x.isMesh) { x.castShadow = !x.material.transparent; x.receiveShadow = true; } }); return m; };
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); return sh(m); };
  const rbox = (w, h, d, r, mat, x, y, z) => mesh(new rb.RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, x, y, z);
  const cyl = (r, h, mat, x, y, z, r2 = r) => mesh(new T.CylinderGeometry(r, r2, h, 40), mat, x, y, z);
  const group = (...xs) => { const g = new T.Group(); xs.forEach(x => g.add(x)); return g; };
  const tex = (w, h, draw, srgb = true) => { const q = document.createElement('canvas'); q.width = w; q.height = h; draw(q.getContext('2d'), w, h); const t = new T.CanvasTexture(q); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  // wood: long grain lines, a little uneven
  const wood = (hex, dark, seed = 1, rx = 1, ry = 1) => { const t = tex(1024, 1024, (g, w, h) => { g.fillStyle = hex; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const y = hash(i * 3.1 + seed) * h, a = .05 + .16 * hash(i * 7.7 + seed); g.strokeStyle = dark; g.globalAlpha = a; g.lineWidth = 1 + 5 * hash(i + seed * 9); g.beginPath(); for (let x = 0; x <= w; x += 32) { const yy = y + 9 * Math.sin(x / 210 + i) + 4 * Math.sin(x / 77 + i * 2.1); x ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.stroke(); } }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  // every look has its own table and light: glow = wood under an evening lamp; clean = a white studio by day; creator = a black
  // table, a red wall; links = teal felt
  const ROOM = { glow: {}, clean: { back: '#f1efe9', table: '#cfcac0', grain: '#bcb6aa', wall: '#e4e0d7', lamp: '#fff6ea', rim: '#dfe8f5', washCol: '#ffffff', wash: 60, env: .6, power: 300, exposure: .74 }, creator: { back: '#0d0d0e', table: '#26262a', grain: '#19191c', wall: '#4c1512', lamp: '#fff1e2', washCol: '#ff8a70', wash: 45 }, links: { back: '#0b2c2b', table: '#17504e', grain: '#134442', wall: '#1d605d', lamp: '#fff3e0', washCol: '#bfe8dd', wash: 60 } }[PLAN.style] || {};
  // a set: the table, its light. o: {table colour, grain, lamp colour, power, from [x, y, z]}
  const set = (o = {}) => {
    o = { ...ROOM, ...o };
    const scene = new T.Scene(); scene.background = col(o.back || '#0d0b0a'); scene.fog = new T.Fog(col(o.back || '#0d0b0a'), o.fog?.[0] ?? 16, o.fog?.[1] ?? 34); scene.environment = env; scene.environmentIntensity = o.env ?? .32;
    const top = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshStandardMaterial({ map: wood(o.table || '#4a3427', o.grain || '#1d120b', 3, 7, 7), roughness: .62, envMapIntensity: .5 })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; if (o.table !== null) scene.add(top);
    const wall = new T.Mesh(new T.PlaneGeometry(90, 40), new T.MeshStandardMaterial({ color: col(o.wall || '#6b4a38'), roughness: .95, envMapIntensity: .2 })); wall.position.set(0, 18, o.wallZ ?? -11); wall.receiveShadow = true; scene.add(wall); const wash = new T.PointLight(col(o.washCol || '#ffc48a'), o.wash ?? 95, 18, 1.7); wash.position.set(o.washX ?? 3.5, 4.5, (o.wallZ ?? -11) + 2.2); scene.add(wash);
    const [lx, ly, lz] = o.from || [-5.5, 9, 5], key = new T.SpotLight(col(o.lamp || '#ffe6cc'), o.power ?? 420, 60, .62, .75, 1.7); key.position.set(lx, ly, lz); key.target.position.set(...(o.to || [0, 0, 0])); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.camera.near = 1; key.shadow.camera.far = 50; scene.add(key, key.target);
    const rim = new T.DirectionalLight(col(o.rim || '#8fb0d8'), o.rimPower ?? .7); rim.position.set(6, 5, -8); scene.add(rim);
    const cam = new T.PerspectiveCamera(30, VW / VH, .1, 120), S = { scene, cam, key, rim, exposure: o.exposure, add: (...xs) => { xs.forEach(x => scene.add(x)); return xs[0]; } }; return S;
  };
  // an app as a thing: a painted block with its real mark printed on the front; block.lamp (0..1) lights it from inside
  const block = (name, s = 1, o = {}) => {   // o.all: the mark on all four sides (small blocks that lie about)
    const d = s * (o.depth ?? .42), t = tex(512, 512, g => { g.fillStyle = o.face || '#ece6db'; g.fillRect(0, 0, 512, 512); g.save(); g.translate(256 - 200, 256 - 200); const l = logoOf(name); if (l) { if (l.draw) l.draw(g, 400); else { g.scale(400 / 24, 400 / 24); g.fillStyle = o.ink || l.hex; g.fill(new Path2D(l.path)); } } g.restore(); });
    const body = rbox(s, s, d, s * .17, paint(o.face || '#ece6db', { clearcoat: .15 })), fm = new T.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: col('#ffffff'), emissiveIntensity: 0, roughness: .55, clearcoat: .1, envMapIntensity: .3 });
    const f = new T.Mesh(new T.PlaneGeometry(s * .72, s * .72), fm); f.position.z = d / 2 + .003; f.receiveShadow = true; const G = group(body, f); if (o.all) for (const [x, z, a] of [[d / 2 + .003, 0, Math.PI / 2], [-d / 2 - .003, 0, -Math.PI / 2], [0, -d / 2 - .003, Math.PI]]) { const q = f.clone(); q.position.set(x, 0, z); q.rotation.y = a; if (x) q.scale.x = (o.depth ?? .42); G.add(q); } G.userData = { lamp: k => { fm.emissiveIntensity = .34 * k; body.material.emissive = col('#ffd9a8'); body.material.emissiveIntensity = .3 * k; } }; return G;
  };
  // a cable between two points that hangs; call again to move it
  const cable = (mat, r = .05) => { const m = new T.Mesh(new T.BufferGeometry(), mat); m.castShadow = m.receiveShadow = true; m.userData.to = (pts) => { m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 48, r, 10); }; return m; };
  const soft = document.createElement('canvas'); soft.width = VW / 2; soft.height = VH / 2;
  // draw the set: eye and at are [x, y, z]; the band round `focus` (0 top .. 1 bottom of the area) is sharp, the rest falls off
  const shot = (g, S, o = {}) => {
    const t = o.t || 0, k = o.shake ?? 1, e = o.eye, a = o.at || [0, 0, 0]; S.cam.fov = o.fov ?? 30; S.cam.position.set(e[0] + k * .018 * Math.sin(t * 1.3), e[1] + k * .014 * Math.sin(t * 1.7 + 1), e[2]); S.cam.lookAt(a[0] + k * .012 * Math.sin(t * 1.1 + 2), a[1] + k * .01 * Math.sin(t * 1.9), a[2]); S.cam.rotateZ(o.roll || 0); S.cam.setViewOffset(VW, VH, 0, o.up ?? 130, VW, VH); S.cam.updateProjectionMatrix();
    R.toneMappingExposure = o.exposure ?? S.exposure ?? .74; R.render(S.scene, S.cam); g.drawImage(c, 0, 0);
    const b = o.blur ?? 7; if (b > 0) { const q = soft.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.filter = `blur(${b / 2}px)`; q.drawImage(c, 0, 0, soft.width, soft.height); q.filter = 'none'; const f = o.focus ?? .5, w = o.band ?? .2, gr = q.createLinearGradient(0, 0, 0, soft.height); for (let i = 0; i <= 16; i++) gr.addColorStop(i / 16, `rgba(0,0,0,${clamp((Math.abs(i / 16 - f) - w) / .22)})`); q.globalCompositeOperation = 'destination-in'; q.fillStyle = gr; q.fillRect(0, 0, soft.width, soft.height); g.drawImage(soft, 0, 0, VW, VH); }
    const y0 = P.one ? 880 : 900, fl = g.createLinearGradient(0, y0, 0, y0 + 190); fl.addColorStop(0, hexA(P.bg, 0)); fl.addColorStop(1, P.bg); g.fillStyle = fl; g.fillRect(0, y0, W, H - y0);
  };
  FILM3D = { T, R, set, shot, block, cable, paint, matte, metal, glass, lit, bulb, mesh, rbox, cyl, group, tex, wood, sh, col, env }; return FILM3D;
}
