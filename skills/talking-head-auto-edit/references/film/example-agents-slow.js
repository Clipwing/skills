// NERD'S VERDICTS ON THIS FILM (22.12): "wow" for the world, the camera, the road of stops, the plugs, the slab that does not fit.
// Weak, do not copy: the rows of tool names, the code window and the two rows of icons (text and lists instead of a picture),
// the mascot as the carrier of every scene. A character stays small and never stands on her.
// "Why your AI agent is slow": one world. The agent is a character with eyes; it plugs into apps, crawls a road of stops,
// chokes on its own tool list, then writes one program and just gets the answer.
const { clamp, lerp, prog, ease, keys, said, text, width, box, at, logo, glowDot, mono, sans, serif, hash } = F;
const RED = '#FF2D3D', INK = '#0B0C10', PANEL = '#13151B', EDGE = '#2B2F3A', MUT = '#8D93A3', WH = '#F6F7FA', OK = '#36D399';
const eo = ease.out, e5 = ease.out5, io = ease.io;
const S1 = 2.87, S2 = 6.79, S3 = 10.55, S4 = 15.85, S5 = 20.12, S6 = 21.33, S7 = 26.15, S8 = 29.2, S8b = 31.15, S9 = 33.3, S10 = 39.1;
const pop = (t, a, d = .45) => t < a ? 0 : ease.spring(prog(t, a, d));

// ---------------------------------------------------------------- the presenter
function presenter(t) {
  const M = .42;
  const q = keys(t, [[S1 - .1, 0], [S1 + M, 1], [S5 - .05, 1], [S5 + .35, 0], [S6 - .1, 0], [S6 + M, 1], [S8 - .05, 1], [S8 + .35, 0], [S8b - .1, 0], [S8b + M, 1], [S10 - .1, 1], [S10 + .32, 0]]);
  const zoom = 1 + .05 * io(prog(t, 0, 2.8)) * (t < S1 ? 1 : 0) + (t > S10 ? .045 * io(prog(t, S10, 3.5)) : 0);
  const dim = keys(t, [[.3, 0], [.65, .66], [S1 - .1, .66], [S1 + .3, .55], [S5, .55], [S5 + .4, .5], [S6, .5], [S8, .55], [S8 + .3, .62], [S8b, .62], [S10, .55], [S10 + .3, .55]]);
  return { q, zoom, dim };
}

// ---------------------------------------------------------------- the hero
// r: radius; look [-1..1, -1..1]; lid 0 open .. 1 shut; mood: 'ok' | 'bad' | 'joy'
function agent(g, x, y, r, o = {}) {
  const t = o.t || 0, [lx, ly] = o.look || [0, 0], sq = o.squash || 0, col = o.mood === 'bad' ? RED : o.mood === 'joy' ? OK : '#7C8CFF';
  glowDot(g, x, y, r * 2.3, col, .34 * (o.glow ?? 1));
  g.save(); g.translate(x, y + r * sq); g.rotate(o.rot || 0); g.scale(1 + sq * .55, 1 - sq);
  const b = g.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r * 1.05); b.addColorStop(0, '#5A6072'); b.addColorStop(.45, '#262A35'); b.addColorStop(1, '#0F1117');
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = b; g.fill();
  g.lineWidth = r * .045; g.strokeStyle = 'rgba(255,255,255,.28)'; g.stroke();
  g.save(); g.beginPath(); g.arc(0, 0, r * .97, 0, 7); g.clip();
  const rim = g.createLinearGradient(0, r * .2, 0, r); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, col); g.globalAlpha *= .5; g.fillStyle = rim; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
  g.beginPath(); g.ellipse(-r * .32, -r * .62, r * .3, r * .13, -.5, 0, 7); g.fillStyle = 'rgba(255,255,255,.3)'; g.fill();
  const blink = (t % 2.7) < .11 ? .92 : 0, lid = Math.max(o.lid || 0, blink), ex = lx * r * .24, ey = ly * r * .2;
  for (const s of [-1, 1]) {
    const cx = s * r * .3 + ex, cy = ey, w = r * .25, h = r * .56 * (1 - lid * .88);
    g.fillStyle = '#fff'; g.shadowColor = 'rgba(255,255,255,.8)'; g.shadowBlur = r * .16;
    if (o.mood === 'joy') { g.lineWidth = r * .13; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); g.arc(cx, cy + r * .1, r * .17, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
    else { g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(w, h) / 2); g.fill();
      if (o.mood === 'bad') { g.shadowBlur = 0; g.fillStyle = '#1b1e27'; g.beginPath(); g.moveTo(cx - w, cy - h * .75); g.lineTo(cx + w, cy - h * .75); g.lineTo(cx + (s < 0 ? w : -w), cy - h * .05); g.lineTo(cx + (s < 0 ? -w : w), cy - h * .5); g.fill(); } }
    g.shadowBlur = 0;
  }
  g.restore();
}
// an app: its real mark on a white tile
function app(g, x, y, d, name, o = {}) {
  const k = o.k ?? 1; if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(o.rot || 0); g.globalAlpha *= o.a ?? 1;
  if (o.glow) glowDot(g, 0, 0, d * 1.15, o.glow, o.glowA ?? .5);
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = d * .16; g.shadowOffsetY = d * .06;
  const f = g.createLinearGradient(0, -d / 2, 0, d / 2); f.addColorStop(0, '#fff'); f.addColorStop(1, '#E3E6EE'); box(g, -d / 2, -d / 2, d, d, d * .24, f); g.shadowColor = 'transparent';
  logo(g, name, 0, 0, d * .6);
  if (o.done) { const q = o.done; at(g, d * .43, -d * .43, q, c => { c.beginPath(); c.arc(0, 0, d * .19, 0, 7); c.fillStyle = OK; c.fill(); c.lineWidth = d * .05; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-d * .08, 0); c.lineTo(-d * .02, d * .065); c.lineTo(d * .09, -d * .06); c.stroke(); }); }
  g.restore();
}
// the look's head: a white line, then a red plate sliding open under the second one
function head(g, t, a, b, y, t0, t1, tb = t0 + .25) {
  if (t < t0 || t > t1 + .2) return; const out = 1 - prog(t, t1, .2), sz = 62;
  g.save(); g.globalAlpha *= out; g.translate(0, -30 * (1 - out));
  a.split(' ').reduce((x, w, i, all) => { const full = width(g, a, sans(sz)), k = eo(prog(t, t0 + i * .07, .2)); text(g, w, x, y + 24 * (1 - k), { size: sz, align: 'left', alpha: k }); return x + width(g, w + ' ', sans(sz)); }, F.W / 2 - width(g, a, sans(sz)) / 2);
  if (b) { const w = width(g, b, sans(sz)) + 44, k = e5(prog(t, tb, .32)); if (k > 0) { g.save(); g.shadowColor = RED; g.shadowBlur = 36; box(g, F.W / 2 - w / 2, y + 42, w * k, 84, 14, RED); g.restore(); g.save(); g.beginPath(); g.rect(F.W / 2 - w / 2, y + 42, w * k, 84); g.clip(); text(g, b, F.W / 2, y + 86, { size: sz }); g.restore(); } }
  g.restore();
}
// the floor of the world: dots that travel with the camera, so every camera move is felt
function dots(g, cx, cy, s, a = 1) {
  const step = 54 * Math.pow(2, Math.round(-Math.log2(s))) * s, ox = (F.W / 2 - cx * s) % step, oy = (560 - cy * s) % step;
  g.fillStyle = `rgba(255,255,255,${.085 * a})`; for (let y = oy - step; y < 1160; y += step) for (let x = ox - step; x < F.W + step; x += step) g.fillRect(x - 1.5, y - 1.5, 3, 3);
  glowDot(g, 540, 520, 760, 'rgba(70,84,150,.35)', a);
}

