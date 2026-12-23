<?php
/* Comun pentru colector.php și timpi.php: setări, bază de date, trasee și calculul trecerilor prin stații.
   Calculul poziției pe traseu e același ca în sosiri.js. */
declare(strict_types=1);
date_default_timezone_set('Europe/Bucharest');

const LA0 = 47.6435, LO0 = 26.2575, KY = 111320.0;
const METRO = ['M6','M8','M9','M10','M29','M100','M101','M102','M103','M104','M105','M106','M107','M108','M109','M110','M111','M112','M113','M114','M115','M116','M117'];
const ZILE_PASTRATE = 30;   // trecerile individuale; mediile rămân

function setari(): array {
    static $s = null;
    if ($s === null) {
        $f = __DIR__ . '/config.php';
        $s = (is_file($f) ? (array) require $f : []) + ['dsn' => 'sqlite:' . __DIR__ . '/date/autobuze.sqlite', 'user' => null, 'parola' => null, 'cheie' => '', 'sursa' => 'https://autobuzesv.ro/proxy.php'];
    }
    return $s;
}

function baza(?string $dsn = null): PDO {
    $s = setari(); $dsn = $dsn ?? $s['dsn'];
    $db = new PDO($dsn, $s['user'], $s['parola'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_TIMEOUT => 5]);
    // stare = unde era fiecare autobuz la ultima citire; treceri = ce linie a trecut prin ce stație și când;
    // medii = cât durează între două stații vecine, pe tip de zi și oră (din = spre înseamnă pauza la capăt).
    $db->exec('CREATE TABLE IF NOT EXISTS abz_stare (vehicul VARCHAR(24) NOT NULL PRIMARY KEY, linie VARCHAR(8) NOT NULL, s DOUBLE PRECISION, sr DOUBLE PRECISION, sens INTEGER NOT NULL, t INTEGER NOT NULL, idx INTEGER, tp DOUBLE PRECISION)');
    $db->exec('CREATE TABLE IF NOT EXISTS abz_treceri (t INTEGER NOT NULL, linie VARCHAR(8) NOT NULL, sens INTEGER NOT NULL, statie INTEGER NOT NULL, vehicul VARCHAR(24) NOT NULL, PRIMARY KEY (t, statie, vehicul))');
    $db->exec('CREATE TABLE IF NOT EXISTS abz_medii (linie VARCHAR(8) NOT NULL, sens INTEGER NOT NULL, din INTEGER NOT NULL, spre INTEGER NOT NULL, zi INTEGER NOT NULL, ora INTEGER NOT NULL, n INTEGER NOT NULL, medie DOUBLE PRECISION NOT NULL, PRIMARY KEY (linie, sens, din, spre, zi, ora))');
    $db->exec('CREATE TABLE IF NOT EXISTS abz_meta (k VARCHAR(24) NOT NULL PRIMARY KEY, v VARCHAR(190) NOT NULL)');
    return $db;
}
function meta(PDO $db, string $k, ?string $v = null): ?string {
    if ($v !== null) { $db->prepare('REPLACE INTO abz_meta (k, v) VALUES (?, ?)')->execute([$k, $v]); return $v; }
    $q = $db->prepare('SELECT v FROM abz_meta WHERE k = ?'); $q->execute([$k]); $r = $q->fetchColumn(); return $r === false ? null : (string) $r;
}

function trasee(): array {
    foreach ([__DIR__ . '/rute.json', dirname(__DIR__) . '/rute.json'] as $f) if (is_file($f)) {
        $o = [];
        foreach (json_decode((string) file_get_contents($f), true, 16, JSON_THROW_ON_ERROR) as $l => $r) {
            $p = []; $x = $y = 0; for ($i = 0; $i < count($r['p']); $i += 2) $p[] = [$x += $r['p'][$i], $y += $r['p'][$i + 1]];
            $m = [0.0]; for ($i = 1; $i < count($p); $i++) $m[] = $m[$i - 1] + hypot($p[$i][0] - $p[$i - 1][0], $p[$i][1] - $p[$i - 1][1]);
            $o[(string) $l] = ['p' => $p, 'm' => $m, 'L' => end($m), 's' => $r['s']];
        }
        return $o;
    }
    throw new RuntimeException('Lipsește rute.json');
}

