/* Flota TPL Suceava: ce mașină e în spatele fiecărui număr de înmatriculare.
   O mașină nouă se adaugă în rândul modelului ei. Numerele care lipsesc de aici se desenează ca autobuze mari, fără model.
   Surse: tpl-sv.ro/capacitati-de-transport (câte sunt și ce lungime au), fotobus.msk.ru (numerele).
   Grantonurile mici sunt deduse: 15 numere nelistate la fotobus, exact câte autobuze mici s-au livrat în 2026. */
const Flota = (() => {
  const L = [
    // Mari, 12 metri
    ['Solaris Urbino 12', 12, 'MSV', '10 26 28 31 32 34 35 36 37 38 39 40 41 73 74'],
    ['Granton', 12, 'PMS', '62 64 65 67 68 70 71 72 73 79 80 81 83 84 85 86 89 91 92 93 94 95 96 97 98'],
    ['Granton', 12, 'TSV', '71 80 81 82 84 86 87 88 89 90 91 92 93 95 96 97 98 99'],
    // Mici, 6 metri
    ['King Long', 6, 'PSV', '14 18 24 26 28 29 32 33 34 35 36 37 38 40 41 42 43 44 45 46 49 51 52 53 55 57 58 59 60 61 62 63'],
    ['Granton', 6, 'TSV', '26 27 28 29 30 31 32 34 35 36 37 38 39 40 41'],
    ['Karsan e-Jest', 6, 'MSV', '78 79 81 84 86 88 90 91 93 94 95 96'],
    ['Karsan e-Jest', 6, 'PMS', '41 42 43 45 46 53 56 58 59 61']
  ], m = new Map();
  for (const [model, lung, lit, nr] of L) for (const n of nr.split(' ')) m.set('SV' + n + lit, { model, lung, mic: lung < 9 });
  return id => m.get(String(id).toUpperCase().replace(/[^A-Z0-9]/g, ''));
})();