// ================================================================ 1-2: MCP is the socket; then one call at a time
const APPS = [['Gmail', 232, said('gmail', S1), '#EA4335'], ['Slack', 540, said('slack', S1), '#36C5F0'], ['Notion', 848, said('notion', S1), '#ffffff']];
const CALLS = [[8.42, 9.12], [9.2, 9.8], [9.85, 10.5]];   // a call out and back, one after another
function sockets(g, t) {
  const o = prog(t, S3 - .12, .3); if (t < S1 - .1 || o >= 1) return;
  const cam = keys(t, [[S1, 1.12], [S1 + 1.2, 1], [8.3, 1], [8.8, 1.05], [S3, 1.09]]);
  dots(g, 0, 0, cam); g.save(); g.translate(540, 560); g.scale(cam * (1 + o * .5), cam * (1 + o * .5)); g.translate(-540, -560); g.globalAlpha *= 1 - o;
  const ay = 380, ry = 560, ty = 800, on = CALLS.findIndex(([a, b]) => t >= a && t < b), hd = t >= S2;
  const rk = e5(prog(t, S1 + .02, .45)), ak = pop(t, said('ai', S1) - .12);
  // cables
  APPS.forEach(([n, x, a, col], i) => { const k = eo(prog(t, a - .02, .28)); if (k <= 0) return; const lit = on === i;
    g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = lit ? RED : '#3A3F4D'; g.beginPath(); g.moveTo(x, ty - 90); g.lineTo(x, lerp(ty - 90, ry + 50, k)); g.stroke();
    box(g, x - 24, lerp(ty - 120, ry + 42, k), 48, 34, 9, '#C9CEDB'); });
  { const k = eo(prog(t, said('ai', S1), .3)); if (k > 0) { g.lineWidth = 13; g.strokeStyle = on >= 0 ? RED : '#3A3F4D'; g.beginPath(); g.moveTo(540, ay + 60); g.lineTo(540, lerp(ay + 60, ry - 46, k)); g.stroke(); } }
  // the socket itself
  g.save(); g.shadowColor = RED; g.shadowBlur = 50 + (APPS.some(([, , a]) => t > a + .22 && t < a + .5) ? 50 : 0); const rw = 860 * rk;
  const rg = g.createLinearGradient(0, ry - 48, 0, ry + 48); rg.addColorStop(0, '#FF5563'); rg.addColorStop(1, '#D9162A'); box(g, 540 - rw / 2, ry - 48, rw, 96, 30, rg); g.restore();
  if (rk > .5) text(g, 'MCP', 540, ry + 3, { size: 66, alpha: prog(rk, .5, .5), track: 6 });
  // the empty sockets, waiting, from "use apps" on
  APPS.forEach(([n, x, a], i) => { const k = pop(t, said('use', S1) - .1 + i * .1, .4) * (1 - prog(t, a - .1, .15)); if (k > 0) at(g, x, ty, k, c => { c.setLineDash([16, 13]); c.lineDashOffset = -t * 40; box(c, -84, -84, 168, 168, 42, 'rgba(255,255,255,.03)', '#4A5064', 4); c.setLineDash([]); text(c, '+', 0, -2, { size: 76, weight: 700, color: '#5B627A' }); }); });
  // apps
  const LT = [said('gets', S2), said('list', S2), said('tools', S2)];
  APPS.forEach(([n, x, a, col], i) => { const q = prog(t, LT[i] - .03, .42), hopY = q > 0 && q < 1 ? 58 * Math.sin(Math.PI * q) : 0; if (q > 0 && q < 1) glowDot(g, x, ty, 190, '#7C8CFF', Math.sin(Math.PI * q)); const k = pop(t, a - .14, .5), lit = on === i, wait = hd && t > 8.4 && !lit && t < CALLS[i][0], done = t > CALLS[i][1] ? pop(t, CALLS[i][1], .4) : 0;
    app(g, x, ty + 120 * (1 - Math.min(1, k)) - (lit ? 8 : 0) - hopY * .45, 176, n, { k: k * (lit ? 1.08 : 1), glow: lit ? RED : col, glowA: lit ? .75 : .28, a: wait ? .38 : 1, done }); });
  // the agent looks where the call is
  const tgt = on >= 0 ? APPS[on][1] : t > S2 && t < 8.3 ? APPS[clamp(Math.floor((t - S2 - .4) / .36), 0, 2)][1] : t > 5.3 && t < S2 ? APPS[t < 5.8 ? 0 : t < 6.3 ? 1 : 2][1] : 540;
  agent(g, 540, ay + 6 * Math.sin(t * 2.4), 84 * ak, { t, look: [clamp((tgt - 540) / 300, -1, 1), t > 4.8 ? .75 : 0], mood: 'ok' });
  // the call: a packet there and back
  if (on >= 0) { const [a, b] = CALLS[on], u = prog(t, a, b - a), v = u < .5 ? io(u * 2) : 1 - io(u * 2 - 1), x = APPS[on][1], pts = [[540, ay + 84], [540, ry], [x, ry], [x, ty - 100]];
    const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), T = L.reduce((p, q) => p + q, 0);
    for (let j = 7; j >= 0; j--) { let d = clamp(v - j * .022 * (u < .5 ? 1 : -1)) * T, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++]; const f = L[i] ? d / L[i] : 0, px = lerp(pts[i][0], pts[i + 1][0], f), py = lerp(pts[i][1], pts[i + 1][1], f);
      g.beginPath(); g.arc(px, py, 17 - j * 1.6, 0, 7); g.fillStyle = `rgba(255,255,255,${1 - j * .12})`; g.fill(); if (!j) glowDot(g, px, py, 90, '#fff', .7); } }
  g.restore();
  head(g, t, 'It uses them', 'one by one', 100, 8.95, S3 - .15, said('one', 9.5) - .05);
}

