/* Orarul TPL. orar.json: pentru fiecare linie, cursele (c) cu plecările de la capăt: z = luni-vineri, s = sâmbătă, d = duminică;
   st = [stație, minute de la plecare, ...]; f = intervalele în care circulă des; vac = plecări care nu merg în vacanța școlară;
   doar = stații prin care trece numai cu plecările dintre două ore; p = plecări care merg doar o parte din drum; fv = plecări care nu merg vinerea; dupa = întoarcerea altei curse (ore deduse).
   scoate = linii care nu opresc de fapt la o stație din lista TPL. */
'use strict';
const Orar = (() => {
  const trad = s => typeof tx === 'function' ? tx(s) : s;
  let J = null; const ZILE = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
  const min = t => { const [a, b] = t.split(':'); return +a * 60 + +b; }, ora = m => Math.floor(m / 60) % 24 + ':' + String(Math.floor(m) % 60).padStart(2, '0');
  const FUS = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  /* Ziua și minutul din Suceava, oricare ar fi fusul telefonului. */
  function acum() { const p = Object.fromEntries(FUS.formatToParts(new Date(Orar.ceas?.() ?? Date.now())).map(x => [x.type, x.value])); return { iso: `${p.year}-${p.month}-${p.day}`, m: +p.hour * 60 + +p.minute + p.second / 60 }; }
  function zi(iso, plus = 0) {
    const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + plus); const i = d.toISOString().slice(0, 10), w = d.getUTCDay(), libera = J.libere.includes(i);
    return { iso: i, w, plus, libera, tip: w === 0 ? 'd' : w === 6 || libera ? 's' : 'z', vac: i >= J.vacanta[0] && i <= J.vacanta[1], sp: J.special[i] };
  }
  const neanuntat = (l, z) => !!z.sp?.fara && (z.sp.fara === 'toate' || z.sp.fara.includes(l));
  const pana = (l, z) => z.sp?.pana || (l[0] === 'M' ? z.sp?.panaM : null), dinLista = (l, z) => z.sp?.l && !(z.sp.oras && l[0] !== 'M');
  /* Ultima plecare într-o zi scurtată; întoarcerile urmează cursa care le aduce. */
  const gataLa = (l, c, z) => min(pana(l, z)) + (c.dupa != null ? J.linii[l].c[c.dupa].min + 5 : 0);
  /* Plecările unei curse într-o zi, în ore scrise. */
  function plecari(l, i, z) {
    const c = J.linii[l].c[i]; if (neanuntat(l, z)) return []; if (dinLista(l, z)) return z.sp.l[l]?.[i] || [];
    let t = c[z.tip]; if (z.vac && c.vac) t = t.filter(x => !c.vac.includes(x)); if (z.w === 5 && c.fv) t = t.filter(x => !c.fv.includes(x));
    if (z.sp?.oras) t = t.filter(x => min(x) >= min(z.sp.oras[0]) && min(x) <= min(z.sp.oras[1]));
    return pana(l, z) ? t.filter(x => min(x) <= gataLa(l, c, z)) : t;
  }
  const des = (l, i, z) => { const c = J.linii[l].c[i], g = pana(l, z) ? gataLa(l, c, z) : 1e9;
    return dinLista(l, z) || neanuntat(l, z) ? [] : (J.linii[l].c[i].f?.[z.tip] || []).filter(([a]) => min(a) < g).map(([a, b, t]) => [min(a), Math.min(min(b), g), t]); };
  /* Următoarele n treceri ale liniei printr-o stație, câte un rând pentru fiecare sens. t = minute de acum. */
  function viitoare(l, id, n = 2) {
    const L = J?.linii[l]; if (!L) return []; const a = acum(), o = new Map(), zile = [0, 1, 2, 3, 4, 5].map(p => zi(a.iso, p));
    L.c.forEach((c, i) => {
      const of = []; for (let k = 0; k < c.st.length; k += 2) if (c.st[k] === id && c.st[k + 1] < c.min - .5) of.push(c.st[k + 1]); if (!of.length) return;
      const ch = c.sens || 0; let r = o.get(ch); if (!r) o.set(ch, r = { l, sens: ch, la: '', cate: -1, v: [], fr: null, necunoscut: 99 });
      const cate = c.z.length + c.s.length; if (cate > r.cate) { r.cate = cate; r.la = c.la.split(', ')[0]; }
      const [dA, dB] = c.doar?.[id]?.map(min) || [0, 1e9];
      for (const z of zile) {
        if (neanuntat(l, z)) { r.necunoscut = Math.min(r.necunoscut, z.plus); break; }
        for (const m of of) {
          for (const x of plecari(l, i, z)) if ((c.p?.[x] == null || m <= c.p[x]) && min(x) >= dA && min(x) <= dB) r.v.push(z.plus * 1440 + min(x) + m - a.m);
          for (let [x, y, t] of des(l, i, z)) { x = Math.max(x, dA); y = Math.min(y, dB); if (x >= y) continue; if (!z.plus && a.m >= x + m && a.m < y + m) r.fr = t; r.v.push(z.plus * 1440 + x + m - a.m); }
        }
      }
    });
    return [...o.values()].map(r => ({ ...r, v: [...new Set(r.v.filter(t => t >= 0 && t < (r.necunoscut * 1440 || 1) - a.m + (r.necunoscut < 99 ? 0 : 1e9)).map(t => Math.round(t * 10) / 10))].sort((x, y) => x - y).slice(0, n + 2) }));
  }
  /* „12:34”, „mâine 6:10” sau „luni 7:20” */
  function cand(t) { const a = acum(), m = a.m + t, p = Math.floor(m / 1440); return (p ? trad(p === 1 ? 'mâine' : ZILE[zi(a.iso, p).w]) + ' ' : '') + ora(m); }
  /* Orarul întreg al unei linii: tip = azi, z, s sau d. */
  function tot(l, tip) {
    const L = J?.linii[l]; if (!L) return null; const a = acum(), azi = zi(a.iso), z = tip === 'azi' ? azi : { tip, plus: 0 };
    return { nota: L.nota, sp: tip === 'azi' ? azi.sp?.t : null, neanuntat: neanuntat(l, z), c: L.c.map((c, i) => ({ de: c.de, la: c.la, t: c.dupa != null ? [] : plecari(l, i, z).map(x => ({ x, trecut: tip === 'azi' && min(x) < a.m, n: c.n?.[x] })), f: c.dupa != null ? [] : (tip === 'azi' ? des(l, i, z).map(([p, q, t]) => [ora(p), ora(q), t]) : c.f?.[tip] || []) })).filter(c => c.t.length || c.f.length) };
  }
  /* Liniile care opresc la o stație: cele din datele TPL plus cele din orarul oficial, fără cele puse greșit. */
  function linii(id, l) {
    if (!J) return l; const o = new Set(l); for (const x in J.linii) if (J.linii[x].c.some(c => c.st.some((q, k) => !(k % 2) && q === id))) o.add(x);
    for (const x of J.scoate?.[id] || []) o.delete(x); const n = x => (x[0] === 'M' ? 1000 : 0) + +x.replace('M', ''); return [...o].sort((a, b) => n(a) - n(b));
  }
  const la = (l, sens) => J?.linii[l]?.c.find(c => c.sens && c.sens === sens)?.la;
  return { la, linii, incarca: d => { J = d; }, gata: () => !!J, viitoare, cand, tot, azi: () => ZILE[zi(acum().iso).w], special: () => J && zi(acum().iso).sp?.t, ceas: null };
})();
if (typeof module !== 'undefined') module.exports = Orar;
