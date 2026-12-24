/* Sosiri: unde e autobuzul pe traseul liniei, încotro merge și în cât timp ajunge la o stație.
   rute.json = pentru fiecare linie, traseul pe străzi (p, metri) și stațiile în ordine (s: [id, metri de la capăt]). */
'use strict';
const Sosiri = (() => {
  // Viteze măsurate din mersul real al autobuzelor, fără opriri; oprirea se adaugă separat.
  // m/s în oraș, m/s în afara lui, secunde pe oprire. Măsurate seara (23 dec. 2026); ziua, cu trafic, pot fi optimiste.
  const VITEZE = { oras: [7.5, 11, 18], metro: [9, 14.5, 8] }, PAUZA = 300, RAZA_ORAS = 4000;
  const R = {};
  function incarca(d) {
    for (const [l, r] of Object.entries(d)) {
      const w = VITEZE[l[0] === 'M' ? 'metro' : 'oras'], p = []; let x = 0, y = 0; for (let i = 0; i < r.p.length; i += 2) p.push([x += r.p[i], y += r.p[i + 1]]);
      const m = [0], t = [0];
      for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); m.push(m[i - 1] + d); t.push(t[i - 1] + d / (Math.hypot(...p[i]) < RAZA_ORAS ? w[0] : w[1])); }
      R[l] = { l, p, m, t, L: m[m.length - 1], s: r.s, o: w[2] };
    }
  }
  function proiectie(r, x, y, inainte) {                                // cel mai apropiat punct de pe traseu, cu preferință pentru continuitate
    let b = 1e9, rez = null;
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1], q = r.p[i], dx = q[0] - a[0], dy = q[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy);
      const s = r.m[i - 1] + (r.m[i] - r.m[i - 1]) * u, c = d + (inainte == null ? 0 : Math.min(120, Math.abs(s - inainte) * .15));
      if (c < b) { b = c; rez = [s, d]; }
    }
    return rez;
  }
  const timp = (r, s) => { let a = 0, b = r.m.length - 1; while (b - a > 1) { const c = a + b >> 1; r.m[c] <= s ? a = c : b = c; } return r.t[a] + (r.t[b] - r.t[a]) * Math.max(0, Math.min(1, (s - r.m[a]) / (r.m[b] - r.m[a] || 1))); };
  /* Secunde de la a la b. Între două stații vecine folosim durata învățată de colector; unde lipsește, viteza medie plus oprirea. */
  let inv = {};
  function intre(r, a, b) {
    const lo = Math.min(a, b), hi = Math.max(a, b), sens = b >= a ? 1 : -1, I = inv[r.l]?.[sens]; let t = 0;
    for (let i = 1; i < r.s.length; i++) {
      const [ia, sa] = r.s[i - 1], [ib, sb] = r.s[i], x = Math.max(lo, sa), y = Math.min(hi, sb); if (y <= x) continue;
      const d = I?.[sens > 0 ? ia + '>' + ib : ib + '>' + ia], cap = sens > 0 ? sb : sa;
      t += d != null ? d * (y - x) / (sb - sa) : timp(r, y) - timp(r, x) + (cap > lo + 25 && cap < hi - 25 ? r.o : 0);
    }
    return t;
  }
  const pauza = (r, sens) => { const c = r.s[sens > 0 ? r.s.length - 1 : 0][0]; return inv[r.l]?.[sens]?.[c + '>' + c] ?? PAUZA; };
  /* Actualizează b.s (metri pe traseu) și b.sens (+1, -1, 0 = încă necunoscut). */
  function aseaza(b) {
    const r = R[b.linie]; if (b.rl !== b.linie) { b.rl = b.linie; b.s = b.sr = null; b.sens = 0; }
    if (!r) return; const q = proiectie(r, b.X, b.Y, b.s);
    if (q[1] > 250) { b.s = b.sr = null; b.sens = 0; return; }          // în afara traseului
    b.s = q[0]; b.sr ??= b.s;
    if (Math.abs(b.s - b.sr) > 30) { b.sens = Math.sign(b.s - b.sr); b.sr = b.s; }
    else if (b.sens && (b.s - b.sr) * b.sens > 0) b.sr = b.s;
    if (!b.sens) b.sens = b.s < 120 ? 1 : b.s > r.L - 120 ? -1 : 0;
  }
  /* Secunde până la stație. intors = ajunge abia după ce întoarce la capăt. null = nu se poate spune. */
  function pana(b, id) {
    const r = R[b.linie]; if (!r || b.s == null || !b.sens) return null;
    const st = r.s.find(x => x[0] === id); if (!st) return null; const d = (st[1] - b.s) * b.sens;
    if (d > -35) return { t: d < 35 ? 0 : intre(r, b.s, st[1]), sens: b.sens, intors: false };
    const cap = b.sens > 0 ? r.L : 0; return { t: intre(r, b.s, cap) + pauza(r, b.sens) + intre(r, cap, st[1]), sens: -b.sens, intors: true };
  }
  /* Secunde de când a trecut prin stație, în mersul de acum; null dacă nu a ajuns la ea. */
  function trecut(b, id) { const r = R[b.linie], st = r && b.s != null && b.sens && r.s.find(x => x[0] === id); return st && (b.s - st[1]) * b.sens >= 35 ? intre(r, st[1], b.s) : null; }
  const capat = (l, sens) => { const r = R[l]; return r && r.s[sens > 0 ? r.s.length - 1 : 0][0]; };
  const urmatoare = (b, n) => { const r = R[b.linie]; if (!r || b.s == null || !b.sens) return []; const l = r.s.filter(x => (x[1] - b.s) * b.sens > -35); if (b.sens < 0) l.reverse(); return l.slice(0, n).map(x => ({ id: x[0], t: pana(b, x[0]).t })); };
  return { R, incarca, invata: d => { inv = d || {}; }, areInvatate: l => !!inv[l], aseaza, pana, trecut, capat, urmatoare, intre, proiectie };
})();
if (typeof module !== 'undefined') module.exports = Sosiri;