// ================================================================ 3: the road of stops
const GAP = 620, ROWS = 6, PER = 7, RH = 640, NAMES = ['Gmail', 'Slack', 'Notion', 'GitHub', 'Google Drive', 'Figma', 'Stripe', 'Linear', 'Jira', 'Google Calendar', 'Zoom', 'Trello', 'Airtable', 'Dropbox'];
const LEN = GAP * PER, RAD = RH / 2;
// a point on the serpentine at distance d (row by row, half circles between them)
function road(d) { const seg = LEN + Math.PI * RAD, r = Math.floor(d / seg), u = d - r * seg, dir = r % 2 ? -1 : 1;
  if (u <= LEN) return [dir > 0 ? u : LEN - u, r * RH]; const a = (u - LEN) / RAD; return [(dir > 0 ? LEN : 0) + dir * Math.sin(a) * RAD, r * RH + RAD - Math.cos(a) * RAD]; }
const TOTAL = ROWS * LEN + (ROWS - 1) * Math.PI * RAD, NST = Math.floor(TOTAL / GAP);
const D0 = GAP * .35, D1 = GAP * 1.02, D2 = GAP * 2.02;
const stopAt = [said('stop', S3), said('stop', 12.2)], syncAt = [said('sync', S3), said('sync', 13)];
const agentD = t => keys(t, [[S3, D0], [S3 + .06, D0], [stopAt[0] - .02, D1, 'io'], [12.0, D1], [stopAt[1] - .02, D2, 'io'], [13.95, D2], [14.7, D2 + GAP, 'io'], [15.0, D2 + GAP], [15.7, D2 + 2 * GAP, 'io']]);
function crawl(g, t) {
  if (t < S3 - .15 || t > S4 + .75) return;
  const inn = prog(t, S3 - .15, .3), d = agentD(t), [ax, ay] = road(d);
  const wide = io(prog(t, 14.25, .95)), dive = ease.in(prog(t, S4, .62));
  let s = lerp(1.42, .178, wide), cx = lerp(ax + 130, LEN / 2, wide), cy = lerp(ay - 175, (ROWS - 1) * RH / 2 - 110, wide);
  if (dive > 0) { s = s * Math.pow(30, dive); const k = Math.min(1, dive * 1.8); cx = lerp(cx, ax, k); cy = lerp(cy, ay - 120, k); }
  g.save(); g.globalAlpha *= inn; dots(g, cx, cy, Math.min(s, 1.4)); g.translate(540, 600); g.scale(s, s); g.translate(-cx, -cy);
  // the road, a dash of light where it has been walked
  const path = (a, b) => { g.beginPath(); for (let i = 0; i <= 260; i++) { const p = road(lerp(a, b, i / 260)); i ? g.lineTo(...p) : g.moveTo(...p); } };
  const seen = lerp(D2 + GAP * 3, TOTAL, wide); g.lineCap = 'round'; path(-GAP * 1.5 < 0 ? 0 : 0, seen); g.lineWidth = 46; g.strokeStyle = '#1B1E27'; g.stroke(); g.lineWidth = lerp(5, 14, wide); g.strokeStyle = '#3B4152'; g.setLineDash([30, 34]); g.stroke(); g.setLineDash([]);
  path(0, d); g.lineWidth = lerp(8, 26, wide); g.strokeStyle = '#7C8CFF'; g.stroke();
  for (let i = 1; i <= NST; i++) {
    const p = road(i * GAP), born = i <= 5 ? S3 - .3 : 14.4 + (i / NST) * .95, k = i <= 5 ? 1 : pop(t, born, .35); if (k <= 0 || i * GAP > TOTAL) continue;
    if (p[0] < -20 || p[0] > LEN + 20) continue;
    const hit = i <= 2 ? stopAt[i - 1] : null, passed = d > i * GAP - GAP * .1 + (i <= 2 ? 0 : 0), big = lerp(1, 1.5, wide);
    g.save(); g.globalAlpha *= 1 - Math.min(1, dive * 2.2);
    app(g, p[0], p[1] - lerp(292, 225, wide), lerp(158, 225, wide), NAMES[(i - 1) % NAMES.length], { k, done: hit ? (t > hit - .15 ? pop(t, hit - .15, .35) : 0) : (d > i * GAP ? 1 : 0), a: 1 });
    // the barrier after it: slams on "stop", lifts when the sync is over
    const dirn = Math.floor(i * GAP / (LEN + Math.PI * RAD)) % 2 ? -1 : 1, bx = p[0] + dirn * 125;
    let down = 1; if (i <= 2) down = keys(t, [[hit - .06, 0], [hit + .05, 1, 'in'], [i === 1 ? 11.94 : 13.9, 1], [i === 1 ? 12.08 : 14.1, 0]]); else if (d > i * GAP + 60) down = 0;
    g.save(); g.translate(bx, p[1]); g.scale(k * big, k * big); box(g, -13, -100, 26, 124, 8, '#D5D9E4');
    g.translate(0, -82); g.rotate(lerp(-1.25, 0, down) * dirn * -1 * -1); g.shadowColor = RED; g.shadowBlur = down > .5 ? 26 : 0; box(g, -15, -17, 30, 178, 12, RED); g.shadowBlur = 0; for (const yy of [28, 84, 140]) { g.fillStyle = '#fff'; g.fillRect(-15, yy - 12, 30, 24); }
    g.restore(); g.restore();
  }
  // the agent rolls, brakes against the barrier, waits
  const near = stopAt.findIndex((h, i) => t >= h - .02 && t < (i ? 13.95 : 12.0)), h = near >= 0 ? stopAt[near] : 0, sq = near >= 0 ? .2 * Math.exp(-(t - h) * 9) * Math.cos((t - h) * 26) : 0, moving = near < 0 && t < 14.3;
  const lid = near >= 0 ? .62 * io(prog(t, syncAt[near] - .05, .25)) : 0, ar = lerp(88, 150, wide) * lerp(1, .8, Math.min(1, dive * 3));
  if (near >= 0 && t > syncAt[near] - .1) { const k = pop(t, syncAt[near] - .1, .3), rot = t * 6; g.save(); g.translate(ax, ay - 88); g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(0, 0, 124 * k, 0, 7); g.stroke(); g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, 124 * k, rot, rot + 1.7); g.stroke(); g.restore(); }
  agent(g, ax, ay - ar, ar, { t, look: [near >= 0 ? .5 : .9, near >= 0 ? -.1 : 0], lid, squash: Math.max(0, sq), rot: moving ? .1 : 0, mood: 'ok' });
  g.restore();
  { const k = prog(t, S4 + .5, .2); if (k > 0) { g.fillStyle = `rgba(6,6,7,${k})`; g.fillRect(0, 0, 1080, 1160); } }
  // the words of the wait, over the road
  [['STOP', stopAt[0], 11.62], ['SYNC…', syncAt[0], 11.98], ['STOP', stopAt[1], 13.13], ['SYNC…', syncAt[1], 13.85]].forEach(([w, a, b]) => { if (t < a - .04 || t > b) return; const k = pop(t, a - .04, .3), red = w === 'STOP';
    at(g, red ? 822 : 800, 470, (red ? 1 : .8) * (.7 + .3 * k), c => { c.save(); if (red) { c.shadowColor = RED; c.shadowBlur = 50; } const w2 = width(c, w, sans(120)) + 80; box(c, -w2 / 2, -84, w2, 168, 34, red ? RED : '#20242F'); c.restore(); text(c, w, 0, 5, { size: 120, track: -2 }); }, red ? -.035 : 0); });
  if (t > 14.8 && dive < .2) { const k = pop(t, said('dozens', 14) + .02, .4); at(g, 540, 150, .8 + .2 * k, c => { c.shadowColor = '#000'; c.shadowBlur = 40; text(c, 'dozens of stops', 0, 0, { font: serif(128) }); }, 0, Math.min(1, k) * (1 - prog(t, S4 - .1, .2))); }
}

