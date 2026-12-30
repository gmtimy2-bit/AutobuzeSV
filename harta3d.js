/* Harta 3D: machetă izometrică desenată pe canvas din date OpenStreetMap.
   Orașul se desenează într-un worker (același fișier), ca harta să se miște lin pe telefon; autobuzele se desenează aici.
   harta.json = străzi, ape, parcuri, copaci; cladiri.json = clădiri. Metri față de centru, y în jos. */
'use strict';
const TAU = Math.PI * 2, LAT = [2, 4, 6, 9, 12];
const hz = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function cale(c, k, p, inchis, z = 0, ox = 0, oy = 0) {
  for (let i = 0; i < p.length; i += 2) { const q = k.P(p[i] + ox, p[i + 1] + oy, z); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
  if (inchis) c.closePath();
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const txt = (c, t, x, y, f, col, halo) => { c.font = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (halo) { c.strokeStyle = halo; c.lineWidth = 4; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); };
const inv = p => { const r = []; for (let i = p.length - 2; i >= 0; i -= 2) r.push(p[i], p[i + 1]); return r; };
const mem = new Map();
const amestec = (a, b, t) => { const k = a + b + t; let r = mem.get(k); if (!r) { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), p = h(a), q = h(b); mem.set(k, r = `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join()})`); } return r; };
const M9 = { l: [-.75, .66], jos: '#a99a90', sus: b => b.ac ? '#f7dc9a' : ['#fff7ea', '#ffe9d2', '#f4f1ee', '#fbe3da'][b.id % 4], acoperis: b => b.ac ? '#5f8fa8' : b.h < 9 ? ['#ee8064', '#e06d55', '#f0977b'][b.id % 3] : ['#e9e2da', '#dcd6d0'][b.id % 2], geam: ['#8fb4c4', '#7ba4b6'], aprins: 1, trunchi: '#8a6748', frunza: '#4fa06a', frunza2: '#6dbb80' };
const B9 = { lat: '#ffffff', fata: '#eceff1', sus: '#fafafa', ac: '#d3d8dc', sticla: '#2f4454', usa: '#40596a' };
function cladire(c, k, b, m) {
  const p = b.p, n = p.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n, ex = p[j] - p[i], ey = p[j + 1] - p[i + 1], nx = ey * b.sens, ny = -ex * b.sens, L = Math.hypot(ex, ey) || 1;
    const A = k.P(p[i], p[i + 1]), B = k.P(p[j], p[j + 1]);
    if ((B[0] - A[0]) * b.sens > 0) continue;                            // perete cu spatele la cameră
    const C = k.P(p[j], p[j + 1], b.h), D = k.P(p[i], p[i + 1], b.h), lum = (nx * m.l[0] + ny * m.l[1]) / L * .5 + .5;
    c.fillStyle = amestec(m.jos, m.sus(b), Math.round(lum * 12) / 12); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.lineTo(D[0], D[1]); c.closePath(); c.fill();
    if (m.geam && L > 4) {
      const et = Math.floor(b.h / 3), nf = Math.floor(L / 3.4), g = [[], []];
      for (let e = 0; e < et; e++) for (let f = 0; f < nf; f++) {
        const r = hz(b.id * 31 + i * 7 + f, e); if (r > m.aprins) continue;
        const u = (f + .3) / nf, v = (f + .72) / nf, z = e * 3 + 1.1, w = z + 1.4;
        g[r < m.aprins * .7 ? 0 : 1].push(k.P(p[i] + ex * u, p[i + 1] + ey * u, z), k.P(p[i] + ex * v, p[i + 1] + ey * v, z), k.P(p[i] + ex * v, p[i + 1] + ey * v, w), k.P(p[i] + ex * u, p[i + 1] + ey * u, w));
      }
      g.forEach((q, t) => { c.fillStyle = m.geam[t]; c.beginPath(); for (let a = 0; a < q.length; a += 4) { c.moveTo(q[a][0], q[a][1]); for (let d = 1; d < 4; d++) c.lineTo(q[a + d][0], q[a + d][1]); c.closePath(); } c.fill(); });
    }
  }
  c.fillStyle = m.acoperis(b); c.beginPath(); cale(c, k, p, 1, b.h); c.fill();
  if (m.muchie) { c.strokeStyle = m.muchie; c.lineWidth = 1; c.stroke(); }
}
function pom(c, k, x, y, m, id) {
  const r = 2.2 + hz(id) * 1.6, a = k.P(x, y), b = k.P(x, y, 4 + r), s = k.s * b[2];
  c.strokeStyle = m.trunchi; c.lineWidth = .7 * s; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  c.fillStyle = m.frunza; c.beginPath(); c.arc(b[0], b[1], r * s, 0, TAU); c.fill();
  c.fillStyle = m.frunza2; c.beginPath(); c.arc(b[0] - r * s * .25, b[1] - r * s * .28, r * s * .62, 0, TAU); c.fill();
}
/* mic = microbuz de 6 m; altfel autobuz de 12 m */
function bus3d(c, k, b, K, m, mic) {
  const ca = Math.cos(b.a), sa = Math.sin(b.a), Lg = (mic ? 6 : 12) * K, W = (mic ? 2.2 : 2.7) * K, H = (mic ? 2.75 : 3.3) * K;
  const Q = (u, v, z) => k.P(b.x + ca * u * Lg / 2 - sa * v * W / 2, b.y + sa * u * Lg / 2 + ca * v * W / 2, z * H);
  const f = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); };
  const G = [Q(-1.03, -1.15, 0), Q(1.03, -1.15, 0), Q(1.03, 1.15, 0), Q(-1.03, 1.15, 0)]; c.globalAlpha = .35; f(G, '#000'); c.globalAlpha = 1;
  if (m.far) { const a = Q(1, 0, .2), z = k.P(b.x + ca * Lg * 1.9, b.y + sa * Lg * 1.9), g = c.createRadialGradient(a[0], a[1], 0, a[0], a[1], Math.hypot(z[0] - a[0], z[1] - a[1]) + 1); g.addColorStop(0, '#ffe9a8cc'); g.addColorStop(1, '#ffe9a800'); const s1 = k.P(b.x + ca * Lg * 1.9 - sa * W * 2, b.y + sa * Lg * 1.9 + ca * W * 2), s2 = k.P(b.x + ca * Lg * 1.9 + sa * W * 2, b.y + sa * Lg * 1.9 - ca * W * 2); c.fillStyle = g; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(s1[0], s1[1]); c.lineTo(s2[0], s2[1]); c.fill(); }
  const spre = (nx, ny) => nx * Math.sin(k.yaw) + ny * Math.cos(k.yaw) > 0;
  const fete = [];
  for (const v of [-1, 1]) if (spre(-sa * v, ca * v)) fete.push(() => {
    const F = (u1, u2, z1, z2, col) => f([Q(u1, v, z1), Q(u2, v, z1), Q(u2, v, z2), Q(u1, v, z2)], col);
    F(-1, 1, .1, 1, m.lat); F(-1, 1, .1, .3, m.dunga); F(-.95, .97, .42, .84, m.sticla);
    for (let u = mic ? -.4 : -.62; u < .9; u += mic ? .5 : .32) F(u - .012, u + .012, .42, .84, m.lat);
    if (v > 0) for (const u of mic ? [.1] : [.62, .02, -.6]) { const l = mic ? .17 : .1; F(u - l, u + l, .13, .84, m.usa); F(u - .008, u + .008, .13, .84, m.lat); }
    for (const u of mic ? [.6, -.6] : [.42, -.42]) { const r = .17; c.fillStyle = '#17181b'; c.beginPath(); for (let i = 0; i < 14; i++) { const t = i / 14 * TAU, q = Q(u + Math.cos(t) * r * H / Lg * 2, v, .16 + Math.sin(t) * r); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.fill(); const q = Q(u, v, .16); c.fillStyle = '#9a9da3'; c.beginPath(); c.arc(q[0], q[1], .07 * H * k.s * q[2], 0, TAU); c.fill(); }
  });
  for (const u of [-1, 1]) if (spre(ca * u, sa * u)) fete.push(() => {
    const F = (v1, v2, z1, z2, col) => f([Q(u, v1, z1), Q(u, v2, z1), Q(u, v2, z2), Q(u, v1, z2)], col);
    F(-1, 1, .1, 1, m.fata); F(-.88, .88, u > 0 ? .38 : .5, .82, m.sticla); F(-.6, .6, .86, .96, u > 0 ? '#ffb52e' : '#33363c');
    for (const v of [-.75, .75]) F(v - .16, v + .16, .2, .29, u > 0 ? '#fff3c4' : '#e0231c');
  });
  fete.forEach(x => x());
  f([Q(-1, -1, 1), Q(1, -1, 1), Q(1, 1, 1), Q(-1, 1, 1)], m.sus);
  for (const [a, z] of mic ? [[-.6, .1]] : [[-.7, -.25], [.15, .55]]) { f([Q(a, .6, 1), Q(z, .6, 1), Q(z, .6, 1.1), Q(a, .6, 1.1)], m.fata); f([Q(a, -.6, 1.1), Q(z, -.6, 1.1), Q(z, .6, 1.1), Q(a, .6, 1.1)], m.ac); }
  const t = Q(0, 0, 1.1); return t;
}
function placa(c, x, y, l, bg, fg, sc = 1, F = '800 15px Overpass,sans-serif') {
  c.save(); c.translate(x, y); c.scale(sc, sc); c.font = F; const w = Math.max(28, c.measureText(l).width + 14);
  c.fillStyle = bg; c.beginPath(); c.moveTo(-5, -9); c.lineTo(5, -9); c.lineTo(0, -1); c.fill(); rr(c, -w / 2, -32, w, 24, 5); c.fill(); txt(c, l, 0, -19, F, fg); c.restore();
}

