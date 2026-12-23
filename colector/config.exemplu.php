<?php
// Nu e obligatoriu. Fără config.php, colectorul folosește un fișier SQLite în colector/date/.
// Ca să schimbi ceva: copiază fișierul acesta ca config.php și completează doar ce ai nevoie.
return [
    // MySQL, dacă îl preferi în loc de SQLite:
    // 'dsn' => 'mysql:host=localhost;dbname=NUME_BAZA;charset=utf8mb4',
    // 'user' => 'UTILIZATOR',
    // 'parola' => 'PAROLA',

    // Doar dacă găzduirea pornește cron-ul printr-o adresă web: pune aici un text lung, la întâmplare,
    // apoi folosește https://autobuzesv.ro/colector/colector.php?cheie=TEXTUL
    // 'cheie' => '',

    // De unde vin pozițiile:
    // 'sursa' => 'https://autobuzesv.ro/proxy.php',
];