// ================================================================ 4: inside its memory
const TOOLS = [['Gmail', 'send_email', 'to, subject, body, cc, bcc'], ['Slack', 'post_message', 'channel, text, thread_ts'], ['Notion', 'create_page', 'parent, properties, children'], ['GitHub', 'create_pull_request', 'owner, repo, head, base'], ['Google Drive', 'search_files', 'query, page_size, fields'], ['Figma', 'get_file', 'file_key, node_ids, depth'], ['Stripe', 'create_invoice', 'customer, due_date'], ['Linear', 'create_issue', 'team, title, assignee'], ['Jira', 'search_issues', 'jql, max_results, expand'], ['Zoom', 'create_meeting', 'topic, start_time'], ['Google Calendar', 'list_events', 'calendar_id, time_min'], ['Airtable', 'update_records', 'base_id, table, records'], ['Trello', 'add_card', 'list_id, name, due'], ['Dropbox', 'upload_file', 'path, mode, contents']];
function toolRow(g, i, x, y, w, h, o = {}) {
  const [n, f, a] = TOOLS[i % TOOLS.length]; box(g, x, y, w, h, 16, o.fill || '#1D212B', o.edge || '#323848', 2);
  const d = h * .66; box(g, x + 12, y + (h - d) / 2, d, d, d * .24, '#fff'); logo(g, n, x + 12 + d / 2, y + h / 2, d * .64);
  const fs = h * .4; text(g, f, x + d + 30, y + h / 2, { font: mono(fs), align: 'left', color: WH }); const fw = width(g, f, mono(fs));
  g.save(); g.beginPath(); g.rect(x, y, w - 16, h); g.clip(); text(g, `(${a})`, x + d + 36 + fw, y + h / 2, { font: mono(fs * .82), align: 'left', color: '#737B8E' }); g.restore();
}
function memory(g, t) {
  if (t < S4 + .44 || t > S5 + .45) return; const k = e5(prog(t, S4 + .46, .5)), P = { x: lerp(440, 60, k), y: lerp(480, 292, k), w: lerp(200, 960, k), h: lerp(200, 566, k) };
  const out = ease.in(prog(t, S5 - .05, .35)); dots(g, 0, 0, 1, k); g.save(); g.globalAlpha *= Math.min(1, k * 2) * (1 - out); g.translate(540, 620); g.scale(1 - out * .5, 1 - out * .5); g.translate(-540, -620);
  const full = 7, rh = 68, gap = 9, t0 = said('full', S4) - .05, tA = said('before', S4), shake = t > tA + .75 && t < S5 ? Math.sin(t * 60) * 5 * Math.exp(-((t - tA - .75) % .45) * 9) : 0;
  const lit = clamp((t - t0) / 2.2); g.translate(shake, 0);
  g.save(); g.shadowColor = lit > .92 ? RED : '#7C8CFF'; g.shadowBlur = 44; box(g, P.x, P.y, P.w, P.h, 46, '#0E1016', lit > .92 ? RED : '#5966B8', 5); g.restore();
  g.save(); g.beginPath(); g.roundRect(P.x + 4, P.y + 4, P.w - 8, P.h - 8, 42); g.clip();
  // definitions pour in and pile up from the bottom, then keep coming and push the pile up
  const n = 34, each = 2.35 / n, bottom = P.y + P.h - 22 - (t > tA ? 0 : 0);
  const cnt = clamp((t - t0) / each, 0, n), scroll = Math.max(0, cnt - full + 1);
  for (let i = 0; i < n; i++) { const b = t0 + i * each; if (t < b) break; const slot = i - scroll; if (slot < -1.5) continue; const land = io(prog(t, b, .2)), y = lerp(P.y - 90, P.y + 22 + (i >= full ? Math.min(slot, full - 1) : i) * (rh + gap) * 1, i < full ? 1 : land);
    const yy = i < full ? lerp(P.y + P.h + 20, P.y + 22 + (i - scroll) * (rh + gap), land) : lerp(P.y + P.h + 20, P.y + 22 + slot * (rh + gap), land); toolRow(g, i, P.x + 22, yy, P.w - 44, rh, { fill: lit > .92 ? '#2A161B' : '#1D212B', edge: lit > .92 ? '#6B2630' : '#323848' }); }
  g.restore();
  // the question that finds no room
  if (t > tA - .1) { const u = t - tA, bump = keys(t, [[tA - .1, 1250], [tA + .3, 872, 'out'], [tA + .62, 872], [tA + .75, 846, 'in'], [tA + .9, 884, 'out'], [tA + 1.12, 846, 'in'], [tA + 1.35, 890, 'out'], [S5, 890]]);
    const y = Math.min(bump, 1300) - 55; g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 40; box(g, 130, y, 820, 108, 54, '#F6F7FA'); g.restore(); text(g, u > .74 ? 'no room for your question' : 'Ask anything…', 184, y + 56, { size: 44, weight: 700, align: 'left', color: u > .74 ? RED : '#7A8091' }); g.beginPath(); g.arc(890, y + 54, 36, 0, 7); g.fillStyle = u > .74 ? RED : '#121212'; g.fill(); g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.beginPath(); if (u > .74) { g.moveTo(877, y + 41); g.lineTo(903, y + 67); g.moveTo(903, y + 41); g.lineTo(877, y + 67); } else { g.moveTo(890, y + 70); g.lineTo(890, y + 38); g.moveTo(876, y + 52); g.lineTo(890, y + 38); g.lineTo(904, y + 52); } g.stroke(); }
  g.restore();
  g.save(); g.globalAlpha *= 1 - out; head(g, t, 'Its memory is full', 'before you ask', 125, said('takes', S4) - .05, S5 - .1, tA - .05); g.restore();
}