const LA0 = 47.6435, LO0 = 26.2575, KX = 111320 * Math.cos(LA0 * Math.PI / 180), KY = 111320, PITCH = .72;
// Înclinarea camerei: 3D sau văzut drept de sus (2D).
let SP, CP; const inclina = plat => { SP = plat ? 1 : Math.sin(PITCH); CP = plat ? 0 : Math.cos(PITCH); }; inclina(false);
const FISIER = typeof document === 'undefined' ? '' : document.currentScript?.src || 'harta3d.js';
const metri2 = (lat, lon) => [(lon - LO0) * KX, (LA0 - lat) * KY];
const obiect = (c, k, e, m) => e.b ? cladire(c, k, e.b, m) : pom(c, k, e.o[0], e.o[1], M9, e.i);
const cel = (x, y, C) => (Math.floor(x / C) + 4096) * 8192 + Math.floor(y / C) + 4096;
const baga = (m, k, e) => { const a = m.get(k); a ? a.push(e) : m.set(k, [e]); };
const desf = (a, i) => { let x = 0, y = 0; const o = []; for (; i < a.length; i += 2) o.push(x += a[i], y += a[i + 1]); return o; };
/* Cameră izometrică: k.P(x, y, z) = metri -> pixeli */
function cam(v, m = 0) {
  const c = Math.cos(v.yaw), n = Math.sin(v.yaw), s = v.s, x = v.x, y = v.y, ox = (v.pad[3] + v.W - v.pad[1]) / 2 + m, oy = (v.pad[0] + v.HH - v.pad[2]) / 2 + m;
  return { s, yaw: v.yaw, W: v.W + 2 * m, H: v.HH + 2 * m, ox, oy, ad: (X, Y) => X * n + Y * c,
    P: (X, Y, z = 0) => { const a = X - x, b = Y - y; return [ox + (a * c - b * n) * s, oy + ((a * n + b * c) * SP - z * CP) * s, 1]; },
    I: (px, py) => { const a = (px - ox) / s, b = (py - oy) / s / SP; return [x + a * c + b * n, y - a * n + b * c]; } };
}

/* Autobuzul văzut de sus, cu fața spre unghiul a (pe ecran) */
function bus2d(c, x, y, L, a, col, mic) {
  const l = L * (mic ? .245 : .3), r = l * (mic ? .32 : .26); if (mic) L /= 2; c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = '#1f243340'; rr(c, -L / 2 + 1, -l / 2 + 2, L, l, r); c.fill();
  c.fillStyle = '#fff'; rr(c, -L / 2 - 1.5, -l / 2 - 1.5, L + 3, l + 3, r + 1.5); c.fill(); c.fillStyle = col; rr(c, -L / 2, -l / 2, L, l, r); c.fill();
  c.fillStyle = '#ffffff40'; for (const u of mic ? [-.24] : [-.3, .02]) { rr(c, u * L, -l * .24, L * .2, l * .48, l * .1); c.fill(); }
  c.fillStyle = '#1f2f3c'; rr(c, L * (mic ? .27 : .36), -l * .4, L * (mic ? .15 : .1), l * .8, l * .12); c.fill(); c.restore();
  return [x, y - Math.abs(Math.sin(a)) * L / 2 - Math.abs(Math.cos(a)) * l / 2 - 1];
}

// Miile de clădiri se desenează pe procesor, în worker; altfel ocupă placa grafică și harta sacadează.
const MOALE = { willReadFrequently: true };

