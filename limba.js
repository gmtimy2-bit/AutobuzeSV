/* Limba paginii. Textele sunt scrise în română în cod: tx('text {}', valoare). Aici e varianta în engleză a fiecăruia.
   Alegerea se ține minte pe telefon; ?lang=en în adresă deschide direct în engleză. */
'use strict';
const Limba = (() => {
  let l = 'ro'; try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'en' || q === 'ro') localStorage.setItem('abz_limba', q); l = q || localStorage.getItem('abz_limba') || 'ro'; } catch {}
  const EN = {
    'Harta nu s-a încărcat complet. Reîncarcă pagina.': 'The map did not load fully. Reload the page.',
    'Pe traseu': 'On its route', 'Lângă {}': 'Near {}', 'La {} de {}': '{} from {}',
    'În mers, mutat acum {}': 'Moving, last moved {} ago', 'Poziție primită acum': 'Position just received', 'Stă pe loc de {}': 'Stopped for {}', 'Stă pe loc de cel puțin {}': 'Stopped for at least {}',
    'Autobuz mic': 'Small bus', 'Toate liniile': 'All lines', 'Toate stațiile': 'All stops', 'acum': 'now', '1 autobuz': '1 bus', '{} autobuze': '{} buses', '{} de autobuze': '{} buses',
    'Spre {}': 'To {}', 'Linia {}': 'Line {}', 'Liniile {}': 'Lines {}', 'la {}': 'at {}', 'mâine': 'tomorrow',
    'duminică': 'Sunday', 'luni': 'Monday', 'marți': 'Tuesday', 'miercuri': 'Wednesday', 'joi': 'Thursday', 'vineri': 'Friday', 'sâmbătă': 'Saturday',
    'Circulă des': 'Runs often', 'Orele nu sunt anunțate': 'Times not announced', ', apoi {}': ', then {}', 'Apoi {}': 'Then {}', ', apoi la fiecare {} min': ', then every {} min', 'la {} min': 'every {} min',
    'Orar': 'Timetable', 'Azi': 'Today', 'Luni–vineri': 'Mon–Fri', 'Sâmbătă': 'Saturday', 'Duminică': 'Sunday', 'Din {}': 'From {}', '{}–{}, la {} minute': '{}–{}, every {} minutes',
    'Orele nu sunt anunțate încă.': 'Times are not announced yet.', 'Linia nu circulă azi.': 'This line does not run today.', 'Linia nu circulă atunci.': 'This line does not run then.',
    'Ore de plecare de la capăt, după programul TPL.': 'Departure times from the terminus, from the TPL timetable.',
    'Linia {}, {}': 'Line {}, {}', 'niciun autobuz acum': 'no buses now', '{} acum': '{} now',
    'Nicio linie sau stație cu numele acesta. Încearcă doar o parte din nume.': 'No line or stop with this name. Try only part of the name.', 'Nicio stație cu numele acesta. Încearcă doar o parte din nume.': 'No stop with this name. Try only part of the name.',
    'Stații': 'Stops', 'Stațiile tale': 'Your stops', 'În oraș': 'City', 'Metropolitan': 'Metropolitan', 'Se încarcă liniile': 'Loading lines', 'Se încarcă stațiile': 'Loading stops', '{} linii fără autobuze acum': '{} lines with no buses now',
    'Aproape de tine': 'Near you', 'Arată stațiile din apropiere': 'Show nearby stops', 'Arată toate cele {}': 'Show all {}', 'Niciun autobuz acum': 'No buses now', 'La capăt': 'At terminus', 'Stații, în ordinea traseului': 'Stops, in route order',
    'Autobuzul nu mai transmite poziția. Alege altul din listă.': 'This bus no longer sends its position. Choose another from the list.', 'Autobuz de pe linia {}': 'Bus on line {}', 'Așteaptă la capăt': 'Waiting at the terminus', 'Următoarele stații': 'Next stops',
    'Autobuz mic, {} m, {}': 'Small bus, {} m, {}', 'Autobuz mare, {} m, {}': 'Large bus, {} m, {}', 'Număr de înmatriculare: {}': 'Registration number: {}', 'Oprește urmărirea': 'Stop following', 'Urmărește pe hartă': 'Follow on map',
    'Stația nu există. Caut-o după nume.': 'This stop does not exist. Search for it by name.', 'Nicio cursă anunțată în zilele următoare.': 'No trips announced for the next days.', 'Arată încă {}': 'Show {} more', 'Autobuz urmărit acum pe hartă.': 'Bus tracked live on the map.',
    'Celelalte ore sunt aproximative, calculate din orarul TPL. Apasă pe un rând pentru tot orarul liniei.': 'Other times are approximate, worked out from the TPL timetable. Tap a row for the full timetable.', 'Are automat de bilete': 'Has a ticket machine',
    'Scoate de la favorite': 'Remove from favourites', 'Salvează stația': 'Save stop', 'Stația {}': 'Stop {}', 'Linii care opresc aici': 'Lines that stop here',
    'Setări': 'Settings', 'Cum arată harta': 'Map style', 'Clădiri și autobuze în relief': 'Buildings and buses in relief', 'Văzut de sus, simplu': 'Seen from above, simple', 'Satelit': 'Satellite', 'Fotografie din satelit': 'Satellite photo', 'Limba': 'Language', 'Despre hartă': 'About this map',
    'Fără semnal de {}. Reîncerc.': 'No signal for {}. Retrying.', 'Nu pot lua pozițiile. Reîncerc.': 'Cannot get positions. Retrying.', '{}, actualizat acum {}': '{}, updated {} ago', 'Se încarcă autobuzele': 'Loading buses',
    'Fără semnal de la autobuze.': 'No signal from the buses.', 'Pozițiile se actualizează din nou.': 'Positions are updating again.',
    'Browserul nu poate da locația.': 'This browser cannot give your location.', 'Ești în afara zonei Suceava.': 'You are outside the Suceava area.', 'Nu am acces la locație. Permite locația din setările browserului.': 'No access to your location. Allow it in the browser settings.', 'Nu găsesc locația acum. Încearcă din nou.': 'Cannot find your location now. Try again.',
    'Treci la vederea 3D': 'Switch to 3D view', 'Treci la vederea 2D': 'Switch to 2D view',
    // index.html
    'Autobuze Suceava live': 'Suceava buses live', 'Linii și stații': 'Lines and stops', 'Închide, arată toată harta': 'Close, show the whole map', 'Autobuze Suceava': 'Suceava buses', 'Linii': 'Lines', 'Caută linia sau stația': 'Search line or stop', 'Despre': 'About', 'Harta': 'Map', 'Harta autobuzelor': 'Bus map', 'Meniu': 'Menu',
    'Harta orașului. Trage ca s-o miști, săgețile și tastele plus și minus merg și ele.': 'City map. Drag to move it; the arrow keys and plus and minus work too.', 'Locația mea': 'My location', 'Arată toate autobuzele': 'Show all buses', 'Rotește harta': 'Rotate the map', 'Mărește': 'Zoom in', 'Micșorează': 'Zoom out',
    // orar.json
    'Sunt afișate plecările din Cinema Burdujeni; fiecare cursă e dus-întors.': 'Departures from Cinema Burdujeni are shown; every trip is a round trip.',
    'Primele plecări din La Băcănie: 4:30 și 4:50 de luni până vineri, 5:00 duminica.': 'First departures from La Băcănie: 4:30 and 4:50 Monday to Friday, 5:00 on Sunday.',
    'Sâmbăta, prima plecare din Obcini e la 5:00.': 'On Saturday the first departure from Obcini is at 5:00.',
    'Primele plecări din Obcini (La Băcănie): 4:50 și 5:05 de luni până vineri, 5:30 și 5:50 duminica.': 'First departures from Obcini (La Băcănie): 4:50 and 5:05 Monday to Friday, 5:30 and 5:50 on Sunday.',
    'Circulă doar când sunt evenimente la Cetatea de Scaun.': 'Runs only when there are events at the Suceava Fortress.', 'vineri nu circulă': 'does not run on Friday',
    'Prima cursă spre aeroport pleacă la 4:00 din Obcini Flori.': 'The first trip to the airport leaves Obcini Flori at 4:00.', 'merge până în Obcini Flori': 'goes as far as Obcini Flori', 'merge până la Primăria Mitocu Dragomirnei': 'goes as far as Mitocu Dragomirnei town hall',
    'din Orizont continuă ca linia 2': 'continues as line 2 from Orizont', 'se retrage la garaj': 'ends at the depot', 'merge până în Centru': 'goes as far as the centre', 'merge până în Ițcani': 'goes as far as Ițcani',
    'Lucrări pe strada Narciselor: merge ocolit pe strada Mărășești și nu oprește la Colegiul Alimentar și la Catedrală. În weekend și de sărbători merge doar până la Mănăstirea Zamca.': 'Roadworks on Narciselor street: it detours along Mărășești street and does not stop at Colegiul Alimentar or Catedrală. At weekends and on holidays it goes only as far as Zamca Monastery.',
    'În timpul școlii mai e o cursă la 6:40 de la Primăria Bosanci.': 'In term time there is also a 6:40 trip from Bosanci town hall.',
    'Azi liniile metropolitane circulă până la ora 21:00, iar liniile 2 și 4 până la 3:30 noaptea.': 'Today the metropolitan lines run until 21:00, and lines 2 and 4 until 3:30 at night.',
    'De Anul Nou circulă doar liniile 2, 4 și 5, până la ora 21:00. În noaptea de Revelion, 2 și 4 merg până la 3:30.': "On New Year's Day only lines 2, 4 and 5 run, until 21:00. On New Year's Eve, 2 and 4 run until 3:30 at night.",
    'Azi liniile din oraș circulă între 6:00 și 22:00, cu orele de sâmbătă. Metropolitan merg doar câteva linii, cu program redus.': 'Today the city lines run between 6:00 and 22:00, with Saturday times. Only a few metropolitan lines run, with fewer trips.'
  };
  const en = l === 'en';
  return { en, EN, tx: (s, ...p) => { const r = en && EN[s] || s; return p.length ? r.replace(/\{\}/g, () => p.shift()) : r; }, pune: x => { try { localStorage.setItem('abz_limba', x); } catch {} } };
})();
const tx = Limba.tx;