// ================================================================ 5: the program
const CODE = [['Gmail', [['mails', WH], [' = gmail.', MUT], ['search', '#8EA2FF'], ['("invoices")', '#7EE2A8']]], [null, [['rows', WH], ['  = ', MUT], ['totals', '#8EA2FF'], ['(mails)', MUT]]], ['Notion', [['notion.', MUT], ['add_rows', '#8EA2FF'], ['(rows)', MUT]]], ['Slack', [['slack.', MUT], ['post', '#8EA2FF'], ['("Done")', '#7EE2A8']]]];
const LN = CODE.map(([, p]) => p.reduce((a, [s]) => a + s.length, 0)), CH = LN.reduce((a, b) => a + b, 0), TY0 = said('writes', S6) - .1, TY1 = said('task', 25) + .1;
function program(g, t) {
  if (t < S6 - .1 || t > S8 + .4) return; const eK = e5(prog(t, 22.72, .42)), run0 = said('runs', S7) - .12, each = .16, fold = io(prog(t, 27.62, .42));
  dots(g, 0, -40 * prog(t, S6, 8), 1);
  // the old way: a pile of definitions, struck out and crushed into one bar
  const kill = said('tools', S6);
  if (t < 23.05) { const cr = ease.in(prog(t, 22.52, .3)); g.save(); g.globalAlpha *= 1 - prog(t, 22.8, .15); for (let i = 0; i < 6; i++) { const k = eo(prog(t, S6 + .22 + i * .05, .3)); if (k <= 0) continue; const y0 = 330 + i * 92, y = lerp(y0, 560, cr); toolRow(g, i, 110, lerp(y0 + 300, y, k), 860, 78); }
    const sk = eo(prog(t, kill, .22)); if (sk > 0 && cr < 1) { g.globalAlpha *= 1 - cr; g.lineWidth = 26; g.lineCap = 'round'; g.strokeStyle = RED; g.shadowColor = RED; g.shadowBlur = 40; g.beginPath(); g.moveTo(130, 860); g.lineTo(lerp(130, 950, sk), lerp(860, 350, sk)); g.stroke(); } g.restore(); }
  head(g, t, 'No tool list.', 'Just code', 140, S6 + .15, S7 - .1, said('code', S6) - .05);
  if (eK <= 0) return;
  const E = { x: 70, y: 400, w: 940, h: 510 }, s = lerp(1, .36, fold), ex = 540, ey = lerp(655, 800, fold), breath = 1 + .02 * prog(t, TY0, 3);
  // the agent sits on the window and watches the lines; while the program runs it shuts its eyes: it sees none of it
  const sees = said('sees', S7), ans = said('final', S7) - .12;
  g.save(); g.translate(ex, ey); g.scale(s * breath, s * breath * lerp(.04, 1, eK)); g.translate(-540, -655);
  g.save(); g.shadowColor = t > run0 ? OK : '#7C8CFF'; g.shadowBlur = 50; box(g, E.x, E.y, E.w, E.h, 36, '#0E1016', t > run0 && t < 27.62 ? OK : '#5966B8', 4); g.restore();
  text(g, 'task.py', E.x + 44, E.y + 50, { font: mono(32), align: 'left', color: MUT });
  if (t > run0 - .1) { const k = pop(t, run0 - .1, .3); at(g, E.x + E.w - 90, E.y + 50, k, c => { c.beginPath(); c.arc(0, 0, 28, 0, 7); c.fillStyle = OK; c.fill(); c.fillStyle = '#0B0C10'; c.beginPath(); c.moveTo(-8, -13); c.lineTo(14, 0); c.lineTo(-8, 13); c.fill(); }); }
  let left = Math.floor(CH * prog(t, TY0, TY1 - TY0)); const typed = left;
  CODE.forEach(([n, parts], i) => { const y = E.y + 138 + i * 98, ln = LN[i], rk = prog(t, run0 + i * each, .14), done = t > run0 + i * each + .12, hot = t > run0 + i * each && t < run0 + (i + 1) * each;
    if (hot || (left > 0 && left < ln && t < TY1)) box(g, E.x + 16, y - 45, E.w - 32, 90, 18, hot ? 'rgba(54,211,153,.24)' : 'rgba(124,140,255,.13)');
    if (left > 0) { if (n) { box(g, E.x + 40, y - 31, 62, 62, 16, '#fff'); logo(g, n, E.x + 71, y, 40); } else text(g, '·', E.x + 71, y, { size: 50, color: MUT }); }
    let x = E.x + 128, rest = left; const cw = width(g, 'm', mono(37));
    for (const [str, col] of parts) { const q = str.slice(0, Math.max(0, rest)); rest -= str.length; if (q) text(g, q, x, y + 2, { font: mono(37), align: 'left', color: col }); x += q.length * cw; }
    if (left > 0 && left < ln) { g.fillStyle = '#fff'; g.fillRect(x + 4, y - 26, 5, 52); }
    if (done) at(g, E.x + E.w - 62, y, pop(t, run0 + i * each + .12, .3), c => { c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = OK; c.beginPath(); c.moveTo(-17, 0); c.lineTo(-4, 14); c.lineTo(19, -15); c.stroke(); });
    left -= ln; });
  g.restore();
  const aK = pop(t, 23.2, .45), aR = lerp(76, 120, fold), axx = lerp(840, 540, fold), ayy = lerp(E.y - 58, 345, fold) + 4 * Math.sin(t * 2.6), shut = t > run0 + .1 && t < ans + .25, joy = t > ans + .3;
  // the answer flies up out of the folded program
  const fly = io(prog(t, ans, .34));
  if (t > ans) { const y = lerp(800, 610, fly), k = lerp(.2, 1, e5(prog(t, ans, .36))); at(g, 540, y, k, c => { c.shadowColor = 'rgba(255,255,255,.45)'; c.shadowBlur = 46; box(c, -400, -74, 800, 148, 40, '#fff'); c.shadowBlur = 0; c.beginPath(); c.arc(-326, 0, 36, 0, 7); c.fillStyle = OK; c.fill(); c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-343, 1); c.lineTo(-331, 14); c.lineTo(-309, -13); c.stroke(); text(c, 'Done. Invoices are in Notion.', -270, 3, { size: 44, align: 'left', color: '#121212', maxW: 630 }); }); }
  agent(g, axx, ayy, aR * aK, { t, look: [t < 26 ? -.8 : 0, joy ? -.1 : t < 26 ? .85 : .2], lid: shut ? 1 : 0, mood: joy ? 'joy' : 'ok' });
}