/* ---------- Pictorul: desenează orașul pe o imagine puțin mai mare decât ecranul ---------- */
function Pictor(panza) {
  const D = { r: [], n: [], g: [], w: [], p: [], f: [], loc: [], c: new Map(), t: new Map() }, f2 = panza(), u2 = panza(); let DPR = 1;
  const cutie = p => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); c = Math.min(c, p[i + 1]); d = Math.max(d, p[i + 1]); } return [(a + b) / 2, (c + d) / 2, Math.hypot(b - a, d - c) / 2]; };
  const semn = p => { let s = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.sign(s) || 1; };
  const vede = (k, o, z = 0) => { const q = k.P(o[0], o[1]), r = o[2] * k.s + 8; return q[0] > -r && q[0] < k.W + r && q[1] > -r && q[1] - z * CP * k.s < k.H + r; };
  function dinCelule(k, m, C) {                                        // celulele care ating ecranul
    const q = [[0, 0], [k.W, 0], [k.W, k.H + 40 * k.s], [0, k.H + 40 * k.s]].map(p => k.I(...p)), a = [];
    const x0 = Math.min(...q.map(p => p[0])) - 60, x1 = Math.max(...q.map(p => p[0])) + 60, y0 = Math.min(...q.map(p => p[1])) - 60, y1 = Math.max(...q.map(p => p[1])) + 60;
    for (let x = Math.floor(x0 / C); x <= x1 / C; x++) for (let y = Math.floor(y0 / C); y <= y1 / C; y++) { const o = [(x + .5) * C, (y + .5) * C, C * .8]; if (vede(k, o, 40)) { const l = m.get(cel(x * C, y * C, C)); if (l) a.push(l); } }
    return a;
  }

  // Formele uriașe se umplu foarte lent, așa că desenăm în grupuri mici.
  function umple(c, l, fn) { for (let i = 0; i < l.length; i += 24) { c.beginPath(); for (let j = i; j < Math.min(l.length, i + 24); j++) fn(l[j]); c.fill(); } }

  /* ---------- Fundalul: străzi, umbre, clădiri ---------- */
  const MIN = [.5, .8, .9, 2, 3];
  function strazi(c, k, l, min, col, mul, plus) { c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; for (let q = min; q < 5; q++) { c.lineWidth = Math.max(MIN[q], LAT[q] * k.s) * mul + plus; c.beginPath(); for (const r of l) if (r.k === q) cale(c, k, r.p); c.stroke(); } }
  function deseneaza(v) {
    DPR = v.DPR; inclina(v.plat); const k = cam(v, v.M), s = k.s, c = f2.getContext('2d', MOALE);
    f2.width = k.W * DPR; f2.height = k.H * DPR; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#b9d99b'; c.fillRect(0, 0, k.W, k.H);
    const arie = (l, col) => { c.fillStyle = col; c.beginPath(); for (const e of l) if (vede(k, e.o)) cale(c, k, e.p, 1); c.fill(); };
    ['#cddfb2', '#aad38b', '#a2cd84', '#8fc27a'].forEach((col, i) => arie(D.g.filter(e => e.k === i), col));
    arie(D.w.filter(e => e.k === 2), '#7fc8e6'); c.strokeStyle = '#7fc8e6'; c.lineCap = c.lineJoin = 'round';
    for (const [q, w, m] of [[1, 22, 2.5], [0, 4, .7]]) { c.lineWidth = Math.max(m, w * s); c.beginPath(); for (const e of D.w) if (e.k === q && vede(k, e.o)) cale(c, k, e.p); c.stroke(); }
    if (s > .5) arie(D.p, '#c9c5c4');
    c.strokeStyle = '#a89f94'; c.lineWidth = Math.max(1, 2 * s); c.beginPath(); for (const e of D.f) if (vede(k, e.o)) cale(c, k, e.p); c.stroke();
    const jos = s > .8 ? 0 : s > .45 ? 1 : s > .065 ? 2 : 3, l = D.r.filter(r => r.k >= jos && vede(k, r.o));
    if (s > .45) { c.strokeStyle = '#efe6d2'; for (const q of [0, 1]) { c.lineWidth = Math.max(MIN[q], LAT[q] * s); c.beginPath(); for (const r of l) if (r.k === q) cale(c, k, r.p); c.stroke(); } }
    strazi(c, k, l, 2, '#f7f1e3', 1.25, s > .3 ? 0 : 1.2); if (s > .3) strazi(c, k, l, 2, '#9a97a3', .85, 0); else strazi(c, k, l, 3, '#a7a3ae', .62, 0);
    if (s > 1) { c.strokeStyle = '#fff'; c.lineWidth = .35 * s; c.setLineDash([2.5 * s, 3.5 * s]); c.lineCap = 'butt'; c.beginPath(); for (const r of l) if (r.k > 2) cale(c, k, r.p); c.stroke(); c.setLineDash([]); }
    let scena = [];
    if (s > .034) {
      const b = dinCelule(k, D.c, 250).flat().filter(e => vede(k, e.o, e.h));
      if (v.plat) {                                                     // 2D: doar conturul clădirilor și al copacilor
        for (const [m, col] of [[1, '#e6ddd2'], [0, '#efc3b4']]) { c.fillStyle = col; umple(c, b.filter(e => (e.h > 8) == m), e => cale(c, k, e.p, 1)); }
        if (s > .6) { c.strokeStyle = '#c9b9ab'; c.lineWidth = 1; for (let i = 0; i < b.length; i += 24) { c.beginPath(); for (const e of b.slice(i, i + 24)) cale(c, k, e.p, 1); c.stroke(); } }
        if (s > .75) { c.fillStyle = '#7fbf83'; const t = dinCelule(k, D.t, 250).flat().filter(t => vede(k, t.o)); umple(c, t, e => { const q = k.P(e.o[0], e.o[1]), r = 2.6 * s; c.moveTo(q[0] + r, q[1]); c.arc(q[0], q[1], r, 0, TAU); }); }
      }
      else if (s < .3) {                                                     // de departe: pereți și acoperișuri dintr-o singură trecere
        c.fillStyle = '#7d8a6d'; umple(c, b, e => cale(c, k, e.p, 1));
        for (const [m, col] of [[1, '#efe6d8'], [0, '#e7836a']]) { c.fillStyle = col; umple(c, b.filter(e => (e.h > 8) == m), e => cale(c, k, e.p, 1, Math.max(e.h, 1.3 / s))); }
      }
      else {
        if (s > .6) umbre(c, k, b);
        const mat = s > 1.4 ? M9 : { ...M9, geam: null };
        for (const e of b) scena.push({ a: k.ad(e.o[0], e.o[1]), b: e, o: e.o, h: e.h });
        if (s > .75) for (const l of dinCelule(k, D.t, 250)) for (const t of l) if (vede(k, t.o, 9)) scena.push({ a: k.ad(t.o[0], t.o[1]), i: t.i, o: t.o, h: 9 });
        scena.sort((p, q) => p.a - q.a); for (const e of scena) obiect(c, k, e, mat);
      }
    }
    if (s > .9) nume(c, k, l);
    else if (s > .05) for (const [n, sat, x, y] of D.loc) { if (sat ? s > .5 : s < .09) continue; const q = k.P(x, y); if (q[0] > 0 && q[0] < k.W && q[1] > 0 && q[1] < k.H) txt(c, n, q[0], q[1], `700 ${sat ? 13 : 15}px Overpass,sans-serif`, '#3d4a35', '#f4f8e9'); }
    return { img: f2, x: v.x, y: v.y, s, yaw: v.yaw, plat: v.plat, ox: k.ox, oy: k.oy, M: v.M, DPR, W: k.W, H: k.H, scena: s > .9 ? scena : [] };
  }
  function umbre(c, k, l) {
    const X0 = .55, Y0 = -.3; u2.width = f2.width; u2.height = f2.height; const g = u2.getContext('2d', MOALE); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = '#2b3a5c';
    umple(g, l, b => { const p = b.p, n = p.length, X = X0 * b.h, Y = Y0 * b.h; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; let q = [p[i], p[i + 1], p[j], p[j + 1], p[j] + X, p[j + 1] + Y, p[i] + X, p[i + 1] + Y]; if ((q[2] - q[0]) * (q[5] - q[1]) - (q[3] - q[1]) * (q[4] - q[0]) < 0) q = [q[0], q[1], q[6], q[7], q[4], q[5], q[2], q[3]]; cale(g, k, q, 1); } cale(g, k, b.sens > 0 ? p : inv(p), 1, 0, X, Y); });
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = .22; c.drawImage(u2, 0, 0); c.restore();
  }
  function nume(c, k, l) {
    const pus = [], f = '600 13px Overpass,sans-serif'; c.font = f;
    for (const r of l) {
      if (r.k < 2 || !r.n) continue; let m = 0, j = 2; for (let i = 2; i < r.p.length; i += 2) { const d = Math.hypot(r.p[i] - r.p[i - 2], r.p[i + 1] - r.p[i - 1]); if (d > m) { m = d; j = i; } }
      const a = k.P(r.p[j - 2], r.p[j - 1]), b = k.P(r.p[j], r.p[j + 1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (x < 0 || y < 0 || x > k.W || y > k.H) continue;
      const n = D.n[r.n]; if (c.measureText(n).width > Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.6 || pus.some(q => { const d = Math.hypot(q[0] - x, q[1] - y); return d < 80 || (q[2] === n && d < 500); })) continue;
      pus.push([x, y, n]); let u = Math.atan2(b[1] - a[1], b[0] - a[0]); if (u > Math.PI / 2) u -= Math.PI; if (u < -Math.PI / 2) u += Math.PI; c.save(); c.translate(x, y); c.rotate(u); txt(c, n, 0, 0, f, '#2c2f3c', '#fffdf6'); c.restore();
    }
  }

  return {
    deseneaza,
    strazi(d) {
      const e = (a, i, x) => { const p = desf(a, i); return { p, o: cutie(p), ...x }; };
      D.n = d.n; D.loc = d.loc; D.r = d.r.map(r => e(r, 2, { k: r[0], n: r[1] })); D.g = d.g.map(g => e(g, 1, { k: g[0] })); D.w = d.w.map(g => e(g, 1, { k: g[0] })); D.p = d.p.map(g => e(g, 0)); D.f = d.f.map(g => e(g, 0));
      const t = desf(d.tr, 0); for (let i = 0; i < t.length; i += 2) baga(D.t, cel(t[i], t[i + 1], 250), { o: [t[i], t[i + 1], 4], i });
    },
    cladiri(l) { l.forEach((a, id) => { const p = desf(a, 2), o = cutie(p); baga(D.c, cel(o[0], o[1], 250), { p, o, h: a[0], ac: a[1], id, sens: semn(p) }); }); }
  };
}
const VERSIUNE = (typeof document === 'undefined' ? location.search : (document.currentScript?.src || '').split('?')[1] || '').replace(/^\?/, '');
const ia = u => fetch(VERSIUNE ? u + '?' + VERSIUNE : u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); });
/* Partea din worker */
if (typeof document === 'undefined') {
  const P = Pictor(() => new OffscreenCanvas(1, 1)), gata = () => postMessage({ gata: 1 });
  onmessage = e => { const o = P.deseneaza(e.data); o.img = o.img.transferToImageBitmap(); postMessage(o, [o.img]); };
  const lit = ['overpass.woff2', 'overpass-ext.woff2'].map((f, i) => new FontFace('Overpass', `url(${f})`, { weight: '400 800', unicodeRange: i ? 'U+0100-02BA,U+1E00-1E9F' : 'U+0000-00FF,U+2000-206F' }));
  Promise.all(lit.map(f => f.load().then(x => self.fonts.add(x)))).then(gata, () => {});
  (async () => { P.strazi(await ia('harta.json')); gata(); P.cladiri(await ia('cladiri.json')); gata(); })().catch(e => postMessage({ eroare: String(e) }));
}

