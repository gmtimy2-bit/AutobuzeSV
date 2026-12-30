# Autobuze Suceava live

Harta 3D cu autobuzele TPL Suceava în timp real, cu stații și timpi de sosire estimați.

Pagina: https://gmtimy2-bit.github.io/AutobuzeSV/

- Pozițiile și stațiile vin de la [autobuzesv.ro](https://autobuzesv.ro), noi cam la 6 secunde. Autobuzele parcate în garajele TPL sunt ascunse.
- La fiecare versiune: crește `?v=N` în `index.html` și același număr în `versiune.json`; telefoanele cu pagina deschisă trec singure la ea.
- Fără build: fișierele se servesc așa cum sunt.
- `harta3d.js` desenează orașul, `sosiri.js` calculează sosirile, `app.js` e interfața.
- `flota.js` spune ce autobuze sunt mari (12 m) și care sunt mici (6 m), după numărul de înmatriculare.
- `orar.js` și `orar.json` conțin orarul TPL (preluat de pe tpl-sv.ro pe 24.12.2026) și programul de sărbători; când TPL schimbă orele, se schimbă în `orar.json`.
- `rute.json` conține traseele, deduse din stații și străzi.

Date hartă © [OpenStreetMap](https://www.openstreetmap.org/copyright), licență ODbL. Font Overpass, licență SIL OFL 1.1.
- `limba.js` conține textele în engleză; în cod se scrie româna, cu `tx('...')`. Un text nou are nevoie de un rând acolo.
- Harta pornește în 2D; 3D și satelitul (imagini Esri World Imagery) se aleg din butoanele de pe hartă.