// ================================================================ 6: clicks against code
function race(g, t) {
  if (t < S8b - .1 || t > S9 + .3) return; const o = prog(t, S9 - .05, .25), inn = eo(prog(t, S8b - .05, .35)); dots(g, 0, 0, 1);
  g.save(); g.globalAlpha *= inn * (1 - o); g.translate(0, 60 * (1 - inn));
  const lane = (y, name, col, doneOf, extra) => { text(g, name, 74, y - 142, { font: serif(74), align: 'left', color: col }); for (let i = 0; i < 6; i++) { const x = 140 + i * 160, d = doneOf(i); app(g, x, y, 136, NAMES[i], { a: d > 0 ? 1 : .3, done: d, k: 1 + .1 * Math.sin(Math.PI * clamp(d)) }); } extra && extra(); };
  const c0 = 31.45; lane(395, 'writing code', '#fff', i => pop(t, c0 + i * .035, .3), () => { const k = prog(t, c0 - .06, .36); if (k > 0 && k < 1) { const x = lerp(-60, 1140, k), q = g.createLinearGradient(x - 420, 0, x, 0); q.addColorStop(0, 'rgba(124,140,255,0)'); q.addColorStop(1, 'rgba(190,200,255,.95)'); g.fillStyle = q; g.fillRect(x - 420, 312, 420, 166); } });
  const cl = i => 31.95 + i * .47; lane(770, 'clicking tools', MUT, i => i < 3 ? pop(t, cl(i), .3) : 0);
  const cur = keys(t, [[31.3, [430, 960]], [cl(0) - .05, [158, 800], 'io'], [cl(0) + .12, [158, 800]], [cl(1) - .05, [318, 800], 'io'], [cl(1) + .12, [318, 800]], [cl(2) - .05, [478, 800], 'io'], [cl(2) + .12, [478, 800]], [cl(3), [638, 800], 'io']]);
  const press = [0, 1, 2].some(i => Math.abs(t - cl(i)) < .07) ? .86 : 1; [0, 1, 2].forEach(i => { const k = prog(t, cl(i), .35); if (k > 0 && k < 1) { g.lineWidth = 6; g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.beginPath(); g.arc(158 + i * 160, 800, 20 + 70 * eo(k), 0, 7); g.stroke(); } });
  at(g, cur[0], cur[1], 3.5 * press, c => { c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 16; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 24); c.lineTo(6, 18.5); c.lineTo(10, 27); c.lineTo(14, 25); c.lineTo(10.2, 17); c.lineTo(18, 16.5); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.shadowBlur = 0; c.lineWidth = 1.6; c.strokeStyle = '#121212'; c.stroke(); });
  g.restore();
}