/* ---------- Harta ---------- */
function Harta(cv) {
  const slab = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3, DPR = Math.min(slab ? 1.5 : 2, devicePixelRatio || 1), lin = matchMedia('(prefers-reduced-motion:reduce)');
  const v = { x: 0, y: 0, s: .2, yaw: .55, pad: [0, 0, 0, 0], autobuze: [], statii: [], eu: null, urmarit: null, peAutobuz() {}, peStatie() {}, peTras() {}, peGol() {}, peEroare() {}, traseu: null, plat: false, sat: false, ascunde: false, euT: 0, peRevenire() {} };
  const seg = new Map(); let W = 0, HH = 0, fund = null, murdar = true, cand = 0, tw = null, ceva = true, atins = 0, alunec = null;
  const vedere = () => ({ x: v.x, y: v.y, s: v.s, yaw: v.yaw, plat: v.plat, pad: v.pad, W, HH }), camera = () => cam(vedere());

  /* Fundalul vine din worker; dacă browserul nu poate, îl desenăm aici. */
  let lucru = null, pictor = null, cerut = 0;
  function local() { lucru = null; cerut = 0; pictor = Pictor(() => document.createElement('canvas')); (async () => { pictor.strazi(await ia('harta.json')); murdar = ceva = true; pictor.cladiri(await ia('cladiri.json')); murdar = ceva = true; })().catch(v.peEroareF); }
  v.peEroareF = e => { console.warn(e); v.peEroare(); };
  const estompat = () => { if (!lin.matches) cv.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' }); };
  function puneFund(d) { if (fund && (fund.plat !== d.plat || fund.yaw !== d.yaw)) estompat(); fund?.img.close?.(); fund = d; }
  function cere() {
    if (cerut) return; const q = { ...vedere(), M: Math.round(Math.min(220, Math.max(110, W * .25))), DPR };
    if (!lucru) { if (pictor) { puneFund(pictor.deseneaza(q)); murdar = false; } return; }
    cerut = 1; murdar = false; lucru.postMessage(q);
  }
  if (typeof OffscreenCanvas !== 'undefined' && OffscreenCanvas.prototype.transferToImageBitmap) try {
    lucru = new Worker(FISIER);
    lucru.onmessage = ({ data: d }) => { if (d.gata) murdar = true; else if (d.eroare) v.peEroareF(d.eroare); else { puneFund(d); cerut = 0; } ceva = true; };
    lucru.onerror = e => { e.preventDefault(); lucru.terminate(); local(); };
  } catch { local(); } else local();

  /* Imaginea din satelit: plăci Esri (proiecție Mercator), așezate pe coordonatele noastre. Cât se încarcă o placă, se vede cea mai mare de dedesubt. */
  const SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/', placi = new Map(); let locuri = [];
  function placaSat(z, x, y, incarca) {
    const q = z + '/' + y + '/' + x; let p = placi.get(q);
    if (p) { placi.delete(q); placi.set(q, p); return p.gata ? p : null; }
    if (!incarca) return null;
    p = new Image(); p.onload = () => { p.gata = true; ceva = true; }; p.onerror = () => setTimeout(() => { placi.delete(q); ceva = true; }, 4000); p.src = SAT + q; placi.set(q, p);
    if (placi.size > 500) placi.delete(placi.keys().next().value); return null;
  }
  function satelit(c, k) {
    c.fillStyle = '#46523f'; c.fillRect(0, 0, W, HH);
    const z = Math.max(9, Math.min(18, Math.ceil(Math.log2(105500 * v.s * Math.min(DPR, 1.5)) - .3))), n = 2 ** z, col = [[0, 0], [W, 0], [0, HH], [W, HH]].map(q => k.I(...q));
    const tX = X => (LO0 + X / KX + 180) / 360 * n, tY = Y => { const f = (LA0 - Y / KY) * Math.PI / 180; return (1 - Math.asinh(Math.tan(f)) / Math.PI) / 2 * n; };
    const wX = x => (x / n * 360 - 180 - LO0) * KX, wY = y => (LA0 - Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI) * KY;
    const x0 = Math.floor(tX(Math.min(...col.map(q => q[0])))), x1 = Math.floor(tX(Math.max(...col.map(q => q[0])))), y0 = Math.floor(tY(Math.min(...col.map(q => q[1])))), y1 = Math.floor(tY(Math.max(...col.map(q => q[1]))));
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const a = k.P(wX(x), wY(y)), b = k.P(wX(x + 1), wY(y)), d = k.P(wX(x), wY(y + 1)); let p = placaSat(z, x, y, true), u = 0;
      if (Math.max(a[0], b[0], d[0], b[0] + d[0] - a[0]) < 0 || Math.min(a[0], b[0], d[0], b[0] + d[0] - a[0]) > W || Math.max(a[1], b[1], d[1], b[1] + d[1] - a[1]) < 0 || Math.min(a[1], b[1], d[1], b[1] + d[1] - a[1]) > HH) continue;
      while (!p && u < 7 && z - u > 9) { u++; p = placaSat(z - u, x >> u, y >> u, u === 3); }
      if (!p) continue; const g = 256 / 2 ** u, m = 2 ** u - 1;
      c.setTransform(DPR * (b[0] - a[0]) / 256, DPR * (b[1] - a[1]) / 256, DPR * (d[0] - a[0]) / 256, DPR * (d[1] - a[1]) / 256, DPR * a[0], DPR * a[1]); c.drawImage(p, (x & m) * g, (y & m) * g, g, g, 0, 0, 256.6, 256.6);
    }
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    for (const [n, mic, x, y] of locuri) { if (v.s > .9 || (mic ? v.s > .5 : v.s < .09)) continue; const q = k.P(x, y); if (q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < HH) txt(c, n, q[0], q[1], `700 ${mic ? 13 : 15}px Overpass,sans-serif`, '#fff', '#1f2a1c'); }
  }

  /* Imagini gata desenate pentru autobuze și plăcuțe, ca să nu le construim la fiecare cadru. */
  const img = new Map();
  function gata(cheie, w, h, f) { let i = img.get(cheie); if (!i) { if (img.size > 500) img.clear(); const c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); const g = c.getContext('2d'); g.scale(DPR, DPR); i = { c, w, h, r: f(g) }; img.set(cheie, i); } return i; }
  function autobuz(c, x, y, a, col, lung, mic) {
    const tr = Math.round(Math.log(lung) / .05), L = Math.exp(tr * .05), z = lung / L, pas = ((Math.round(a / TAU * 90) % 90) + 90) % 90, R = Math.ceil(L * .85) + 4;
    const i = gata([col, mic, tr, pas, v.yaw.toFixed(2), v.plat].join(), 2 * R, 2 * R, g => v.plat ? bus2d(g, R, R, L, pas / 90 * TAU + v.yaw, col, mic) : bus3d(g, { s: L / 12, yaw: v.yaw, P: (X, Y, h = 0) => { const n = Math.sin(v.yaw), q = Math.cos(v.yaw); return [R + (X * q - Y * n) * L / 12, R + ((X * n + Y * q) * SP - h * CP) * L / 12, 1]; } }, { x: 0, y: 0, a: pas / 90 * TAU }, 1, { ...B9, dunga: col }, mic));
    c.drawImage(i.c, x - R * z, y - R * z, 2 * R * z, 2 * R * z); return [x + (i.r[0] - R) * z, y + (i.r[1] - R) * z];
  }
  const placuta = (c, x, y, l, col, sc) => { const i = gata('p' + [l, col, sc, v.fontGata], 90, 44, g => placa(g, 45, 42, l, col, '#fff', sc)); const z = c.pop ?? 1; c.drawImage(i.c, x - 45 * z, y - 42 * z, 90 * z, 44 * z); };
  document.fonts?.load('800 15px Overpass').then(() => { v.fontGata = 1; ceva = true; });

  /* ---------- Autobuzul pe stradă ---------- */
  function peStrada(x, y, a) {                                         // cea mai apropiată stradă, la cel mult 18 m
    let m = 18, r = null; const C = 40;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const g of seg.get(cel(x + i * C, y + j * C, C)) || []) { const dx = g[2] - g[0], dy = g[3] - g[1], t = Math.max(0, Math.min(1, ((x - g[0]) * dx + (y - g[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - g[0] - t * dx, y - g[1] - t * dy); if (d < m) { m = d; r = [g[0] + t * dx, g[1] + t * dy, Math.atan2(dy, dx)]; } }
    if (!r) return [x, y, a ?? 0];
    if (a != null && Math.cos(r[2] - a) < 0) r[2] += Math.PI;
    return [r[0] - Math.sin(r[2]) * 2.6, r[1] + Math.cos(r[2]) * 2.6, r[2]];
  }
  function misca(b, acum, dt) {
    const e = 1 - Math.exp(-dt / 170);
    if (b.t0 != null) { const t = lin.matches ? 1 : Math.min(1, (acum - b.t0) / (b.dur || 5500)); b.cx = b.ax + (b.X - b.ax) * t; b.cy = b.ay + (b.Y - b.ay) * t; if (t === 1) b.t0 = null; }
    const cer = [b.cx, b.cy, b.dir, seg.size].join(); if (cer !== b.cer) { b.cer = cer; b.tinta = peStrada(b.cx, b.cy, b.dir); }
    const [x, y, a] = b.tinta; if (b.px == null || lin.matches || Math.hypot(x - b.px, y - b.py) > 400) { b.px = x; b.py = y; b.a = a; return true; }
    const dx = x - b.px, dy = y - b.py, da = Math.atan2(Math.sin(a - b.a), Math.cos(a - b.a)); if (Math.abs(dx) + Math.abs(dy) < .05 && Math.abs(da) < .01) return b.t0 != null;
    b.px += dx * e; b.py += dy * e; b.a += da * e; return true;
  }
  function cadru(acum) {
    requestAnimationFrame(cadru); if (!W) return;
    if (cand && acum - cand > 8000) v.peRevenire();                         // pagina a fost înghețată
    // La atingere desenăm fiecare cadru; altfel mai rar, ca să nu consumăm bateria.
    const viu = deg.size || tw || alunec || acum - atins < 250; if (!viu && acum - cand < (ceva ? 15 : v.s < .3 ? 95 : 30)) return;
    const dt = Math.min(200, acum - cand); cand = acum; let mai = ceva; ceva = false;
    for (const b of v.autobuze) { if (misca(b, acum, dt)) mai = true; if (!b.vz || acum - b.vz > 1500) b.nas = acum + Math.random() * 280; b.vz = acum; if (acum - b.nas < 450) mai = true; }
    if (alunec) { const f = Math.exp(-dt / 260), [x, y] = alunec; muta(x * dt, y * dt); alunec = Math.hypot(x, y) * f < .02 ? null : [x * f, y * f]; mai = true; }
    if (tw) { const t = Math.min(1, (acum - tw.t) / tw.d), e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, r = tw.b[2] / tw.a[2], f = Math.abs(r - 1) < .01 ? e : (1 - r ** -e) / (1 - 1 / r); v.x = tw.a[0] + (tw.b[0] - tw.a[0]) * f; v.y = tw.a[1] + (tw.b[1] - tw.a[1]) * f; v.s = tw.a[2] * r ** e; if (t === 1) tw = null; mai = true; }
    else if (v.urmarit) { const b = v.urmarit; if (b.px != null) { const e = 1 - Math.exp(-dt / 190); v.x += (b.px - v.x) * e; v.y += (b.py - v.y) * e; } }
    if (!mai && !murdar) return;
    deseneaza(acum);
  }
  function deseneaza() {
    const k = camera(); let q = fund && k.P(fund.x, fund.y);
    const acum = performance.now();
    if (v.sat) murdar = false;
    else if (murdar || !fund || fund.yaw !== v.yaw || fund.plat !== v.plat || fund.s !== v.s || Math.max(Math.abs(q[0] - k.ox), Math.abs(q[1] - k.oy)) > fund.M * .4 || fund.W - 2 * fund.M !== W || fund.H - 2 * fund.M !== HH) { cere(); if (fund) q = k.P(fund.x, fund.y); }
    if (!v.sat && fund && (fund.yaw !== v.yaw || fund.plat !== v.plat)) return;                             // la rotire păstrăm imaginea veche până vine cea nouă
    const c = cv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = '#b9d99b'; c.fillRect(0, 0, W, HH);
    if (v.sat) satelit(c, k); else if (fund) { const z = v.s / fund.s; c.drawImage(fund.img, q[0] - fund.ox * z, q[1] - fund.oy * z, fund.W * z, fund.H * z); }
    if (v.traseu) {                                                     // traseul se desenează de la un capăt la altul
      const g = v.traseu.p.map(p => k.P(p[0], p[1])), e = lin.matches ? 1 : Math.min(1, (acum - (v.traseu.t0 ??= acum)) / 900); let L = 0; if (e < 1) { ceva = true; for (let i = 1; i < g.length; i++) L += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]); c.setLineDash([L * (1 - (1 - e) ** 3) + .1, L + 10]); }
      c.lineCap = c.lineJoin = 'round'; c.globalAlpha = .85; for (const [w, col] of [[9, '#fff'], [5, v.traseu.col]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); g.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); } c.globalAlpha = 1; c.setLineDash([]);
    }
    /* stații */
    const et = [];
    for (const t of v.statii) {
      const g = k.P(t.X, t.Y); if (g[0] < -30 || g[0] > W + 30 || g[1] < -10 || g[1] > HH + 60) continue; const mare = v.s > 1.1 || t.ales, sus = mare && !v.plat ? 26 : 0;
      if (mare) { c.strokeStyle = '#4a4f5e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(g[0], g[1]); c.lineTo(g[0], g[1] - sus); c.stroke(); const R = t.ales ? 13 : 9; c.fillStyle = t.col || '#2456d6'; c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, g[0] - R, g[1] - sus - R, 2 * R, 2 * R, 4); c.fill(); c.stroke(); c.fillStyle = '#fff'; if (t.fav) { c.beginPath(); for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5 - Math.PI / 2, r = R * (i % 2 ? .3 : .68); c.lineTo(g[0] + Math.cos(w) * r, g[1] - sus + Math.sin(w) * r); } c.fill(); } else { rr(c, g[0] - R * .5, g[1] - sus - R * .55, R, R * .85, 2); c.fill(); for (const o of [-.27, .27]) { c.beginPath(); c.arc(g[0] + o * R, g[1] - sus + R * .42, R * .15, 0, TAU); c.fill(); } } if (v.s > 1.5 || t.ales) et[t.ales ? 'unshift' : 'push']([g[0], g[1] + (v.plat ? R + 11 : 12), t.nume]); }
      else { c.fillStyle = t.fav ? '#1f2433' : '#fff'; c.strokeStyle = t.col || '#1f2433'; c.lineWidth = 3; c.beginPath(); c.arc(g[0], g[1], 5, 0, TAU); c.fill(); c.stroke(); }
    }
    const pusE = []; for (const e of et) if (!pusE.some(p => Math.abs(p[0] - e[0]) < 110 && Math.abs(p[1] - e[1]) < 16)) { pusE.push(e); txt(c, e[2], e[0], e[1], '700 13px Overpass,sans-serif', '#1f2433', '#fff'); }
    if (v.eu) { const g = k.P(...v.eu), u = (acum - v.euT) / 1100; if (u < 3 && !lin.matches) { ceva = true; const f = u % 1; c.globalAlpha = (1 - f) * .5; c.strokeStyle = '#2456d6'; c.lineWidth = 3; c.beginPath(); c.ellipse(g[0], g[1], 20 + 60 * f, (20 + 60 * f) * SP, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } c.fillStyle = '#2456d633'; c.beginPath(); c.ellipse(g[0], g[1], 26, 26 * SP, 0, 0, TAU); c.fill(); c.fillStyle = '#2456d6'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(g[0], g[1], 9, 0, TAU); c.stroke(); c.fill(); }
    /* autobuze: la zoom mic sunt mărite, ca să rămână vizibile */
    const K = Math.max(1.8, (W < 641 ? 29 : 40) / 12 / v.s), pl = [];
    const l = (v.ascunde ? [] : v.autobuze).map(b => ({ b, q: k.P(b.px, b.py), a: k.ad(b.px, b.py) })).filter(e => e.q[0] > -80 && e.q[0] < W + 80 && e.q[1] > -60 && e.q[1] < HH + 90).sort((a, b) => a.b.ales - b.b.ales || a.a - b.a);
    for (const e of l) {
      const b = e.b, n = lin.matches ? 1 : Math.max(0, Math.min(1, (acum - b.nas) / 420)), pop = n === 1 ? 1 : 1 + 2.4 * (n - 1) ** 3 + 1.4 * (n - 1) ** 2; e.pop = pop; if (pop < .05) { b.ecran = b.jos = e.q; continue; } if (b.ales) { const r = 9 * K * v.s; if (!lin.matches) { ceva = true; const f = acum % 1700 / 1700; c.globalAlpha = (1 - f) * .45; c.strokeStyle = b.col; c.lineWidth = 4; c.beginPath(); c.ellipse(e.q[0], e.q[1], r * (1 + f * .7), r * (1 + f * .7) * SP, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } c.strokeStyle = '#1f2433'; c.fillStyle = '#ffffff99'; c.lineWidth = 3; c.beginPath(); c.ellipse(e.q[0], e.q[1], r, r * SP, 0, 0, TAU); c.fill(); c.stroke(); }
      const p = autobuz(c, e.q[0], e.q[1], b.a, b.col, 12 * K * v.s * pop, b.mic); b.ecran = p; b.jos = e.q; pl.push([p, b, pop]);
      if (!b.ales && K < 2.5 && !v.plat && fund?.s === v.s) { const R = 11 * K * v.s, x0 = e.q[0] - R, y0 = e.q[1] - R, x1 = e.q[0] + R, y1 = e.q[1] + R * .7; c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); for (const o of fund.scena) if (o.a > e.a) { const g = k.P(o.o[0], o.o[1]), r = o.o[2] * v.s + 4; if (g[0] - r < x1 && g[0] + r > x0 && g[1] + r > y0 && g[1] - r - o.h * v.s < y1) obiect(c, k, o, v.s > 1.4 ? M9 : { ...M9, geam: null }); } c.restore(); }
    }
    const pus = []; for (const [p, b, pop] of pl.reverse()) { let y = p[1] - 5, n = 0; const w = b.linie.length > 2 ? 46 : 32; while (n++ < 14 && pus.some(q => Math.abs(q[0] - p[0]) < (w + q[2]) / 2 && Math.abs(q[1] - y) < 26)) y -= 4; pus.push([p[0], y, w]); b.placa = [p[0], y - 19]; c.pop = pop; placuta(c, p[0], y, b.linie, b.col, b.ales ? 1.25 : 1); }
    for (const b of v.autobuze) if (!l.some(e => e.b === b)) b.placa = null;
  }

  /* ---------- Comenzi ---------- */
  const LIM = [.032, 5];
  const tine = () => { v.x = Math.max(-11500, Math.min(11500, v.x)); v.y = Math.max(-15000, Math.min(10500, v.y)); };
  v.centru = (x, y, s = v.s, anim = true) => { s = Math.max(LIM[0], Math.min(LIM[1], s)); const d = Math.hypot(x - v.x, y - v.y) * v.s; const z = s / v.s; if (!anim || lin.matches || d * Math.min(1, z) > 3 * W) { if (anim) estompat(); tw = null; v.x = x; v.y = y; v.s = s; } else tw = { t: performance.now(), d: Math.min(1100, 450 + 120 * Math.abs(Math.log2(z)) + d * Math.min(1, z) * .15), a: [v.x, v.y, v.s], b: [x, y, s] }; ceva = true; };
  v.incadreaza = (p, max = 1.6) => { if (!p.length || !W) return; const c = Math.cos(v.yaw), n = Math.sin(v.yaw), a = p.map(q => q[0] * c - q[1] * n), b = p.map(q => q[0] * n + q[1] * c), x0 = Math.min(...a), x1 = Math.max(...a), y0 = Math.min(...b), y1 = Math.max(...b), m = W < 641 ? 22 : 56, s = Math.min(max, (W - v.pad[1] - v.pad[3] - 2 * m) / (x1 - x0 || 1), (HH - v.pad[0] - v.pad[2] - 2 * m) / ((y1 - y0) * SP || 1)), X = (x0 + x1) / 2, Y = (y0 + y1) / 2; v.centru(X * c + Y * n, -X * n + Y * c, s); };
  v.zoom = (f, px, py) => { v.folosit = true; const k = camera(); px ??= k.ox; py ??= k.oy; const A = k.I(px, py); tw = null; v.s = Math.max(LIM[0], Math.min(LIM[1], v.s * f)); if (!v.urmarit) { const B = camera().I(px, py); v.x += A[0] - B[0]; v.y += A[1] - B[1]; tine(); } ceva = true; };
  v.roteste = () => { v.yaw = (v.yaw + Math.PI / 2) % TAU; ceva = true; };
  /* mod: 2d, 3d sau sat (satelit, tot văzut de sus) */
  v.pune = mod => { const plat = mod !== '3d', sat = mod === 'sat'; if (sat !== v.sat && W) estompat(); if (plat !== v.plat) { v.plat = plat; inclina(plat); v.yaw = plat ? 0 : .55; } v.sat = sat; v.mod = mod; murdar = ceva = true; };
  v.reda = () => { ceva = true; };
  v.margini = p => { if (p.join() === v.pad.join()) return; const o = camera(); v.pad = p; const n = camera(), A = o.I(n.ox, n.oy); if (W) { v.x = A[0]; v.y = A[1]; } ceva = true; };
  const muta = (dx, dy) => { v.folosit = true; const k = camera(), A = k.I(0, 0), B = k.I(dx, dy); tw = null; v.x -= B[0] - A[0]; v.y -= B[1] - A[1]; tine(); ceva = true; };
  const deg = new Map(); let drum = 0, vit = [0, 0], tv = 0;
  // Slider invizibil: cu degetul pe marginea din dreapta, în sus apropie și în jos depărtează. glis: 0 = nu, 1 = poate, 2 = zoom.
  const MARGINE = 48; let glis = 0, start = [0, 0];
  const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); if (!deg.size) drum = 0; alunec = null; vit = [0, 0]; start = loc(e); glis = e.pointerType === 'touch' && !deg.size && start[0] > W - MARGINE ? 1 : 0; deg.set(e.pointerId, start); });
  cv.addEventListener('pointermove', e => {
    const p = deg.get(e.pointerId), q = loc(e); if (!p) { if (e.pointerType === 'mouse') cv.style.cursor = tinta(q) ? 'pointer' : ''; return; }
    const alt = [...deg].find(d => d[0] !== e.pointerId)?.[1]; drum += Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (glis === 1 && drum > 6) glis = Math.abs(q[1] - start[1]) > Math.abs(q[0] - start[0]) ? 2 : 0;
    if (alt) { glis = 0; v.zoom(Math.hypot(q[0] - alt[0], q[1] - alt[1]) / (Math.hypot(p[0] - alt[0], p[1] - alt[1]) || 1), (q[0] + alt[0]) / 2, (q[1] + alt[1]) / 2); if (!v.urmarit) muta((q[0] - p[0]) / 2, (q[1] - p[1]) / 2); drum = 99; }
    else if (glis === 2) v.zoom(Math.exp((p[1] - q[1]) * .011));
    else if (drum > 6) { v.peTras(); muta(q[0] - p[0], q[1] - p[1]); const d = Math.max(4, e.timeStamp - tv); vit = [0, 1].map(i => vit[i] * .6 + (q[i] - p[i]) / d * .4); }
    tv = e.timeStamp;
    deg.set(e.pointerId, q);
  });
  function tinta(q) {
    let m = 26, r = null; for (const b of v.autobuze) if (b.placa) for (const p of [b.placa, b.ecran, b.jos]) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < m) { m = d; r = { b }; } }
    if (r) return r; const k = camera(); m = 22; for (const s of v.statii) { const g = k.P(s.X, s.Y); for (const y of [g[1], g[1] - 26]) { if (y !== g[1] && v.s <= 1.1) continue; const d = Math.hypot(g[0] - q[0], y - q[1]); if (d < m) { m = d; r = { s }; } } } return r;
  }
  cv.addEventListener('pointerup', e => { if (!deg.delete(e.pointerId)) return; if (drum <= 6) { const t = tinta(loc(e)); t?.b ? v.peAutobuz(t.b) : t?.s ? v.peStatie(t.s) : v.peGol(); } else if (!deg.size && !lin.matches && e.timeStamp - tv < 60 && Math.hypot(...vit) > .15) alunec = vit; atins = performance.now(); });
  cv.addEventListener('pointercancel', e => deg.delete(e.pointerId));
  cv.addEventListener('wheel', e => { e.preventDefault(); atins = performance.now(); v.zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * .0022), ...loc(e)); }, { passive: false });
  cv.addEventListener('keydown', e => { const m = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key]; if (m) { e.preventDefault(); v.peTras(); muta(...m); } if (e.key === '+') v.zoom(1.4); if (e.key === '-') v.zoom(1 / 1.4); });
  v.masoara = () => { W = cv.clientWidth; HH = cv.clientHeight; cv.width = W * DPR; cv.height = HH * DPR; murdar = ceva = true; };
  new ResizeObserver(() => { if (cv.clientWidth !== W || cv.clientHeight !== HH) v.masoara(); }).observe(cv); v.masoara();

  // Străzile, pentru așezarea autobuzelor pe carosabil.
  ia('harta.json').then(d => { locuri = d.loc; for (const r of d.r) if (r[0] > 1) { const p = desf(r, 2); for (let i = 2; i < p.length; i += 2) { const g = [p[i - 2], p[i - 1], p[i], p[i + 1]], n = Math.ceil(Math.hypot(g[2] - g[0], g[3] - g[1]) / 20) || 1, pus = new Set(); for (let j = 0; j <= n; j++) pus.add(cel(g[0] + (g[2] - g[0]) * j / n, g[1] + (g[3] - g[1]) * j / n, 40)); pus.forEach(q => baga(seg, q, g)); } } ceva = true; }).catch(v.peEroareF);
  requestAnimationFrame(cadru);
  return v;
}
/* Autobuzul mărit, pentru panou */
function portret(cv, col, linie, plat, mic) {
  const D = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight, c = cv.getContext('2d'); cv.width = W * D; cv.height = H * D; c.setTransform(D, 0, 0, D, 0, 0);
  if (plat) { const q = bus2d(c, W / 2, H * .6, Math.min(W * .62, H * 1.1), -.35, col, mic); if (linie) placa(c, q[0], q[1] + H * .06, linie, col, '#fff', 1.2); return; }
  const s = Math.min(W * .062, H * .088), p = .5, yaw = .55, a = Math.cos(yaw), n = Math.sin(yaw), k = { s, yaw, P: (X, Y, z = 0) => [W / 2 + (X * a - Y * n) * s, H * .6 + ((X * n + Y * a) * Math.sin(p) - z * Math.cos(p)) * s, 1] };
  const q = bus3d(c, k, { x: 0, y: 0, a: .62 - yaw }, 1, { ...B9, dunga: col }, mic); if (linie) placa(c, q[0], q[1] - 4, linie, col, '#fff', 1.2);
}
