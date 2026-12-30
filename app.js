/* Autobuze Suceava. Fără build: index.html, app.css, harta3d.js, sosiri.js, app.js și fișierele .json.
   Date: /proxy.php (autobuze, noi la vreo 6 s) și /api/data.php (stații), de pe autobuzesv.ro oriunde ar fi pusă pagina.
   Dacă pagina definește window.DEMO, datele vin dintr-o înregistrare. */
(async () => {
'use strict';
const API = /(^|\.)autobuzesv\.ro$/.test(location.hostname) ? '' : 'https://autobuzesv.ro';
const ZONA = { s: 47.4, n: 47.9, v: 25.9, e: 26.6 };
const ORAS = ['1','2','3','4','5','7','15','17','21','22','23','26','28','30'];
const METRO = { M6:'', M8:'Aeroport', M9:'Sf. Ilie Nou', M10:'Sf. Ilie Vechi', M29:'Ruși', M100:'Călugăreni', M101:'Fetești', M102:'Bosanci, Șcheia', M103:'Bosanci', M104:'', M105:'Tișăuți', M106:'Dragomirna', M107:'Lipoveni', M108:'Mitocași', M109:'Moara Carp', M110:'Vornicenii Mari', M111:'', M112:'Pătrăuți', M113:'Văratec', M114:'Prelipca', M115:'', M116:'Mihoveni, Ipotești', M117:'' };

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fara = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cls = l => /^M/.test(l) ? 'metro' : 'oras';
const culoare = l => /^M/.test(l) ? '#cf3a26' : '#2456d6';
const nr = l => `<span class="nr ${cls(l)}">${esc(l)}</span>`;
const cate = n => n === 1 ? tx('1 autobuz') : tx(n % 100 > 19 || (n && n % 100 === 0) ? '{} de autobuze' : '{} autobuze', n);
const dist = (a, b) => Math.hypot((a.lat - b.lat) * 111320, (a.lon - b.lon) * 74980);
const metri = d => d < 950 ? Math.max(10, Math.round(d / 10) * 10) + ' m' : (d / 1000).toFixed(1).replace('.', Limba.en ? '.' : ',') + ' km';
const durata = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min'; };

/* ---------- Stare ---------- */
const toate = new Map(), autobuze = new Map();      // toate = tot ce transmite cu o linie cunoscută; autobuze = ce se vede
let html = '', statii = [], ultima = 0, eroare = false, urmaresc = false, ruta = { tip: 'acasa' };
let fav = new Set();
try { fav = new Set(JSON.parse(localStorage.getItem('abz_fav_stations')) || []); } catch {}
const salveazaFav = () => {
  const v = JSON.stringify([...fav]);
  try { localStorage.setItem('abz_fav_stations', v); document.cookie = 'abz_fav_stations=' + encodeURIComponent(v) + ';max-age=34560000;path=/;SameSite=Lax'; } catch {}
};

/* ---------- Limba ---------- */
function schimbaLimba(x) { if (Limba.en === (x === 'en')) return; Limba.pune(x); const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u); location.reload(); }
if (Limba.en) {
  document.documentElement.lang = 'en'; document.title = tx('Autobuze Suceava live');
  for (const e of document.body.querySelectorAll('*')) { for (const a of ['aria-label', 'title', 'placeholder']) if (e.hasAttribute(a)) e.setAttribute(a, tx(e.getAttribute(a))); for (const n of e.childNodes) if (n.nodeType === 3 && Limba.EN[n.data.trim()]) n.data = tx(n.data.trim()); }
}
$('limba').textContent = Limba.en ? 'RO' : 'EN'; $('limba').lang = Limba.en ? 'ro' : 'en'; $('limba').title = Limba.en ? 'Schimbă în română' : 'Switch to English'; $('limba').setAttribute('aria-label', $('limba').title);
$('limba').onclick = () => schimbaLimba(Limba.en ? 'ro' : 'en');

/* ---------- Harta ---------- */
const h = Harta($('h'));
function puneVedere(mod, tine) {
  h.pune(mod); document.body.dataset.vedere = mod;
  const a = $('v3d'); a.textContent = mod === '3d' ? '2D' : '3D'; a.title = tx(mod === '3d' ? 'Treci la vederea 2D' : 'Treci la vederea 3D'); a.setAttribute('aria-label', a.title);
  $('vsat').setAttribute('aria-pressed', mod === 'sat'); $('sursa').textContent = mod === 'sat' ? '© Esri, Vantor, Earthstar' : '© OpenStreetMap'; $('sursa').href = mod === 'sat' ? 'https://www.esri.com/en-us/legal/copyright-trademarks' : 'https://www.openstreetmap.org/copyright';
  if (tine) { try { localStorage.setItem('abz_vedere', mod); } catch {} busola(); arata(); }
}
{ let m = null; try { m = localStorage.getItem('abz_vedere'); } catch {} puneVedere(m === '3d' || m === 'sat' ? m : '2d'); }
$('v3d').onclick = () => puneVedere(h.mod === '3d' ? '2d' : '3d', true); $('vsat').onclick = () => puneVedere(h.mod === 'sat' ? '2d' : 'sat', true);
const faraMiscare = matchMedia('(prefers-reduced-motion:reduce)');
const oras = () => h.incadreaza([metri2(47.683, 26.285), metri2(47.633, 26.222), metri2(47.672, 26.24), metri2(47.64, 26.268)]);
/* Pe telefon panoul e o foaie care urcă de jos: închisă (se vede toată harta), mică (detalii) sau mare (liste). */
const telefon = matchMedia('(max-width:640px)');
let foaie = 'inchisa', dorita = null;
const BARA = 58, inalt = f => f === 'mare' ? innerHeight - BARA - 64 : f === 'mica' ? Math.min(300, Math.round(innerHeight * .4)) : 0;
function aseaza() {
  const m = telefon.matches, b = m ? inalt(foaie) : 0;
  document.body.dataset.foaie = m ? foaie : ''; document.body.style.setProperty('--foaie', b + 'px');
  // În spatele foii mari harta rămâne pe loc; altfel centrul e în partea care se vede.
  if (!m) h.margini([0, 0, 0, $('panou').offsetWidth + 16]); else if (foaie !== 'mare') h.margini([44, 0, b + BARA, 0]);
  $('panou').inert = m && foaie === 'inchisa';
  document.querySelectorAll('[data-meniu]').forEach(e => { const x = e.dataset.meniu, act = m && foaie === 'inchisa' ? 'harta' : ruta.tip === 'setari' || ruta.tip === 'despre' ? 'setari' : ruta.tip === 'statii' || ruta.tip === 'statia' ? 'statii' : 'linii'; document.body.dataset.pagina = act; x === act ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'); });
}
function puneFoaia(f) { foaie = f; aseaza(); html = ''; arata(); }
aseaza(); oras(); addEventListener('resize', aseaza);
function aratStatii() {
  const l = ruta.tip === 'linia' ? ruta.id : ruta.tip === 'autobuz' ? autobuze.get(ruta.id)?.linie : null;
  h.statii = statii.filter(s => s.lines.length && (ruta.tip === 'statia' && ruta.id === s.id) || (l ? s.lines.includes(l) : h.s > .75 || fav.has(s.name)))
    .map(s => ({ X: s.X, Y: s.Y, nume: s.name, id: s.id, fav: fav.has(s.name), ales: ruta.tip === 'statia' && ruta.id === s.id, col: l ? culoare(l) : null })).sort((a, b) => a.ales - b.ales);
  h.reda();
}
let aproape = false; setInterval(() => { if ((h.s > .75) !== aproape) { aproape = !aproape; aratStatii(); } }, 200);
h.peAutobuz = b => mergi('autobuz-' + b.id, 'mica');
h.peStatie = s => mergi('statia-' + s.id, 'mica');
h.peGol = () => { if (telefon.matches && foaie !== 'inchisa') inchide(); };
h.peEroare = () => nota(tx('Harta nu s-a încărcat complet. Reîncarcă pagina.'));
const inchide = () => ruta.tip === 'linia' ? puneFoaia('inchisa') : mergi('', 'inchisa');
h.peTras = () => { if (urmaresc) { urmareste(false); arata(); } };
function urmareste(da) { urmaresc = da; h.urmarit = da ? autobuze.get(ruta.id) || null : null; }

/* ---------- Autobuze ---------- */
function linieDin(brut) {
  const s = String(brut ?? '').trim().toUpperCase().replace(/[^A-Z0-9]+$/, '').replace(/^(M?)0+(?=\d)/, '$1');
  return ORAS.includes(s) || s in METRO ? s : 'M' + s in METRO ? 'M' + s : null;       // 999, 0, NO_ nu sunt linii
}
const seVede = b => ruta.tip === 'linia' ? b.linie === ruta.id : ruta.tip === 'statia' ? statii.find(s => s.id === ruta.id)?.lines.includes(b.linie) : true;
function aratAutobuze() {
  h.autobuze = [...autobuze.values()].filter(seVede);
  for (const b of autobuze.values()) { b.col = culoare(b.linie); b.ales = ruta.tip === 'autobuz' && ruta.id === b.id; }
  h.reda();
}
/* Garajele TPL: Traian Vuia și Burdujeni. Acolo autobuzele stau cu GPS-ul pornit și cu ultima linie încă setată. */
const GARAJE = [[47.6616, 26.2516], [47.684, 26.28]].map(([lat, lon]) => { const [X, Y] = metri2(lat, lon); return { X, Y }; });
// Linii cu traseul din rute.json mai scurt decât cel real: departe de traseu nu înseamnă că nu circulă.
const SCURTE = ['M104', 'M109', 'M110', 'M111', 'M112', 'M115', 'M116', 'M117'];
const deTraseu = (l, p) => Sosiri.R[l] ? Sosiri.proiectie(Sosiri.R[l], p.X, p.Y)[1] : null;
/* Nu e în cursă: stă în garaj sau e departe de traseul unei linii pe care serverul doar a ținut-o minte (ln). */
function inAfaraCursei(b, acum, nou) {
  const g = GARAJE.find(g => Math.hypot(g.X - b.X, g.Y - b.Y) < 80);
  if (!g) b.garaj = null; else b.garaj ??= { t: acum, deja: nou };
  if (g) {
    const d = deTraseu(b.linie, g), trece = d != null && d <= 150;                       // linia trece chiar pe lângă garaj: așteptăm să vedem că stă
    if (acum - b.garaj.t >= (trece ? 180000 : b.garaj.deja ? 0 : 20000)) return true;
  }
  const d = b.ln && !SCURTE.includes(b.linie) ? deTraseu(b.linie, b) : null;
  if (!(d > 1000) || statii.some(s => s.lines.includes(b.linie) && dist(s, b) < 1000)) b.departe = null; else b.departe ??= { t: acum, deja: nou };
  return !!b.departe && (b.departe.deja || acum - b.departe.t >= 30000);
}
/* Întoarce true dacă s-a schimbat ceva față de citirea dinainte. */
function primeste(date) {
  const acum = Date.now(), gol = ultima ? acum - ultima : 0, pauza = gol > 180000, sare = gol > 12000 || laLoc; let schimbat = false;
  if (pauza) for (const b of toate.values()) { Sosiri.uita(b); b.dir = null; b.urma = [b.X, b.Y]; b.miscat = 0; b.vazut = acum; }
  for (const [id, i] of Object.entries(date || {})) {
    const lat = parseFloat(i?.[2]), lon = parseFloat(i?.[3]), linie = linieDin(i?.[4]);
    // Doar autobuze pornite, cu linie și cu o poziție din zona Sucevei.
    if (String(i?.[1]).toLowerCase() !== 'on' || !linie || !(lat > ZONA.s && lat < ZONA.n && lon > ZONA.v && lon < ZONA.e)) continue;
    const [X, Y] = metri2(lat, lon); let b = toate.get(id); const nou = !b;
    if (nou) { toate.set(id, b = { id, mic: !!Flota(id)?.mic, lat, lon, X, Y, cx: X, cy: Y, dir: null, miscat: 0, vazut: acum, schimb: acum, urma: [X, Y] }); schimbat = true; }
    else if (b.lat !== lat || b.lon !== lon) {
      const de = acum - b.schimb; b.schimb = acum; schimbat = true;
      // Drumul până la poziția nouă ține cât pauza dintre poziții, ca mersul să nu se oprească între ele.
      Object.assign(b, { ax: b.cx, ay: b.cy, X, Y, lat, lon, t0: performance.now(), dur: de > 14000 ? 6000 : Math.max(2500, de * 1.08) });
      // După o pauză autobuzul apare direct unde e acum; alunecarea e doar pentru drumul dintre două citiri apropiate.
      const drum = Math.hypot(X - b.cx, Y - b.cy);
      if (sare || (acum < sarePana && drum > 60) || (de > 14000 && drum > 150)) { Object.assign(b, { cx: X, cy: Y, t0: null, px: null, nas: 0, vz: performance.now() }); }
      // Mișcarea se măsoară de la ultimul loc sigur, nu de la citirea dinainte: sub 15 m e zgomot GPS.
      if (Math.hypot(X - b.urma[0], Y - b.urma[1]) > 15) { b.miscat = acum; b.dir = Math.atan2(Y - b.urma[1], X - b.urma[0]); b.urma = [X, Y]; }
    }
    if (b.linie !== linie) schimbat = true;
    b.linie = linie; b.ln = !!i.ln; b.semn = acum; Sosiri.aseaza(b, acum);
    const as = inAfaraCursei(b, acum, nou); if (as !== b.ascuns) schimbat = true; b.ascuns = as;
  }
  for (const [id, b] of toate) if (acum - b.semn > 25000) { toate.delete(id); schimbat = true; }   // o citire lipsă nu îl șterge
  if (sare) { for (const b of toate.values()) { b.nas = 0; b.vz = performance.now(); } laLoc = false; }
  if (h.ascunde) { h.ascunde = false; schimbat = true; }
  arataPeCele();
  return schimbat;
}
/* Când omul se întoarce în pagină: pozițiile vechi se ascund o clipă, le cerem pe cele de acum și autobuzele apar direct la locul lor. */
let laLoc = false, sarePana = 0, ceasAscuns = 0;
function revenire() {
  if (!ultima || laLoc || Date.now() - ultima < 9000) return;
  laLoc = true; sarePana = Date.now() + 15000; h.ascunde = true; h.reda();
  clearTimeout(ceasAscuns); ceasAscuns = setTimeout(() => { h.ascunde = false; h.reda(); }, 4000);       // fără semnal: măcar ultimele poziții știute
  bate(true);
}
h.peRevenire = () => setTimeout(revenire);
function arataPeCele() {
  autobuze.clear(); for (const [id, b] of toate) if (!b.ascuns) autobuze.set(id, b);
  if (urmaresc && !autobuze.has(ruta.id)) urmareste(false);
  aratAutobuze();
}

/* ---------- Texte ---------- */
function unde(b) {
  const langa = l => l.reduce((m, x) => { const y = dist(x, b); return y < m[1] ? [x, y] : m; }, [null, 1e9]);
  let [s, d] = langa(statii.filter(x => x.lines.includes(b.linie)));
  if (d > 300) [s, d] = langa(statii);                    // în afara traseului: cea mai apropiată stație
  return !s ? tx('Pe traseu') : d < 80 ? s.name : d < 300 ? tx('Lângă {}', s.name) : tx('La {} de {}', metri(d), s.name);
}
function stareBus(b) {
  const a = Date.now();
  if (b.miscat && a - b.miscat < 45000) return tx('În mers, mutat acum {}', durata(a - b.miscat));
  const de = a - (b.miscat || b.vazut);
  return de < 20000 && !b.miscat ? tx('Poziție primită acum') : tx(b.miscat ? 'Stă pe loc de {}' : 'Stă pe loc de cel puțin {}', durata(de));
}
const st = b => `<small data-b="${esc(b.id)}">${stareBus(b)}</small>`;
const randBus = (b, dr = '', cuNr = false) => `<button class="rand" data-mergi="autobuz-${esc(b.id)}">${cuNr ? nr(b.linie) : ''}<span><b>${esc(unde(b))}</b>${st(b)}${b.mic ? `<small>${tx('Autobuz mic')}</small>` : ''}</span>${dr ? `<em>${dr}</em>` : ''}</button>`;
const randStatie = s => `<button class="rand" data-mergi="statia-${s.id}"><span><b>${esc(s.name)}</b><small class="sos">${scurt(s)}</small></span>${h.euGeo ? `<em class="dep">${metri(departe(s))}</em>` : ''}</button>`;
const inapoi = '<button class="inapoi" data-mergi="linii"><svg width="9" height="14" viewBox="0 0 9 14" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M8 1 2 7l6 6"/></svg>' + tx('Toate liniile') + '</button>', inapoiSt = inapoi.replace('data-mergi="linii"', 'data-mergi="statii"').replace(tx('Toate liniile'), tx('Toate stațiile'));
const dela = l => [...autobuze.values()].filter(b => b.linie === l).sort((a, b) => a.id < b.id ? -1 : 1);

/* ---------- Sosiri ---------- */
const peId = new Map();
const minute = t => t < 40 ? tx('acum') : Math.max(1, Math.round(t / 60)) + ' min';
// Capetele liniilor în cerc, cu numele știute de oameni în locul celor din lista de stații.
const CAPETE = { Florilor: 'Sf. Ilie Nou', David: 'Campus Moara', 'Biserica Sfântul Dumitru': 'Ștefan cel Mare', Saliste: 'Vama Șcheia', 'Teatrul Municipal Matei Vișniec': 'Teatrul Municipal' };
const capatul = (l, sens) => { const la = Orar.la(l, sens); if (la) return la.split(', ')[0]; const s = peId.get(Sosiri.capat(l, sens)); return s && (CAPETE[s.name] || s.name); };
const spre = (l, sens) => { const c = capatul(l, sens); return c ? tx('Spre {}', c) : tx('Linia {}', l); };
function sosiri(s) {
  const o = []; if (Date.now() - ultima > 60000) return o;         // poziții vechi: rămâne doar orarul
  for (const b of autobuze.values()) if (s.lines.includes(b.linie)) { const p = Sosiri.pana(b, s.id); if (p && p.t < 5400) o.push({ b, ...p }); }
  return o.sort((x, y) => x.t - y.t);
}
/* Ce vine la stație: un rând pe linie și sens, cu următoarele două treceri. Autobuzele urmărite prin GPS înlocuiesc cursa din orar pe care o fac. */
function vin(s) {
  const viu = sosiri(s), pus = new Set(), o = [];
  for (const l of s.lines) for (const r of Orar.viitoare(l, s.id)) {
    const g = viu.filter(x => x.b.linie === l && !x.intors && !pus.has(x) && (!r.sens || x.sens === r.sens)); g.forEach(x => pus.add(x));
    const dus = [...toate.values()].filter(b => b.linie === l).flatMap(b => (r.sens ? [r.sens] : [1, -1]).map(x => Sosiri.trecut(b, s.id, x))).filter(t => t != null).map(t => -t / 60);   // a trecut deja: cursa lui nu mai vine
    const lim = t => Math.min(20, .45 * Math.min(60, ...r.v.filter(x => x !== t).map(x => Math.abs(x - t))));   // cât de departe de oră poate fi autobuzul care face cursa
    const v = g.map(x => ({ t: x.t / 60, b: x.b })).concat(r.fr ? [] : r.v.filter(t => !g.some(x => Math.abs(x.t / 60 - t) < lim(t)) && !dus.some(x => t - x < lim(t))).map(t => ({ t }))).sort((x, y) => x.t - y.t).slice(0, 2);
    if (v.length || r.fr || r.necunoscut < 99) o.push({ l, la: !r.sens && v[0]?.b ? capatul(l, v[0].b.sens) || r.la : r.la, v, fr: r.fr });
  }
  // Fără orar pentru linie: rămâne doar ce se vede pe hartă.
  for (const x of viu) if (!pus.has(x) && !x.intors && !o.some(r => r.l === x.b.linie && r.v.some(q => q.b === x.b)) && !Orar.viitoare(x.b.linie, s.id).length) o.push({ l: x.b.linie, la: capatul(x.b.linie, x.sens) || x.b.linie, v: [{ t: x.t / 60, b: x.b }] });
  const k = r => r.v[0]?.b ? r.v[0].t : r.fr ? Math.min(6, r.v[0]?.t ?? 6) : r.v[0]?.t ?? 1e6;
  return o.sort((x, y) => k(x) - k(y));
}
const laOra = t => { const c = Orar.cand(t); return /^\d/.test(c) ? tx('la {}', c) : c; };
const peste = q => q.t < 60 ? minute(q.t * 60) : Orar.cand(q.t);
function randVine({ l, la, v, fr }) {
  const [a, b] = v, jos = !a ? tx(fr ? 'Circulă des' : 'Orele nu sunt anunțate') : (a.t < 60 ? laOra(a.t) : '') + (b ? tx(a.t < 60 ? ', apoi {}' : 'Apoi {}', laOra(b.t)) : fr ? tx(', apoi la fiecare {} min', fr) : '');
  return `<button class="rand" data-mergi="${a?.b ? 'autobuz-' + esc(a.b.id) : 'linia-' + esc(l)}">${nr(l)}<span><b>${tx('Spre {}', esc(la))}</b><small>${esc(jos)}</small></span><em${a?.b ? ' class="viu"' : ''}>${a ? peste(a) : fr ? tx('la {} min', fr) : ''}</em></button>`;
}
let toateVin = false, ziOrar = 'azi';
function orarul(l) {
  const o = Orar.tot(l, ziOrar); if (!o) return ''; let n = 0; const note = [];
  const ore = c => { let urm = false; return c.t.map(x => { const u = ziOrar === 'azi' && !x.trecut && !urm; if (u) urm = true; if (x.n) note.push(`${x.x}: ${tx(x.n)}`); return `<li class="${x.trecut ? 'dus' : u ? 'urm' : ''}">${x.x}${x.n ? '*' : ''}</li>`; }).join(''); };
  const c = o.c.map(c => `<h4>${tx('Din {}', esc(c.de))}</h4>${c.f.map(([a, b, t]) => `<p class="nota">${tx('{}–{}, la {} minute', a, b, t)}</p>`).join('')}${c.t.length ? `<ul class="ore">${ore(c)}</ul>` : ''}`).join('');
  return `<h3>${tx('Orar')}</h3><div class="zile">${[['azi', tx('Azi')], ['z', tx('Luni–vineri')], ['s', tx('Sâmbătă')], ['d', tx('Duminică')]].map(([k, t]) => `<button data-orar="${k}" aria-pressed="${ziOrar === k}">${t}</button>`).join('')}</div>`
    + (o.sp ? `<p class="nota">${esc(tx(o.sp))}</p>` : '') + (c || `<p class="nimic">${tx(o.neanuntat ? 'Orele nu sunt anunțate încă.' : ziOrar === 'azi' ? 'Linia nu circulă azi.' : 'Linia nu circulă atunci.')}</p>`)
    + [...new Set(note)].map(x => `<p class="nota">* ${esc(x)}</p>`).join('') + (o.nota ? `<p class="nota">${esc(tx(o.nota))}</p>` : '') + `<p class="nota">${tx('Ore de plecare de la capăt, după programul TPL.')}</p>`;
}
const scurt = s => { const v = new Set(), l = vin(s).filter(x => x.v[0]?.t < 60 && !v.has(x.l) && v.add(x.l)).slice(0, 3); return l.length ? l.map(x => `<i class="${cls(x.l)}">${esc(x.l)}</i> ${minute(x.v[0].t * 60)}`).join(' &nbsp;') : tx('Liniile {}', esc(s.lines.join(', '))); };
const departe = s => dist(s, h.euGeo);
let toateSt = false;

/* ---------- Vederi ---------- */
const placaL = l => { const n = dela(l).length; return `<button class="${cls(l)}${n ? '' : ' gol'}" data-mergi="linia-${l}" aria-label="${tx('Linia {}, {}', l, n ? cate(n) : tx('niciun autobuz acum'))}">${l}${n ? `<small>${tx('{} acum', n)}</small>` : ''}</button>`; };
let restDeschis = false;
const vederi = {
  acasa() {
    const q = fara($('cauta').value.trim());
    let o = [...ORAS], m = Object.keys(METRO), s = statii.filter(x => x.lines.length && fav.has(x.name));
    if (q) {
      const k = q.replace(/^(linia|line)\s*/, '');
      o = o.filter(l => fara(l).startsWith(k)); m = m.filter(l => fara(l).startsWith(k) || l.slice(1).startsWith(k) || fara(METRO[l] || '').includes(k));
      s = statii.filter(x => x.lines.length && fara(x.name).includes(q)).slice(0, 30);
      if (!o.length && !m.length && !s.length) return `<p class="nimic">${tx('Nicio linie sau stație cu numele acesta. Încearcă doar o parte din nume.')}</p>`;
    }
    const bl = (t, l) => l.length ? `<h3>${t}</h3><div class="linii">${l.map(placaL).join('')}</div>` : '';
    const f = s.length ? `<h3>${tx(q ? 'Stații' : 'Stațiile tale')}</h3>${s.map(randStatie).join('')}` : '';
    if (q) return bl(tx('În oraș'), o) + bl(tx('Metropolitan'), m) + f;
    const are = l => dela(l).length, rest = [...o, ...m].filter(l => !are(l));
    if (!ultima) return `<p class="nimic">${tx('Se încarcă liniile')}</p>`;
    return f + bl(tx('În oraș'), o.filter(are)) + bl(tx('Metropolitan'), m.filter(are)) + (rest.length ? `<details${restDeschis ? ' open' : ''}><summary>${tx('{} linii fără autobuze acum', rest.length)}</summary><div class="linii">${rest.map(placaL).join('')}</div></details>` : '');
  },
  linii: () => vederi.acasa(),
  statii() {
    const q = fara($('cauta').value.trim());
    if (!statii.length) return `<p class="nimic">${tx('Se încarcă stațiile')}</p>`;
    const cu = statii.filter(s => s.lines.length);
    if (q) { const l = cu.filter(s => fara(s.name).includes(q)); return l.length ? l.slice(0, 40).map(randStatie).join('') : `<p class="nimic">${tx('Nicio stație cu numele acesta. Încearcă doar o parte din nume.')}</p>`; }
    const f = cu.filter(s => fav.has(s.name)), a = h.euGeo ? [...cu].sort((x, y) => departe(x) - departe(y)).slice(0, 8) : [], t = toateSt ? cu : cu.slice(0, 25);
    return (f.length ? `<h3>${tx('Stațiile tale')}</h3>${f.map(randStatie).join('')}` : '')
      + (a.length ? `<h3>${tx('Aproape de tine')}</h3>${a.map(randStatie).join('')}` : `<div class="act"><button class="plin" data-loc>${tx('Arată stațiile din apropiere')}</button></div>`)
      + `<h3>${tx('Toate stațiile')}</h3>${t.map(randStatie).join('')}${toateSt ? '' : `<div class="act"><button data-toate>${tx('Arată toate cele {}', cu.length)}</button></div>`}`;
  },
  linia(l) {
    const ord = (Sosiri.R[l]?.s || []).map(x => x[0]), b = dela(l), s = statii.filter(x => x.lines.includes(l)).sort((x, y) => (ord.indexOf(x.id) + 1 || 999) - (ord.indexOf(y.id) + 1 || 999));
    return `${inapoi}<div class="cap">${nr(l)}<div><h2>${esc(METRO[l] || tx('Linia {}', l))}</h2><p>${b.length ? tx('{} acum', cate(b.length)) : tx('Niciun autobuz acum')}</p></div></div>`
      + b.map(x => randBus(x, x.laCapat ? tx('La capăt') : x.sens ? esc(spre(l, x.sens)) : '')).join('') + orarul(l)
      + (s.length ? `<h3>${tx('Stații, în ordinea traseului')}</h3>${s.map(x => `<button class="rand" data-mergi="statia-${x.id}"><span><b>${esc(x.name)}</b></span></button>`).join('')}` : '');
  },
  autobuz(id) {
    const b = autobuze.get(id);
    if (!b && !ultima) return inapoi;
    if (!b) return `${inapoi}<p class="nimic">${tx('Autobuzul nu mai transmite poziția. Alege altul din listă.')}</p>`;
    return `${inapoi.replace('data-mergi="linii"', `data-mergi="linia-${b.linie}"`).replace(tx('Toate liniile'), tx('Linia {}', esc(b.linie)))}<canvas id="pb" role="img" aria-label="${tx('Autobuz de pe linia {}', esc(b.linie))}"></canvas><div class="cap">${nr(b.linie)}<div><h2>${esc(b.laCapat ? tx('Așteaptă la capăt') : b.sens ? spre(b.linie, b.sens) : unde(b))}</h2><p>${esc(b.laCapat || b.sens ? unde(b) : '')}</p><p data-b="${esc(id)}">${stareBus(b)}</p></div></div>${(u => u.length ? `<h3>${tx('Următoarele stații')}</h3>${u.map(x => ({ s: peId.get(x.id), t: x.t })).filter(x => x.s).map(x => `<button class="rand mic" data-mergi="statia-${x.s.id}"><span><b>${esc(x.s.name)}</b></span><em>${minute(x.t)}</em></button>`).join('')}` : '')(Sosiri.urmatoare(b, 6))}${orarul(b.linie)}<p class="nimic">${(f => f ? tx(f.mic ? 'Autobuz mic, {} m, {}' : 'Autobuz mare, {} m, {}', f.lung, f.model) + '<br>' : '')(Flota(id))}${tx('Număr de înmatriculare: {}', esc(id.replace(/^([A-Z]{1,2})(\d+)([A-Z]+)$/, '$1 $2 $3')))}</p>
      <div class="act"><button class="plin" data-urm>${tx(urmaresc ? 'Oprește urmărirea' : 'Urmărește pe hartă')}</button><a href="https://www.google.com/maps?q=${b.lat},${b.lon}" target="_blank" rel="noopener">Google Maps</a></div>`;
  },
  statia(id) {
    const s = statii.find(x => x.id === id);
    if (!s && !statii.length) return inapoiSt + `<p class="nimic">${tx('Se încarcă stațiile')}</p>`;
    if (!s) return inapoiSt + `<p class="nimic">${tx('Stația nu există. Caut-o după nume.')}</p>`;
    const b = [...autobuze.values()].filter(x => s.lines.includes(x.linie)).map(x => ({ x, d: dist(x, s) })).sort((p, q) => p.d - q.d);
    const e = fav.has(s.name), so = vin(s), cat = toateVin ? so.length : 12, sp = Orar.special();
    return `${inapoiSt}<h2 class="mare">${esc(s.name)}</h2>
      ${sp ? `<p class="nota">${esc(tx(sp))}</p>` : ''}${so.slice(0, cat).map(randVine).join('') || `<p class="nimic">${tx('Nicio cursă anunțată în zilele următoare.')}</p>`}${so.length > cat ? `<div class="act"><button data-vin>${tx('Arată încă {}', so.length - cat)}</button></div>` : ''}<p class="nota">${so.some(x => x.v[0]?.b) ? `<i class="punct"></i>${tx('Autobuz urmărit acum pe hartă.')} ` : ''}${tx('Celelalte ore sunt aproximative, calculate din orarul TPL. Apasă pe un rând pentru tot orarul liniei.')}</p>${s.hasFare ? `<p class="nimic" style="padding:4px 0 0">${tx('Are automat de bilete')}</p>` : ''}
      <div class="act"><button class="${e ? '' : 'plin'}" data-fav="${id}">${tx(e ? 'Scoate de la favorite' : 'Salvează stația')}</button><a href="https://www.google.com/maps?q=${s.lat},${s.lon}" target="_blank" rel="noopener">Google Maps</a></div>
      ${s.image && !window.DEMO ? `<img class="poza" loading="lazy" src="${API}/${esc(s.image.replace(/^\//, ''))}" alt="${tx('Stația {}', esc(s.name))}">` : ''}
      <h3>${tx('Linii care opresc aici')}</h3><div class="chips">${s.lines.map(l => `<button class="nr ${cls(l)}" data-mergi="linia-${esc(l)}">${esc(l)}</button>`).join('')}</div>`;
  },
  setari: () => `<h2 class="mare">${tx('Setări')}</h2><h3>${tx('Cum arată harta')}</h3><div class="vederi">${[['2d', '2D', tx('Văzut de sus, simplu')], ['3d', '3D', tx('Clădiri și autobuze în relief')], ['sat', tx('Satelit'), tx('Fotografie din satelit')]].map(([x, t, d]) => `<button data-vedere="${x}" aria-pressed="${h.mod === x}"><canvas data-p="${x}"></canvas><b>${t}</b><small>${d}</small></button>`).join('')}</div><h3>${tx('Limba')}</h3><div class="zile limbi">${[['ro', 'Română'], ['en', 'English']].map(([k, n]) => `<button data-limba="${k}" lang="${k}" aria-pressed="${Limba.en === (k === 'en')}">${n}</button>`).join('')}</div><button class="rand sus" data-mergi="despre"><span><b>${tx('Despre hartă')}</b></span></button>`,
  despre: () => inapoi + '<div class="text">' + $(Limba.en ? 'despre-en' : 'despre').innerHTML + '</div>'
};
function arata() {
  if (telefon.matches && foaie === 'inchisa') return;
  const nou = vederi[ruta.tip](ruta.id), v = $('vedere');
  if (nou === html) return;
  html = nou;
  const vechi = new Map([...v.querySelectorAll('.rand[data-mergi] em')].map(e => [e.parentNode.dataset.mergi, e.textContent]));
  const a = document.activeElement, k = v.contains(a) && a.dataset ? Object.keys(a.dataset).filter(x => x !== 'b' && x !== 'p').map(x => `[data-${x}="${CSS.escape(a.dataset[x])}"]`).join('') : '', y = v.scrollTop;
  v.innerHTML = nou; v.scrollTop = y;
  // Minutele care s-au schimbat se rotesc scurt, ca să se vadă că e un timp nou.
  if (!faraMiscare.matches) v.querySelectorAll('.rand[data-mergi] em').forEach(e => { const x = vechi.get(e.parentNode.dataset.mergi); if (x && x !== e.textContent) e.animate([{ transform: 'translateY(-70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.9,.3,1.2)' }); });
  if ($('pb')?.clientWidth) { const b = autobuze.get(ruta.id); portret($('pb'), culoare(b.linie), b.linie, h.plat, b.mic); }
  v.querySelectorAll('[data-p]').forEach(e => portret(e, '#2456d6', '', e.dataset.p !== '3d'));
  if (k) v.querySelector(k)?.focus({ preventScroll: true });
}
let anuntat = '';
function secunda() {
  document.querySelectorAll('[data-b]').forEach(e => { const b = autobuze.get(e.dataset.b); if (b) e.textContent = stareBus(b); });
  const e = $('stare'), p = $('pastila'); p.dataset.s = e.dataset.s = eroare ? 'rau' : '';
  p.textContent = e.textContent = eroare ? (ultima ? tx('Fără semnal de {}. Reîncerc.', durata(Date.now() - ultima)) : tx('Nu pot lua pozițiile. Reîncerc.')) : ultima ? tx('{}, actualizat acum {}', cate(autobuze.size), durata(Date.now() - ultima)) : tx('Se încarcă autobuzele');
  // Cititoarele de ecran aud doar schimbările de stare, nu fiecare secundă.
  const a = eroare ? tx('Fără semnal de la autobuze.') : anuntat && tx('Pozițiile se actualizează din nou.'); if (a !== anuntat && (eroare || anuntat)) $('anunt').textContent = anuntat = a;
}

/* La schimbarea paginii: înainte vine din dreapta, înapoi din stânga; listele se așază rând pe rând. */
const NIVEL = { linia: 1, statia: 1, autobuz: 2 };
function intra(de) {
  const v = $('vedere'), d = Math.sign((NIVEL[ruta.tip] || 0) - (NIVEL[de.tip] || 0)); if (faraMiscare.matches) return;
  if (d) return v.animate([{ opacity: 0, transform: `translateX(${d * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.3,1)' });
  [...v.querySelectorAll('.linii button,.rand,.vederi button')].slice(0, 24).forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(10px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 14, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
}

/* ---------- Navigare ---------- */
function mergi(x, f = null) { dorita = f; if (location.hash.slice(1) === x) return citesteRuta(); location.hash = x; }
function citesteRuta() {
  const m = location.hash.slice(1).match(/^(linia|linii|statia|statii|autobuz|despre|setari)-?(.*)$/);
  toateVin = false; ziOrar = 'azi'; const de = ruta, deF = foaie; ruta = !m ? { tip: 'acasa' } : { tip: m[1], id: m[1] === 'statia' ? +m[2] : m[2] };
  foaie = dorita || ({ acasa: 'inchisa', linii: 'mare', statii: 'mare', despre: 'mare', setari: 'mica' }[ruta.tip] || 'mica'); dorita = null; html = ''; aseaza();
  const tr = ruta.tip === 'linia' ? ruta.id : ruta.tip === 'autobuz' ? autobuze.get(ruta.id)?.linie : null; h.traseu = Sosiri.R[tr] ? { p: Sosiri.R[tr].p, col: culoare(tr) } : null;
  urmareste(ruta.tip === 'autobuz' && autobuze.has(ruta.id));
  $('panou').classList.toggle('detaliu', !['acasa', 'linii', 'statii'].includes(ruta.tip));
  aratAutobuze(); arata(); $('vedere').scrollTop = 0; aratStatii(); if (de.tip !== ruta.tip || de.id !== ruta.id || deF === 'inchisa') intra(de);
  if (ruta.tip === 'linia') h.incadreaza([...statii.filter(s => s.lines.includes(ruta.id)), ...dela(ruta.id)].map(s => [s.X, s.Y]));
  if (ruta.tip === 'statia') { const s = statii.find(x => x.id === ruta.id); if (s) h.centru(s.X, s.Y, Math.max(h.s, 1.8)); }
  if (urmaresc) { const b = autobuze.get(ruta.id); h.centru(b.px ?? b.X, b.py ?? b.Y, Math.max(h.s, 2.4)); }
}
addEventListener('hashchange', citesteRuta);
$('vedere').addEventListener('click', e => {
  const t = e.target.closest('[data-mergi],[data-fav],[data-urm],[data-loc],[data-toate],[data-vedere],[data-limba],[data-orar],[data-vin]'); if (!t) return;
  if (t.dataset.mergi != null) { $('cauta').value = ''; const x = t.dataset.mergi; return mergi(x); }
  if (t.dataset.vedere) return t.dataset.vedere === h.mod ? null : puneVedere(t.dataset.vedere, true);
  if (t.dataset.limba) return schimbaLimba(t.dataset.limba);
  if ('loc' in t.dataset) return porneste(true);
  if (t.dataset.orar) { ziOrar = t.dataset.orar; return arata(); }
  if ('vin' in t.dataset) { toateVin = true; return arata(); }
  if ('toate' in t.dataset) { toateSt = true; return arata(); }
  if (t.dataset.fav) { const n = statii.find(s => s.id === +t.dataset.fav).name; fav.has(n) ? fav.delete(n) : fav.add(n); salveazaFav(); aratStatii(); }
  else { urmareste(!urmaresc); const b = h.urmarit; if (b) h.centru(b.px, b.py, Math.max(h.s, 2.4)); }
  arata();
});
$('vedere').addEventListener('toggle', e => { restDeschis = e.target.open; html = ''; }, true);
$('cauta').addEventListener('input', () => { if (!['acasa', 'linii', 'statii'].includes(ruta.tip)) mergi('linii', 'mare'); arata(); $('vedere').scrollTop = 0; });
document.querySelectorAll('[data-meniu]').forEach(e => { e.onclick = () => { const x = e.dataset.meniu; $('cauta').value = ''; mergi(x === 'harta' ? '' : x, x === 'harta' ? 'inchisa' : x === 'setari' ? 'mica' : 'mare'); }; });
$('inchide').onclick = inchide;
/* Foaia se trage cu degetul de mâner. */
{ const m = $('maner'), p = $('panou'); let y0 = null, h0 = 0, mutat = 0;
  m.onpointerdown = e => { y0 = e.clientY; h0 = p.offsetHeight; mutat = 0; m.setPointerCapture(e.pointerId); p.style.transition = 'none'; };
  m.onpointermove = e => { if (y0 == null) return; mutat = e.clientY - y0; p.style.height = Math.max(40, Math.min(inalt('mare'), h0 - mutat)) + 'px'; };
  m.onpointerup = m.onpointercancel = () => { if (y0 == null) return; y0 = null; const a = p.offsetHeight; p.style.height = p.style.transition = '';
    if (Math.abs(mutat) < 6) return puneFoaia(foaie === 'mare' ? 'mica' : 'mare');
    const f = mutat > 0 ? (a > inalt('mica') + 60 ? 'mica' : 'inchisa') : 'mare'; f === 'inchisa' ? inchide() : puneFoaia(f); };
}
$('zp').onclick = () => h.zoom(1.6); $('zm').onclick = () => h.zoom(1 / 1.6);
let grade = 0; const busola = () => { const u = h.yaw * 180 / Math.PI; grade += ((u - grade) % 360 + 540) % 360 - 180; $('ac').style.transform = `rotate(${grade}deg)`; };
$('rot').onclick = () => { h.roteste(); busola(); };
busola();
$('tot').onclick = () => { if (urmaresc) urmareste(false); ['acasa', 'linii'].includes(ruta.tip) ? oras() : h.incadreaza(h.autobuze.map(b => [b.X, b.Y])); arata(); };

/* ---------- Locația mea ---------- */
const nota = (t, ms) => { $('nota').textContent = t; $('nota').hidden = false; if (ms) setTimeout(() => { $('nota').hidden = true; }, ms); };
let ceas = null;
const tine = x => { try { x ? localStorage.setItem('abz_fara_loc', '1') : localStorage.removeItem('abz_fara_loc'); } catch {} };
const opresteEu = () => { navigator.geolocation?.clearWatch(ceas); h.eu = h.euGeo = ceas = null; h.reda(); $('eu').setAttribute('aria-pressed', 'false'); arata(); };
const laMine = () => { h.euT = performance.now(); if (urmaresc) urmareste(false); h.centru(...h.eu, Math.max(h.s, .95)); };
/* cerut = omul a apăsat butonul. La deschidere cerem locația singuri și mergem acolo doar dacă nu s-a umblat deja la hartă. */
function porneste(cerut) {
  if (!navigator.geolocation) return cerut && nota(tx('Browserul nu poate da locația.'), 4000);
  if (cerut) tine(false);
  if (ceas != null) return h.eu && laMine();
  $('eu').setAttribute('aria-pressed', 'true');
  ceas = navigator.geolocation.watchPosition(p => {
    const prima = !h.eu, { latitude: lat, longitude: lon } = p.coords;
    h.euGeo = { lat, lon }; h.eu = metri2(lat, lon); h.reda();
    if (!prima) return;
    const inZona = lat > ZONA.s && lat < ZONA.n && lon > ZONA.v && lon < ZONA.e;
    if (!inZona) { opresteEu(); if (cerut) nota(tx('Ești în afara zonei Suceava.'), 5000); return; }
    if (cerut ? ruta.tip !== 'statii' : !h.folosit && ruta.tip === 'acasa' && (foaie === 'inchisa' || !telefon.matches)) laMine();
    arata();
  }, e => { if (h.eu && e.code !== 1) return; opresteEu(); if (cerut) nota(tx(e.code === 1 ? 'Nu am acces la locație. Permite locația din setările browserului.' : 'Nu găsesc locația acum. Încearcă din nou.'), 5000); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
}
$('eu').onclick = () => {
  if (!h.eu) return ceas != null ? opresteEu() : porneste(true);
  if (Math.hypot(h.x - h.eu[0], h.y - h.eu[1]) * h.s > 40) return laMine();
  tine(true); opresteEu();
};

/* ---------- Date ---------- */
let demo = null;
async function iaAutobuze() {
  if (demo) {
    const t = ((Date.now() - demo.start) / 1000) % demo.t[demo.t.length - 1]; let i = 0;
    while (demo.t[i + 1] <= t) i++;
    const o = {};
    for (const [id, l, p] of demo.v) { let k = null; for (const x of p) { if (x[0] > i) break; k = x; } if (k && k[1] != null) o[id] = { 1: 'on', 2: k[1], 3: k[2], 4: l }; }
    return o;
  }
  const r = await fetch(API + '/proxy.php', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw Error(r.status);
  const d = await r.json(); if (d?.success === false) throw Error(d.error); return d;
}
/* Serverul ține un răspuns 5 secunde, apoi dă poziții noi. Întrebăm imediat după, și din secundă în secundă până apar. */
let cronometru = 0, inLucru = false, laFel = 0, desenat = 0, cerere = 0;
async function bate(acum) {
  if (inLucru && !acum) return; const nr = ++cerere;               // la revenire nu așteptăm o cerere rămasă agățată
  inLucru = true; clearTimeout(cronometru); let nou = false;
  try { const d = await iaAutobuze(); if (nr !== cerere) return; nou = primeste(d); ultima = Date.now(); eroare = false; }
  catch (e) { if (nr !== cerere) return; nou = !eroare; eroare = true; console.warn(e); if (toate.size && Date.now() - ultima > 300000) { toate.clear(); arataPeCele(); nou = true; } }
  inLucru = false; laFel = nou ? 0 : laFel + 1;
  if (nou || Date.now() - desenat > 10000) { desenat = Date.now(); arata(); }
  secunda();
  if (!document.hidden) cronometru = setTimeout(() => bate(), eroare ? 5000 : nou ? 5100 : laFel < 6 ? 1000 : 5000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { revenire(); arata(); if (!laLoc) bate(); vezi(true); } });
addEventListener('pageshow', e => { if (e.persisted) vezi(true); });

/* O pagină lăsată deschisă pe telefon ar rula la nesfârșit codul vechi: întrebăm dacă există o versiune mai nouă și o luăm. */
const VERS = +(VERSIUNE.match(/v=(\d+)/)?.[1] || 0); let atinsLa = Date.now();
addEventListener('pointerdown', () => { atinsLa = Date.now(); }, { capture: true, passive: true });
async function vezi(revenit) {
  if (!VERS || window.DEMO) return;
  try {
    const r = await fetch('versiune.json?_=' + Date.now(), { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (!r.ok) return;
    const { v } = await r.json(); if (!(v > VERS) || (!revenit && Date.now() - atinsLa < 60000)) return;      // nu întrerupem pe cineva care umblă la hartă
    const [n, t] = (sessionStorage.getItem('abz_versiune') || '').split('|'); if (+n === v && Date.now() - t < 600000) return;   // o singură încercare la 10 minute
    sessionStorage.setItem('abz_versiune', v + '|' + Date.now()); location.replace(location.pathname + '?v=' + v + location.hash);
  } catch {}
}

arata();
if (window.DEMO) { demo = await (await fetch(window.DEMO)).json(); demo.start = Date.now(); $('eu').hidden = true; nota(window.DEMO_NOTA); }
let oprit = false; try { oprit = localStorage.getItem('abz_fara_loc') === '1'; } catch {}
if (!demo && !oprit) porneste(false);
// Duratele învățate de colector (vezi colector/). Dacă nu e instalat, rămâne calculul din viteze medii.
const invata = () => fetch(API + '/colector/timpi.php', { signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null).then(d => { if (d?.timpi) Sosiri.invata(d.timpi); }).catch(() => {});
if (!demo) { invata(); setInterval(() => { if (!document.hidden) invata(); }, 9e5); }
/* Un fișier care nu vine din prima se cere din nou, tot mai rar, fără să blocheze harta. */
const w = ms => new Promise(r => setTimeout(r, ms));
async function insista(f) { for (let i = 0; ; i++) try { return await f(); } catch (e) { console.warn(e); await w(Math.min(30000, 1500 * 2 ** i)); } }
const cere = u => insista(() => fetch(u, { signal: AbortSignal.timeout(12000) }).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); })), V = VERSIUNE ? '?' + VERSIUNE : '';
let brute = null;
function puneStatii() {
  if (!brute) return;
  statii = brute.map(s => { const [X, Y] = metri2(s.lat, s.lon); return { ...s, X, Y, lines: Orar.linii(s.id, s.lines || []) }; }).sort((a, b) => a.name.localeCompare(b.name, 'ro'));
  for (const s of statii) peId.set(s.id, s);
  html = ''; arata(); aratStatii(); aratAutobuze();
}
const orar = cere('orar.json' + V).then(d => { Orar.incarca(d); puneStatii(); });
const trasee = cere('rute.json' + V).then(d => { Sosiri.incarca(d); });
const lista = (demo ? Promise.resolve(demo) : cere(API + '/api/data.php')).then(d => { brute = d.stations; puneStatii(); });
if (location.hash.length > 1) citesteRuta();
setInterval(secunda, 1000);
await Promise.race([trasee, w(5000)]); const prima = bate();
// Când sunt toate, pagina din adresă se așază pe hartă, dacă omul nu a umblat deja.
Promise.all([orar, trasee, lista, prima]).then(() => { if (location.hash.length > 1 && !h.folosit) citesteRuta(); else { arata(); aratStatii(); } });
setTimeout(vezi, 4000); setInterval(() => { if (!document.hidden) vezi(); }, 3e5);
})();
