// "Why your AI agent is slow", the glow look: small real things on a table under a lamp. The agent is a red delivery van that
// fetches from one app at a time and waits at every light; one short program is a row of dominoes: one push and it is all done.
const { clamp, lerp, prog, ease, keys, said, text, width, sans, hash } = F, K = F.kit, P = K.P, { T, set, shot, block, cable, paint, matte, metal, glass, lit, bulb, mesh, rbox, cyl, group, tex } = F.T3;
const eo = ease.out, io = ease.io, inn = ease.in, RED = P.hot, on = (t, a, b) => t >= a && t < b, V3 = (x, y, z) => new T.Vector3(x, y, z);
const S1 = 2.87, S2 = 6.79, S3 = 10.55, S3b = 13.5, S4 = 15.89, S5 = 20.12, S6 = 21.33, S7 = 26.15, S8 = 29.18, S8b = said('better', 31), S9 = 33.3, S9c = said('taking', 37) - .04, S10 = 39.1;
const once = fn => { let v; return () => v ||= fn(); }, land = (t, a, d, h) => { const k = prog(t, a, d); if (k < 1) return h * (1 - k * k); const u = t - a - d; return .16 * Math.abs(Math.sin(u * 13)) * Math.exp(-u * 9); };

function presenter(t) {
  const q = keys(t, [[S1 - .12, 0], [S1 + .26, 1], [S5 - .05, 1], [S5 + .3, 0], [S6 - .08, 0], [S6 + .28, 1], [S8 - .05, 1], [S8 + .3, 0], [S8b - .08, 0], [S8b + .28, 1], [S10 - .1, 1], [S10 + .28, 0]]);
  const zoom = t < S1 ? 1 + .04 * io(prog(t, 0, 2.8)) : on(t, S5, S6) ? 1.05 : on(t, S8, S8b) ? 1.02 + .05 * io(prog(t, S8, 2)) : t > S10 ? 1.03 + .05 * io(prog(t, S10, 3)) : 1;
  return { q, zoom, dim: keys(t, [[.25, 0], [.6, .5], [S1, .5], [S5, .3], [S6, .3], [S8, .2], [S8b, .3], [S10, .45], [S10 + .3, .5]]) };
}
// ---------------------------------------------------------------- the things
const WHEEL = matte('#171514'), HUB = metal('#cfc8bf');
function van() {   // about 1.5 long, drives along +x
  const red = paint(RED, { clearcoat: .8, roughness: .3 }), g = group(rbox(1.0, .62, .66, .1, red, -.24, .53, 0), rbox(.56, .42, .62, .13, red, .5, .43, 0), rbox(.3, .26, .55, .08, paint('#1c2126', { roughness: .1, clearcoat: 1 }), .42, .62, 0), rbox(.62, .34, .012, .03, paint('#f3efe8'), -.26, .56, .333));
  const w = []; for (const x of [-.45, .42]) for (const z of [-.33, .33]) { const a = cyl(.17, .12, WHEEL, x, .17, z), b = cyl(.08, .13, HUB, x, .17, z); a.rotation.x = b.rotation.x = Math.PI / 2; g.add(a, b); w.push(a); }
  const hl = [-.2, .2].map(z => { const m = cyl(.06, .03, lit('#fff0cf', 1.6), .785, .38, z); m.rotation.z = Math.PI / 2; g.add(m); return m; });
  const beam = new T.SpotLight('#ffe2b0', 14, 7, .5, .8, 1.6); beam.position.set(.8, .42, 0); beam.target.position.set(4, 0, 0); g.add(beam, beam.target); g.userData = { hl, beam }; return g;
}
const envelope = () => { const t = tex(256, 180, (g, w, h) => { g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b8afa0'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 6); g.lineTo(w / 2, h * .56); g.lineTo(w, 6); g.stroke(); }); const m = mesh(new T.BoxGeometry(.78, .04, .54), [matte('#efe9dd'), matte('#efe9dd'), new T.MeshStandardMaterial({ map: t, roughness: .8 }), matte('#efe9dd'), matte('#efe9dd'), matte('#efe9dd')]); return m; };
function light() {   // a toy traffic light, 1.7 tall
  const R0 = bulb('#ff2418'), G0 = bulb('#19d45a'), g = group(cyl(.05, 1.1, metal('#8d877f'), 0, .55, 0), cyl(.24, .07, WHEEL, 0, .035, 0), rbox(.42, .84, .32, .09, matte('#1b1918', { roughness: .5 }), 0, 1.42, 0), mesh(new T.SphereGeometry(.13, 28, 20), R0, 0, 1.61, .14), mesh(new T.SphereGeometry(.13, 28, 20), G0, 0, 1.24, .14));
  const pl = new T.PointLight('#ff2a1c', 0, 6, 1.8); pl.position.set(0, 1.5, .7); g.add(pl); g.userData.go = k => { R0.color.set(k > .5 ? '#3a0f0b' : '#ff2418'); G0.color.set(k > .5 ? '#19d45a' : '#0b2a14'); pl.color.set(k > .5 ? '#39d06a' : '#ff2a1c'); pl.intensity = 7; }; return g;
}
const roadMat = matte('#2b2927', { roughness: .95 }), dashMat = matte('#d9d2c6');
const straight = (len, x = 0, z = 0) => { const g = group(rbox(len, .05, 1.15, .02, roadMat, x, .025, z)); for (let i = 0; i < len / .8; i++) g.add(rbox(.36, .012, .05, .005, dashMat, x - len / 2 + .4 + i * .8, .055, z)); return g; };
function bubble(mark) {   // what you say to the AI, as a thing
  const s = new T.Shape(), w = .95, h = .66, r = .26; s.moveTo(-w + r, -h); s.lineTo(-.5, -h); s.lineTo(-.72, -h - .36); s.lineTo(-.08, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const geo = new T.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 5, curveSegments: 20 }); geo.translate(0, 0, -.1); const g = group(mesh(geo, paint('#f6f2ea')));
  const ink = paint(mark === '?' ? RED : '#2f9e57', { roughness: .35 });
  if (mark === '?') { const c = new T.CatmullRomCurve3([[-.22, .2], [-.1, .42], [.14, .42], [.24, .22], [.1, .04], [0, -.1], [0, -.2]].map(([x, y]) => V3(x, y, .2))); g.add(mesh(new T.TubeGeometry(c, 40, .065, 12), ink), mesh(new T.SphereGeometry(.09, 20, 16), ink, 0, -.42, .2)); }
  else g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-.36, 0], [-.24, -.13], [-.1, -.28], [.1, .02], [.4, .38]].map(([x, y]) => V3(x, y, .2)), false, 'catmullrom', .1), 40, .075, 12), ink)); return g;
}

