# Colectorul de timpi

Citește pozițiile autobuzelor la 10 secunde, notează când trece fiecare linie prin fiecare stație și învață cât durează drumul între două stații vecine, pe oră și pe tip de zi (luni-vineri, sâmbătă, duminică). Harta citește duratele din `timpi.php`.

## Instalare

1. Urcă folderul `colector` în rădăcina site-ului (de obicei `public_html`), cu tot cu `rute.json` în el.
2. În panoul găzduirii, la Cron Jobs, adaugă o comandă care pornește **în fiecare minut** (`* * * * *`):

   ```
   php /home/CONTUL_TAU/public_html/colector/colector.php >/dev/null 2>&1
   ```

3. După două minute deschide `https://autobuzesv.ro/colector/timpi.php?stare`. Trebuie să scrie `"merge": true`.

Cere PHP 7.4 sau mai nou, cu PDO SQLite. Pentru MySQL sau pentru un cron pornit printr-o adresă web, vezi `config.exemplu.php`.

## Ce păstrează

- `abz_treceri`: fiecare trecere (ora, linia, sensul, stația, vehiculul), 30 de zile.
- `abz_medii`: durata medie între stații vecine și pauza la capăt. Rămâne permanent și ocupă puțin.
- O durată e folosită pe hartă după cel puțin 3 observații; până atunci harta calculează din viteze medii.