function linie_din($brut): ?string {
    $s = rtrim(strtoupper(trim((string) $brut)), '.');
    if (!preg_match('/^M?\d{1,3}[A-Z]?$/', $s) || $s === '0') return null;
    return in_array('M' . $s, METRO, true) ? 'M' . $s : $s;
}

/* Cel mai apropiat punct de pe traseu: [metri de la capăt, distanța până la traseu]. */
function proiectie(array $r, float $x, float $y, ?float $inainte): array {
    $b = 1e9; $rez = [0.0, 1e9];
    for ($i = 1, $n = count($r['p']); $i < $n; $i++) {
        [$ax, $ay] = $r['p'][$i - 1]; $dx = $r['p'][$i][0] - $ax; $dy = $r['p'][$i][1] - $ay;
        $u = max(0.0, min(1.0, (($x - $ax) * $dx + ($y - $ay) * $dy) / (($dx * $dx + $dy * $dy) ?: 1)));
        $d = hypot($x - $ax - $u * $dx, $y - $ay - $u * $dy); $s = $r['m'][$i - 1] + ($r['m'][$i] - $r['m'][$i - 1]) * $u;
        $c = $d + ($inainte === null ? 0 : min(120, abs($s - $inainte) * .15));
        if ($c < $b) { $b = $c; $rez = [$s, $d]; }
    }
    return $rez;
}

/* Adaugă o durată la media ei. După 40 de observații, cele noi cântăresc mai mult decât cele vechi. */
function invata(PDO $db, string $l, int $sens, int $din, int $spre, float $t, float $durata): void {
    static $q = null, $p = null, $al = null;
    if ($al !== $db) { $al = $db; $q = $db->prepare('SELECT n, medie FROM abz_medii WHERE linie=? AND sens=? AND din=? AND spre=? AND zi=? AND ora=?'); $p = $db->prepare('REPLACE INTO abz_medii (linie, sens, din, spre, zi, ora, n, medie) VALUES (?,?,?,?,?,?,?,?)'); }
    $k = [$l, $sens, $din, $spre, tip_zi((int) $t), (int) date('G', (int) $t)];
    $q->execute($k); $v = $q->fetch(); $q->closeCursor(); $n = $v ? (int) $v['n'] + 1 : 1; $m = $v ? (float) $v['medie'] : 0.0;
    $p->execute(array_merge($k, [$n, round($m + ($durata - $m) / min($n, 40), 1)]));
}
function tip_zi(int $t): int { $z = (int) date('N', $t); return $z < 6 ? 0 : $z - 5; }   // 0 = luni-vineri, 1 = sâmbătă, 2 = duminică