// ---------------------------------------------------------------- 1: three apps, one socket
const APPS = ['Gmail', 'Slack', 'Notion'].map((n, i) => [n, (i - 1) * 2.05, said(n, S1)]);
const A1 = once(() => { const S = set({ to: [0, 0, 0] }), strip = rbox(5.6, .42, 1.1, .16, paint('#efe9df'), 0, .21, .9); S.add(strip);
  const label = mesh(new T.PlaneGeometry(1.5, .34), new T.MeshStandardMaterial({ transparent: true, map: tex(512, 116, g => { g.font = sans(104); g.fillStyle = '#2a2623'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MCP', 256, 62); }) }), 0, .21, 1.453); label.castShadow = false; S.add(label);
  const it = APPS.map(([n, x]) => { const b = S.add(block(n, 1.6)); b.position.set(x, .8, -1.5); const w = S.add(cable(matte('#1f1c1a'), .06)), pl = S.add(group(cyl(.2, .34, matte('#1f1c1a'), 0, .17, 0, .24), cyl(.035, .2, metal(), -.08, -.08, 0), cyl(.035, .2, metal(), .08, -.08, 0))); S.add(cyl(.27, .03, matte('#c9c1b4'), x, .425, .9), cyl(.035, .034, WHEEL, x - .08, .43, .9), cyl(.035, .034, WHEEL, x + .08, .43, .9)); const led = S.add(mesh(new T.SphereGeometry(.05, 16, 12), lit('#ff3a28', 0), x + .5, .44, 1.2)); return { b, w, pl, led }; });
  return { S, it }; });
function plugs(g, t) {
  const { S, it } = A1(); APPS.forEach(([n, x, a], i) => { const { b, w, pl, led } = it[i], k = inn(prog(t, a - .16, .18)), h = eo(prog(t, S1 + .1 + i * .12, .5)), px = lerp(x + .35, x, k), py = lerp(lerp(3.6, 1.5 + .05 * Math.sin(t * 3 + i), h), .46, k), pz = lerp(1.1, .9, k); pl.position.set(px, py, pz); pl.rotation.z = lerp(.35, 0, k);
    w.userData.to([[x + .1, .12, -1.25], [x + .5, .1, -.6], [px + .3, Math.max(.25, py + .15), pz - .55], [px, py + .75, pz - .06], [px, py + .32, pz]]); const l = k >= 1 ? 1 + .8 * Math.exp(-(t - a) * 7) : 0; b.userData.lamp(l * .8); led.material.emissiveIntensity = 4 * Math.min(1, l); b.position.y = .8 + (k >= 1 ? .1 * Math.sin(Math.min(1, (t - a) / .22) * Math.PI) : 0); });
  shot(g, S, { t, eye: [lerp(-.9, .7, io(prog(t, S1, 4))), 4.2, lerp(10.4, 9.7, prog(t, S1, 4))], at: [0, .78, -.2], fov: 34, focus: .42, band: .24 });
}
// ---------------------------------------------------------------- 2: one errand at a time
const X2 = [-2.6, 0, 2.6], CALLS = [[8.45, 9.1], [9.3, 9.8], [9.95, 10.5]];
const A2 = once(() => { const S = set({ to: [0, 0, 0] }); S.add(straight(24, 0, .75)); const b = ['Gmail', 'Slack', 'Notion'].map((n, i) => { const m = S.add(block(n, 1.7)); m.position.set(X2[i], .85, -1.1); return m; }), v = S.add(van()), e = S.add(envelope()); return { S, b, v, e }; });
function errands(g, t) {
  const { S, b, v, e } = A2(), LT = ['gets', 'list', 'tools'].map(w => said(w, S2)), x = keys(t, [[7.7, -7.4], [CALLS[0][0], X2[0]], [CALLS[0][1], X2[0]], [CALLS[1][0], X2[1], 'io'], [CALLS[1][1], X2[1]], [CALLS[2][0], X2[2], 'io'], [CALLS[2][1], X2[2]]]);
  b.forEach((m, i) => { const q = prog(t, LT[i] - .04, .34), [a, z] = CALLS[i], l = t >= a ? (t < z ? 1 : .28) : 0; m.position.y = .85 + .42 * Math.sin(Math.PI * q); m.rotation.y = .22 * Math.sin(Math.PI * q); m.userData.lamp(l); });
  v.position.set(x, .05, .75); v.position.y += .008 * Math.sin(t * 40) * (CALLS.some(([a, z]) => on(t, a, z)) ? 0 : 1);
  const c = CALLS.findIndex(([a, z]) => t >= a && t < z + .35), k = c >= 0 ? prog(t, CALLS[c][0] + .06, .4) : 0; e.visible = c >= 0 && k < 1 && k > 0; if (e.visible) { e.position.set(X2[c] - .2 * k, lerp(.95, .98, k) + .75 * Math.sin(Math.PI * k), lerp(-.8, .75, k)); e.rotation.set(1.25 - .5 * k, 0, .35 * Math.sin(Math.PI * k)); }
  const cx = keys(t, [[S2, 0], [7.9, 0], [CALLS[0][0], -1.7, 'io'], [CALLS[0][1], -1.7], [CALLS[2][1], 1.7, 'io']]);
  shot(g, S, { t, eye: [cx + .8, 2.7, lerp(8.8, 7.6, io(prog(t, 7.9, .9)))], at: [cx, .8, -.3], fov: 34, focus: .45, band: .22 });
}
// ---------------------------------------------------------------- 3: stop, sync; stop, sync
const STOPS = [[said('stop', S3), 12.0], [said('stop', 12.2), 13.5]], X3 = [0, 5.4];
const A3 = once(() => { const S = set({ to: [2.5, 0, 0], from: [-3, 9, 5], power: 330 }); S.add(straight(40, 3, .5)); const l = X3.map(x => { const m = S.add(light()); m.position.set(x + .55, 0, -.5); m.scale.setScalar(1.15); return m; }), b = [['Gmail', -2.6], ['Slack', 2.7], ['Notion', 8.1]].map(([n, x]) => { const m = S.add(block(n, 1.5)); m.position.set(x, .75, -1.9); m.rotation.y = .12; return m; }), v = S.add(van()); return { S, l, b, v }; });
function lights(g, t) {
  const { S, l, b, v } = A3(), [p, r] = STOPS, x = keys(t, [[S3, -3.4], [p[0], X3[0] - .85, 'out'], [p[1], X3[0] - .85], [r[0], X3[1] - .85, 'io'], [r[1], X3[1] - .85]]);
  STOPS.forEach(([a, z], i) => l[i].userData.go(t < a - .1 || t >= z ? 1 : 0)); b.forEach((m, i) => m.userData.lamp(.25)); v.position.set(x, .05, .5);
  const br = STOPS.map(([a]) => t >= a - .03 ? Math.exp(-(t - a + .03) * 7) * Math.cos((t - a) * 17) : 0).reduce((a, q) => a + q, 0); v.rotation.z = -.11 * br; const cx = lerp(x, x + .9, .7);
  shot(g, S, { t, eye: [cx - 1.7, 1.55, 5.7], at: [cx, .92, -.2], fov: 36, focus: .52, band: .2, blur: 9 });
}
// ---------------------------------------------------------------- 4: dozens of stops
const NAMES = ['Gmail', 'Slack', 'Notion', 'GitHub', 'Google Drive', 'Figma', 'Stripe', 'Linear', 'Zoom', 'Trello', 'Airtable', 'Dropbox'], ROWS = 6, ROWZ = r => 4.6 - r * 2.35;
const A4 = once(() => { const S = set({ to: [0, 0, -1], from: [-7, 15, 6], power: 900, fog: [26, 60] }); const small = NAMES.map(n => block(n, .95)); let n = 0;
  for (let r = 0; r < ROWS; r++) { S.add(rbox(11.4, .05, .8, .02, roadMat, 0, .025, ROWZ(r))); for (let i = 0; i < 14; i++) S.add(rbox(.34, .012, .045, .005, dashMat, -5.3 + i * .82, .056, ROWZ(r)));
    if (r < ROWS - 1) { const s = r % 2 ? -1 : 1, m = new T.Mesh(new T.RingGeometry(1.175 - .4, 1.175 + .4, 40, 1, -Math.PI / 2, Math.PI), roadMat); m.rotation.x = -Math.PI / 2; if (s < 0) m.rotation.z = Math.PI; m.position.set(s * 5.7, .05, (ROWZ(r) + ROWZ(r + 1)) / 2); m.receiveShadow = true; S.add(m); }
    for (let i = 0; i < 6; i++) { const x = -4.7 + i * 1.88, b = small[n++ % 12].clone(); b.position.set(x - .35, .475, ROWZ(r) - .82); const red = bulb('#ff2418'), q = group(cyl(.035, .62, metal('#8d877f'), 0, .31, 0), rbox(.24, .46, .2, .05, WHEEL, 0, .8, 0), mesh(new T.SphereGeometry(.1, 18, 14), red, 0, .88, .09)); q.position.set(x + .42, 0, ROWZ(r) - .5); S.add(b, q); b.userData = {}; } }
  const v = S.add(van()); v.scale.setScalar(.72); const reds = [0, 1, 2].map(i => { const p = new T.PointLight('#ff2a1c', 9, 9, 1.5); p.position.set([-3, 2.6, -1][i], 1.4, [3, -1, -5][i]); S.add(p); return p; }); return { S, v }; });
function dozens(g, t) {
  const { S, v } = A4(), k = io(prog(t, S3b + .1, 1.7)); v.position.set(keys(t, [[S3b, -4.9], [14.1, -4.85], [14.6, -3.05, 'io'], [S4, -3.0]]), .05, ROWZ(0));
  shot(g, S, { t, eye: [lerp(-3.4, .6, k), lerp(1.7, 13.8, k), lerp(9.6, 13.6, k)], at: [lerp(-2.9, 0, k), lerp(.7, 0, k), lerp(3.8, -.75, k)], fov: lerp(36, 38, k), focus: lerp(.5, .55, k), band: lerp(.2, .32, k), blur: 8 });
}
// ---------------------------------------------------------------- 5: the memory is full before you ask
function jar(S, x = 0) { const r = 1.75, h = 2.7, g = group(mesh(new T.CylinderGeometry(r, r * .97, h, 72, 1, true), glass(), 0, h / 2 + .06, 0), cyl(r * .97, .1, glass({ opacity: .3 }), 0, .06, 0)), rim = mesh(new T.TorusGeometry(r, .055, 14, 90), glass({ opacity: .5 }), 0, h + .06, 0); rim.rotation.x = Math.PI / 2; g.add(rim); g.position.x = x; S.add(g); return g; }
const heap = (n, R, y0, per) => Array.from({ length: n }, (_, i) => { const l = Math.floor(i / per), j = i % per, a = j / (per - 1) * Math.PI * 2 + l * 1.1, c = j === per - 1; return { x: c ? 0 : R * Math.cos(a), z: c ? 0 : R * Math.sin(a), y: y0 + l * .66, rx: (hash(i * 5 + 1) - .5) * .9, ry: (hash(i * 5 + 2) - .5) * 1.5 + (i % 4) * Math.PI / 2, rz: (hash(i * 5 + 3) - .5) * .9 }; });
const A5 = once(() => { const S = set({ to: [0, 1, 0], from: [-4.5, 9, 6], power: 430 }); const small = NAMES.map(n => block(n, .78, { depth: .8, all: true })), H5 = heap(32, 1.06, .5, 7); H5.forEach((p, i) => { if (i >= 28) { p.x *= .62; p.z *= .62; } }); const bs = H5.map((p, i) => { const m = small[i * 5 % 12].clone(); m.userData = {}; S.add(m); return m; }); jar(S); const q = S.add(bubble('?')); return { S, bs, H5, q }; });
function memory(g, t) {
  const { S, bs, H5, q } = A5(), a = said('full', S4) - .15, b = said('memory', 18) + .1, A = said('ask', 19) - .32; bs.forEach((m, i) => { const p = H5[i], at0 = a + (b - a) * i / bs.length, k = prog(t, at0, .3); m.visible = k > 0; m.position.set(p.x, p.y + land(t, at0, .3, 4.5), p.z); m.rotation.set(p.rx + (1 - k) * 2, p.ry + (1 - k) * 2.4, p.rz); });
  q.visible = t > A - .02; const P5 = keys(t, [[A, [.1, 6.4, .5, .1]], [A + .26, [.15, 4.45, .6, .05], 'in'], [A + .46, [.9, 4.95, 1.2, -.4], 'out'], [A + .92, [2.35, .72, 2.1, -1.35], 'in'], [A + 1.02, [2.45, .84, 2.15, -1.25], 'out'], [A + 1.12, [2.5, .72, 2.15, -1.3], 'in']]); q.position.set(P5[0], P5[1], P5[2]); q.rotation.set(0, .1, P5[3]); q.scale.setScalar(.86);
  const k = io(prog(t, S4, 4)); shot(g, S, { t, eye: [lerp(-1.5, 1.4, k), 3.9, 12.2], at: [.4, 2.2, 0], fov: 32, focus: .5, band: .3, blur: 6 });
}
// ---------------------------------------------------------------- 6: the row of dominoes
const PATH = new T.CatmullRomCurve3([[-3.9, 2.2], [-2.4, 1.7], [-1.2, .5], [.2, .35], [1.5, 1.3], [2.8, 1.2], [3.6, -.1], [3.1, -1.6], [1.5, -2.2], [0, -2.1]].map(([x, z]) => V3(x, 0, z))), ND = 40, D = Array.from({ length: ND }, (_, i) => { const u = (i + .3) / ND, p = PATH.getPointAt(u), d = PATH.getTangentAt(u); return { x: p.x, z: p.z, a: Math.atan2(-d.z, d.x) }; });
const T0 = said('code', S6) + .02, T1 = said('task', 25) + .2, TR = said('runs', 26) - .1, TE = said('final', S7) - .02, TOP = i => TR + (TE - TR) * i / (ND - 1);
const A6 = once(() => { const S = set({ to: [0, 0, 0], from: [-5, 10, 6], power: 520 }); const ivory = paint('#f1ebdf'), line = matte('#8d8375'), ds = D.map((d, i) => { const piv = new T.Group(), m = group(rbox(.16, 1.12, .6, .05, i === 0 ? paint(RED) : ivory, 0, .56, 0)); m.position.x = -.08; piv.add(m); const o = new T.Group(); o.add(piv); o.position.set(d.x, 0, d.z); o.rotation.y = d.a; piv.position.x = .08; S.add(o); return { o, piv }; });
  const old = Array.from({ length: 15 }, (_, i) => { const m = S.add(block(NAMES[i % 12], .95)); m.userData.h = [(i % 5 - 2) * 1.2, .475, 1.6 - Math.floor(i / 5) * 1.5]; return m; }), ruler = S.add(rbox(.3, .55, 6.2, .06, paint(RED), -9, .29, .1));
  const ap = [['Gmail', -2.7, -.5], ['Notion', 1.95, -.35], ['Slack', 3.9, 2.35]].map(([n, x, z]) => { const m = S.add(block(n, 1.35)); m.position.set(x, .675, z); m.rotation.y = -x * .06; return m; }), q = S.add(bubble('ok')); return { S, ds, old, ruler, ap, q }; });
const APN = [11, 21, 18];
function domino(g, t) {
  const { S, ds, old, ruler, ap, q } = A6(), sw = said('tools', S6) - .14, sx = lerp(-7, 9, inn(prog(t, sw, .55)));
  ruler.visible = t < sw + .6; ruler.position.x = sx; old.forEach(m => { const [x, y, z] = m.userData.h || [0, 0, 0], off = Math.max(0, sx + .62 - x), k = eo(prog(t, S6 - .05, .3)); m.visible = t < sw + .6; m.position.set(x + off, y, z); m.rotation.y = off ? .25 * Math.sin(x * 9 + z) * Math.min(1, off) : 0; });
  ap.forEach((m, i) => { const a = sw + .5 + i * .1; m.visible = t > a; m.position.y = .675 + land(t, a, .22, 2.5); const w = TOP([10, 26, 19][i]); m.userData.lamp(t > w ? .85 + .7 * Math.exp(-(t - w) * 6) : 0); });
  ds.forEach(({ o, piv }, i) => { const a = T0 + (T1 - T0) * i / ND; o.visible = t > a; o.position.y = land(t, a, .13, .7); const f = prog(t, TOP(i), .24), last = i === ND - 1; piv.rotation.z = -inn(f) * (last ? Math.PI / 2 : 1.16); });
  const kq = prog(t, TE + .1, .3); q.visible = kq > 0; q.scale.setScalar(1.3 * (kq < 1 ? ease.spring(kq) : 1)); q.position.set(-.15, 1.75 + .04 * Math.sin(t * 3), -2.5);
  const u = keys(t, [[T0, 0], [T1, .8, 'io'], [TR, .12, 'io'], [TE, .98, 'lin'], [S8, 1]]), p = PATH.getPointAt(clamp(u)), wide = keys(t, [[T0 - .3, 1], [T0 + .3, .45, 'io'], [T1 - .4, .62], [TR - .1, .5, 'io'], [TE - .2, .55], [S8, .72, 'io']]);
  const e0 = [p.x * .55 - .6, 2.9, p.z + 6.0], e1 = [0, 6.2, 9.2], mix = (a, b) => a.map((v, i) => lerp(v, b[i], wide)); shot(g, S, { t, eye: mix(e0, e1), at: mix([p.x * .85, .5 + .7 * io(prog(t, TE, .5)), p.z], [0, .1 + .9 * io(prog(t, TE, .5)), -.1]), fov: 35, focus: lerp(.5, .3, io(prog(t, TE, .4))), band: .24, blur: 8 });
}
// ---------------------------------------------------------------- 7: clicking them one at a time
const CL = i => 31.62 + i * .5, A7 = once(() => { const S = set({ to: [0, 0, 0], from: [-4, 9, 7], power: 460 }), b = ['Gmail', 'Slack', 'Notion', 'GitHub'].map((n, i) => { const m = S.add(block(n, 1.62, { depth: .5 })); m.position.set((i - 1.5) * 1.86, .81, -.9); m.userData.z = -.9; return m; });
  const s = new T.Shape(); [[0, 0], [0, -2.4], [.55, -1.9], [.95, -2.8], [1.36, -2.62], [.98, -1.75], [1.75, -1.72]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); const geo = new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 4 }), c = S.add(mesh(geo, paint('#191614', { roughness: .25, clearcoat: .8 }))); c.scale.setScalar(.46); return { S, b, c }; });
function clicks(g, t) {
  const { S, b, c } = A7(), pos = i => (i - 1.5) * 1.86 + .12, hit = i => { const u = Math.abs(t - CL(i)); return u < .1 ? 1 - u / .1 : 0; }, x = keys(t, [[S8b, 3.4], ...[0, 1, 2, 3].flatMap(i => [[CL(i) - .07, pos(i), 'io'], [CL(i) + .14, pos(i)]])]), press = Math.max(...[0, 1, 2, 3].map(hit));
  b.forEach((m, i) => { m.position.z = -.9 - .22 * hit(i); m.userData.lamp(t >= CL(i) ? .9 : 0); }); c.position.set(x, 1.5, .35 - .45 * press); c.rotation.set(-.12, .12, .08);
  shot(g, S, { t, eye: [.7, 3.6, 11.9], at: [.05, .75, 0], fov: 36, focus: .47, band: .24, blur: 7 });
}
// ---------------------------------------------------------------- 8: Cloudflare: far too much for the jar, then almost nothing
const A8 = once(() => { const S = set({ to: [0, 1, 0], from: [-4.5, 9, 6], power: 430 }), big = S.add(block('Cloudflare', 1.9)), one = block('Cloudflare', .78, { depth: .8, all: true, face: '#f6821f', ink: '#ffffff' }), N = 74, H8 = heap(N, 1.06, .5, 7).map((p, i) => { if (i < 28) return p; const j = i - 28, r = j < 20 ? 1.0 * (1 - j / 34) : 0, a = j * 2.4; if (j < 20) return { ...p, x: r * Math.cos(a), z: r * Math.sin(a), y: 3.15 + j * .075 }; const q = j - 20, b = q * 2.399, d = 2.45 + .85 * hash(q * 3 + 1); return { ...p, x: d * Math.cos(b), z: Math.abs(d * Math.sin(b)) * (q % 3 ? 1 : -1) * .9, y: .39 + (q % 5 === 0 ? .7 : 0), rx: 0, rz: 0 }; });
  const bs = H8.map(() => { const m = one.clone(); m.userData = {}; S.add(m); return m; }), two = [0, 1].map(() => { const m = one.clone(); m.userData = {}; S.add(m); return m; }); jar(S); return { S, big, bs, H8, two }; });
function flood(g, t) {
  const { S, big, bs, H8, two } = A8(), a = 34.45, b = 36.5, z = S9c; big.visible = t < z + 9; big.position.set(-3.15, .95 + land(t, S9 + .02, .24, 4), -2.1); big.rotation.y = .35; big.userData.lamp(t > S9 + .24 ? .5 : 0);
  bs.forEach((m, i) => { const p = H8[i], at0 = a + (b - a) * i / bs.length, k = prog(t, at0, .3), out = inn(prog(t, z + .004 * (i % 24), .24)); m.visible = k > 0 && out < 1; const y = p.y + land(t, at0, .3, 5); m.position.set(lerp(p.x, (i % 2 - .5) * .9, out), lerp(y, 4.6, out), lerp(p.z, .3, out)); m.rotation.set(p.rx + (1 - k) * 2, p.ry * (i < 28 ? 1 : .3) + (1 - k) * 2.4, p.rz); m.scale.setScalar(1 - .7 * out); });
  two.forEach((m, i) => { const s = z + .24, d = s + .16 + i * .2; m.visible = t > s; m.position.set((i - .5) * 1.05, .5 + (t < d ? 4.1 : land(t, d, .3, 4.1)), .35); m.rotation.y = (i - .5) * -.5; }); const k = io(prog(t, S9, 5.8));
  shot(g, S, { t, eye: [lerp(1.8, -1.2, k), 3.5, lerp(11.6, 12.4, prog(t, a, 2)) - 1.2 * io(prog(t, z + .3, 1))], at: [lerp(-.6, 0, prog(t, a, 1)), 2.1, 0], fov: 33, focus: .5, band: .3, blur: 6 });
}

// ---------------------------------------------------------------- type behind her head: the first word and the last ones
function behind(g, t) {
  if (t < S1 + .1) { const k = eo(prog(t, .3, .25)), sz = 344; if (k > 0) { const f = keys(t, [[1.05, 0], [1.25, .27, 'out'], [1.45, .27], [1.62, .5, 'out'], [1.82, .5], [2.1, 1, 'io']]); g.save(); g.globalAlpha *= k * (1 - prog(t, S1 - .1, .2)); text(g, 'SLOW', 540, 285, { size: sz, track: -10, color: '#F1EEE9' }); const w = width(g, 'SLOW', sans(sz)); g.beginPath(); g.rect(540 - w / 2 - 30, 0, (w + 60) * f, 560); g.clip(); text(g, 'SLOW', 540, 285, { size: sz, track: -10, color: RED }); g.restore(); } }
  if (t > S10 - .02) { const cut = said('using', 40) - .04, die = said('is', 41.4); if (t < cut) text(g, 'MCP', 540, 235, { size: 330, track: -6, color: '#F1EEE9', alpha: prog(t, S10 + .1, .12) }); else { text(g, 'one by one', 540, 185, { size: 186, track: -8, color: '#F1EEE9', maxW: 1000 }); K.mark(g, [[76, 232], [330, 178], [700, 204], [1010, 142]], io(prog(t, die - .1, .28)), { w: 30, seed: 7 }); } }
}
const cues = [], cue = (t, type, g = 1, len) => cues.push({ t: +t.toFixed(3), type, g, ...(len ? { len } : {}) });
cue(S1 - .1, 'whoosh', .5); APPS.forEach(([, , a]) => cue(a, 'click', 1)); ['gets', 'list', 'tools'].forEach(w => cue(said(w, S2) + .28, 'tick', .7)); CALLS.forEach(([a, z]) => { cue(a, 'click', .5); cue(a + .06, 'paper', .5); cue(z, 'whoosh', .3); });
STOPS.forEach(([a, z]) => { cue(a - .05, 'click', .9); cue(z, 'tick', .7); }); cue(S3b + .15, 'whoosh', .6); { const a = said('full', S4) - .15, b = said('memory', 18) + .1; for (let i = 0; i < 32; i += 1) cue(a + (b - a) * i / 32 + .3, 'tick', .22 + .3 * hash(i)); const A = said('ask', 19) - .32; cue(A + .26, 'pop', .8); cue(A + .92, 'click', .8); }
cue(S5 - .05, 'whoosh', .5); cue(said('tools', S6) - .1, 'whoosh', .9); for (let i = 0; i < ND; i++) { cue(T0 + (T1 - T0) * i / ND + .13, 'tick', .2 + .15 * hash(i)); cue(TOP(i) + .16, 'tick', .4 + .35 * hash(i + 90)); } cue(TE + .1, 'chime', .8); cue(S8 + .02, 'whoosh', .4); [0, 1, 2, 3].forEach(i => CL(i) < S9 && cue(CL(i), 'click', 1));
cue(S9 + .26, 'click', .9); for (let i = 0; i < 74; i += 2) cue(34.45 + 2.05 * i / 74 + .3, 'tick', .25 + .3 * hash(i)); cue(S9c, 'whoosh', .8); [0, .2].forEach(d => cue(S9c + .7 + d, 'pop', .8)); cue(S10 - .08, 'whoosh', .5); cue(said('is', 41.4) - .1, 'paper', 1);
function stage(g, t) { const M = .3; if (t < S2) plugs(g, t); else if (t < S3) errands(g, t); else if (t < S3b) lights(g, t); else if (t < S4) dozens(g, t); else if (t < S5 + M) memory(g, t); else if (t < S8 + M) domino(g, t); else if (t < S9) clicks(g, t); else flood(g, t); }
return { presenter, stage, behind, cues };