// ================================================================ 7: Cloudflare, the real page; then what it did to the memory
const A = 'articles/m0033.33-0/';
function cloudflare(g, t) {
  if (t < S9 - .05 || t > S10 + .4) return; const o = ease.in(prog(t, S10 - .14, .24)), turn = io(prog(t, 34.95, .5)); dots(g, 0, 0, 1);
  g.save(); g.globalAlpha *= 1 - o;
  if (turn < 1) { const k = e5(prog(t, S9 - .02, .45)); at(g, 540, lerp(1100, 565, k) - 640 * turn, lerp(.86, 1, k) * (1 + .03 * prog(t, S9, 1.7)), c => { const w = 940, top = F.IMG[A + 'top.png'], hd = F.IMG[A + 'head.png'], th = w * top.height / top.width, hw = w - 90, hh = hw * hd.height / hd.width, h = 74 + th + hh + 90;
      c.shadowColor = 'rgba(255,106,0,.5)'; c.shadowBlur = 80; box(c, -w / 2, -h / 2, w, h, 34, '#fff'); c.shadowBlur = 0; c.save(); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 34); c.clip(); c.fillStyle = '#ECEEF2'; c.fillRect(-w / 2, -h / 2, w, 74); box(c, -w / 2 + 30, -h / 2 + 14, w - 60, 46, 23, '#fff'); text(c, 'blog.cloudflare.com', 0, -h / 2 + 38, { size: 27, weight: 700, color: '#4A5060' }); c.drawImage(top, -w / 2, -h / 2 + 74, w, th); c.drawImage(hd, -w / 2 + 45, -h / 2 + 74 + th + 40, hw, hh); c.restore(); }, lerp(.05, 0, k)); }
  if (turn > 0) { const fit0 = said('fitting', S9), sm = said('taking', 37), sq = e5(prog(t, sm + .08, .4)), drop = prog(t, sm + .3, .34), x = 215, w = 650, y = 640, h = 290;
    g.translate(0, lerp(1100, 0, turn));
    const hits = [fit0 - .12, fit0 + .42, fit0 + .9, fit0 + 1.3], hop = [150, 95, 50], n = hits.filter(q => t >= q).length, bad = n > 0 && t < sm + .08;
    let up = n === 0 ? 1900 * (1 - Math.pow(prog(t, 34.95, hits[0] - 34.95), 2.2)) : n < 4 ? hop[n - 1] * 4 * prog(t, hits[n - 1], hits[n] - hits[n - 1]) * (1 - prog(t, hits[n - 1], hits[n] - hits[n - 1])) : 0;
    const jolt = n ? 12 * Math.exp(-(t - hits[n - 1]) * 12) : 0, col = bad ? RED : sq > .5 ? OK : '#7C8CFF';
    // the memory: a box open at the top
    g.save(); g.translate(0, t < sm ? jolt : 0); g.shadowColor = col; g.shadowBlur = 40; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.fillStyle = '#0E1016'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + h - 44); g.quadraticCurveTo(x, y + h, x + 44, y + h); g.lineTo(x + w - 44, y + h); g.quadraticCurveTo(x + w, y + h, x + w, y + h - 44); g.lineTo(x + w, y); g.fill(); g.stroke(); g.restore();
    text(g, "the AI's memory", 540, y + lerp(150, 95, sq), { font: serif(84), color: '#fff', alpha: sq > 0 ? 1 - sq * .35 : 1 });
    // the whole API lands on it, wider than the box, bounces and stays outside; then it is one small tile at the bottom
    const bw = lerp(960, 104, sq), bh = lerp(270, 104, sq), cyy = lerp(y - 12 - 135 - up, 480, sq), fy = lerp(cyy, y + h - 74, drop * drop) - (drop >= 1 ? 26 * Math.abs(Math.sin((t - sm - .64) * 9)) * Math.exp(-(t - sm - .64) * 5) : 0);
    at(g, 540, fy, 1, c => { c.shadowColor = '#FF6A00'; c.shadowBlur = 46; const gr = c.createLinearGradient(0, -bh / 2, 0, bh / 2); gr.addColorStop(0, '#FF8A2B'); gr.addColorStop(1, '#F24E00'); box(c, -bw / 2, -bh / 2, bw, bh, 34, gr); c.shadowBlur = 0;
      if (sq < .5) { c.globalAlpha *= 1 - sq * 2; c.scale(bw / 960, bw / 960); logo(c, 'Cloudflare', -345, 0, 176); text(c, 'every tool', -220, -30, { size: 92, align: 'left', track: -3 }); for (let i = 0; i < 2; i++) box(c, -216, 45 + i * 34, 600 - i * 180, 16, 8, 'rgba(255,255,255,.55)'); }
      else logo(c, 'Cloudflare', 0, 0, 108); }, n && t < sm ? .025 * Math.sin((t - hits[n - 1]) * 14) * Math.exp(-(t - hits[n - 1]) * 5) : 0);
    { const k = pop(t, sm + .4, .4); if (k > 0) at(g, 540, 350, .8 + .2 * k, c => { text(c, '~1,000', 0, 0, { size: 230, track: -8 }); text(c, 'tokens', 0, 168, { font: serif(110), color: '#C9CEDB' }); }, 0, Math.min(1, k)); }
  }
  g.restore();
}