/* O citire a pozițiilor. Întoarce [autobuze urmărite, treceri noi]. */
function proceseaza(PDO $db, array $trasee, array $date, int $t): array {
    $kx = 111320 * cos(LA0 * M_PI / 180); $stare = []; $urmarite = $noi = 0;
    foreach ($db->query('SELECT * FROM abz_stare') as $r) $stare[$r['vehicul']] = $r;
    $db->beginTransaction();
    try {
        $pune = $db->prepare('REPLACE INTO abz_stare (vehicul, linie, s, sr, sens, t, idx, tp) VALUES (?,?,?,?,?,?,?,?)');
        $sterge = $db->prepare('DELETE FROM abz_stare WHERE vehicul = ?');
        $trec = $db->prepare('REPLACE INTO abz_treceri (t, linie, sens, statie, vehicul) VALUES (?,?,?,?,?)');
        foreach ($date as $id => $i) {
            $id = substr((string) $id, 0, 24);
            if (!is_array($i) || strtolower((string) ($i[1] ?? '')) !== 'on') continue;
            $l = linie_din($i[4] ?? ''); $la = (float) ($i[2] ?? 0); $lo = (float) ($i[3] ?? 0);
            if ($l === null || !isset($trasee[$l]) || $la < 47.4 || $la > 47.9 || $lo < 25.9 || $lo > 26.6) continue;
            $r = $trasee[$l]; $v = $stare[$id] ?? null;
            if ($v && ($v['linie'] !== $l || $t - $v['t'] > 90)) $v = null;                     // altă linie sau pauză în date: o luăm de la capăt
            if ($v && $t <= $v['t']) continue;
            $s0 = $v ? (float) $v['s'] : null;
            [$s, $departe] = proiectie($r, ($lo - LO0) * $kx, (LA0 - $la) * KY, $s0);
            if ($departe > 250) { if (isset($stare[$id])) $sterge->execute([$id]); continue; }
            if ($v && abs($s - $s0) / ($t - $v['t']) > 30) { $v = null; $s0 = null; }           // salt imposibil: eroare GPS
            $urmarite++;
            $sr = $v ? (float) $v['sr'] : $s; $sens0 = $sens = $v ? (int) $v['sens'] : 0; $idx = $v && $v['idx'] !== null ? (int) $v['idx'] : null; $tp = $v && $v['tp'] !== null ? (float) $v['tp'] : null;
            if (abs($s - $sr) > 30) { $sens = $s > $sr ? 1 : -1; $sr = $s; } elseif ($sens && ($s - $sr) * $sens > 0) $sr = $s;
            if (!$sens) $sens = $s < 120 ? 1 : ($s > $r['L'] - 120 ? -1 : 0);
            $ult = count($r['s']) - 1;
            if ($sens0 && $sens !== $sens0) {                                                    // a întors
                $cap = $sens0 > 0 ? $ult : 0;
                if ($idx === $cap && $tp !== null) { $pauza = $t - $tp; if ($pauza > 20 && $pauza < 3600) invata($db, $l, $sens0, $r['s'][$cap][0], $r['s'][$cap][0], $t, $pauza); $tp = (float) $t; }
                else { $idx = null; $tp = null; }
            }
            if ($v && $sens && ($s - $s0) * $sens > 0) {
                for ($j = $sens > 0 ? 0 : $ult; $j >= 0 && $j <= $ult; $j += $sens) {
                    // La capete autobuzul oprește adesea puțin înainte de punctul din traseu.
                    $p = min(max((float) $r['s'][$j][1], 40.0), $r['L'] - 40);
                    if (($p - $s0) * $sens <= 0 || ($p - $s) * $sens > 0 || ($idx !== null && ($j - $idx) * $sens <= 0)) continue;
                    $cand = $v['t'] + ($t - $v['t']) * ($p - $s0) / ($s - $s0); $noi++;
                    $trec->execute([(int) round($cand), $l, $sens, $r['s'][$j][0], $id]);
                    if ($idx !== null && $tp !== null && $j - $idx === $sens) {
                        $d = abs($r['s'][$j][1] - $r['s'][$idx][1]); $dur = $cand - $tp;
                        if ($dur >= $d / 25 && $dur <= $d / 1.5 + 420) invata($db, $l, $sens, $r['s'][$idx][0], $r['s'][$j][0], $cand, $dur);
                    }
                    $idx = $j; $tp = $cand;
                }
            }
            $pune->execute([$id, $l, $s, $sr, $sens, $t, $idx, $tp]);
        }
        $db->commit();
    } catch (Throwable $e) { $db->rollBack(); throw $e; }
    return [$urmarite, $noi];
}

/* Duratele potrivite pentru momentul $t: întâi aceeași oră, apoi orele vecine, apoi orice zi și oră. */
function timpi(PDO $db, int $t): array {
    $zi = tip_zi($t); $o = (int) date('G', $t); $rez = [];
    foreach ([['1=1', [], 3], ['zi=? AND ora BETWEEN ? AND ?', [$zi, $o - 1, $o + 1], 4], ['zi=? AND ora=?', [$zi, $o], 4]] as [$unde, $par, $min]) {
        $q = $db->prepare("SELECT linie, sens, din, spre, SUM(n * medie) / SUM(n) AS d FROM abz_medii WHERE $unde GROUP BY linie, sens, din, spre HAVING SUM(n) >= $min"); $q->execute($par);
        foreach ($q as $r) $rez[$r['linie']][(string) $r['sens']][$r['din'] . '>' . $r['spre']] = (int) round((float) $r['d']);
    }
    return $rez;
}