// ================================================================ type behind her head
// letters as an outline only: the stroke, with the inside of the glyphs cut out (overlapping contours leave no lines)
let OUT = null;
function outline(g, s, sz, track, lw) {
  if (!OUT) { OUT = document.createElement('canvas'); OUT.width = 1080; OUT.height = 500; const c = OUT.getContext('2d'); text(c, s, 540, 250, { size: sz, track, color: null, stroke: '#fff', lw: lw * 2 }); c.globalCompositeOperation = 'destination-out'; text(c, s, 540, 250, { size: sz, track }); }
  g.drawImage(OUT, -540, -250);
}
function behind(g, t) {
  if (t < S1 + .25) { // SLOW: outlined at once, filled like a progress bar that sticks
    const k = eo(prog(t, .3, .3)), out = prog(t, S1 - .1, .25); if (k > 0) { const f = keys(t, [[1.05, 0], [1.25, .27, 'out'], [1.45, .27], [1.62, .5, 'out'], [1.82, .5], [2.1, 1, 'io']]), sz = 344, y = 285;
      g.save(); g.globalAlpha *= k * (1 - out); g.translate(540, y + 60 * (1 - k)); outline(g, 'SLOW', sz, -10, 7); const w = width(g, 'SLOW', sans(sz)) - 30;
      g.save(); g.beginPath(); g.rect(-w / 2 - 20, -260, (w + 40) * f, 520); g.clip(); text(g, 'SLOW', 0, 0, { size: sz, track: -10, color: RED, glow: RED, glowR: 60 }); g.restore(); g.restore(); } }
  if (t > S5 && t < S6 + .35) { const k = e5(prog(t, said('better', S5) - .12, .4)), out = prog(t, S6 - .05, .25); if (k > 0) { g.save(); g.globalAlpha *= Math.min(1, k * 1.5) * (1 - out); text(g, 'a better way', 540, lerp(420, 285, k), { font: serif(232), color: '#fff', maxW: 1010 }); g.restore(); } }
  if (t > S8 - .05 && t < S8b + .35) { const inn = prog(t, S8, .3), out = prog(t, S8b - .05, .25), rows = ['mails = gmail.search("invoices")', 'for m in mails: total(m)', 'notion.add_rows(rows)', 'if row.paid: skip(row)', 'slack.post("Done")', 'calendar.add(event)', 'return sum(totals)', 'files = drive.list("Q4")'];
    g.save(); g.globalAlpha *= inn * (1 - out); for (let i = 0; i < 26; i++) { const y = ((i * 78 - (t - S8) * 640) % 2028 + 2028) % 2028 - 60, s = rows[(i * 5) % rows.length], x = 40 + (i * 137) % 260; text(g, s, x, y, { font: mono(52), align: 'left', color: i % 3 ? 'rgba(150,166,255,.75)' : 'rgba(126,226,168,.9)', decor: true }); } g.restore(); }
  if (t > S10 - .05) { const k = e5(prog(t, S10 + .16, .36)), die = said('is', 41.4), one = said('one', 40.8), up = io(prog(t, one - .25, .35));
    if (up < 1) { g.save(); g.globalAlpha *= Math.min(1, k * 1.6) * (1 - up); text(g, 'MCP', 540, lerp(420, 285, k) - 120 * up, { size: 400, track: 4, color: '#fff', glow: 'rgba(255,255,255,.5)', glowR: 50 }); g.restore(); }
    if (up > 0) { const st = e5(prog(t, die - .06, .22)), fall = ease.in(prog(t, die + .25, .5)); g.save(); g.translate(540, 200); g.rotate(-.05 * fall); g.globalAlpha *= up; text(g, 'one by one', 0, 60 * (1 - up), { size: 208, track: -8, color: '#fff', alpha: 1 - .35 * st, maxW: 1000 });
      if (st > 0) { g.lineWidth = 30; g.lineCap = 'round'; g.strokeStyle = RED; g.shadowColor = RED; g.shadowBlur = 50; g.beginPath(); g.moveTo(-500, 26); g.lineTo(lerp(-500, 500, st), lerp(26, -14, st)); g.stroke(); } g.restore(); } }
}
const cues = [];
const LTc = () => [['gets', 0], ['list', 1], ['tools', 2]].forEach(([w]) => cue(said(w, S2) - .02, 'tick', .7));
const cue = (tt, name, g = 1) => cues.push({ t: +tt.toFixed(3), name, g });
cue(.3, 'whoosh-soft', .5); LTc(); cue(1.02, 'click', .5); cue(1.62, 'click', .5); cue(2.18, 'click', .4);
cue(S1 - .12, 'whoosh', .9); APPS.forEach(([, , a]) => { cue(a - .12, 'pop', .8); cue(a + .2, 'plug', .9); });
CALLS.forEach(([a, b]) => { cue(a, 'whoosh-quiet', .5); cue(b - .02, 'tick', .7); });
cue(S3 - .2, 'whoosh', .7); stopAt.forEach(a => cue(a - .02, 'slam', 1)); syncAt.forEach(a => cue(a, 'scroll', .5)); cue(14.35, 'whoosh-long', .8); for (let i = 0; i < 9; i++) cue(14.5 + i * .1, 'pop', .3);
cue(S4, 'whoosh-long', 1); cue(said('full', S4) - .05, 'scroll', .9); cue(said('before', S4) + .7, 'slam', .7); cue(said('before', S4) + 1.08, 'slam', .5);
cue(S5 - .1, 'whoosh', 1); cue(said('better', S5) - .1, 'chime', .5); cue(S6 - .12, 'whoosh', .8); cue(said('tools', S6), 'rip', .5); cue(22.55, 'whoosh-quiet', .7); cue(23.2, 'pop', .8); cue(TY0, 'typing', .8);
for (let i = 0; i < 4; i++) cue(said('runs', S7) - .12 + i * .16 + .1, 'tick', .8); cue(27.6, 'whoosh-quiet', .7); cue(said('final', S7) - .12, 'pop-big', .9); cue(said('final', S7) + .15, 'chime', .6);
cue(S8 - .08, 'whoosh', 1); cue(S8 + .15, 'typing', .5); cue(S8b - .12, 'whoosh', .8); cue(31.42, 'whoosh-fast', .7); [0, 1, 2].forEach(i => cue(31.95 + i * .47, 'click', 1));
cue(S9 - .08, 'whoosh', .8); cue(34.95, 'whoosh-soft', .7); [-.12, .42, .9, 1.3].forEach(d => cue(said('fitting', S9) + d, 'slam', .7)); cue(said('taking', 37) + .1, 'whoosh-fast', .9); cue(said('taking', 37) + .5, 'pop-big', .9);
cue(S10 - .1, 'whoosh', 1); cue(said('is', 41.4) - .06, 'rip', .8);
return { presenter, stage(g, t) { sockets(g, t); crawl(g, t); memory(g, t); program(g, t); race(g, t); cloudflare(g, t); }, behind, cues,
  captions: t => { const q = presenter(t).q; return { hide: q > .04 && q < .8 }; } };
