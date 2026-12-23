<?php
/* Pornit de cron în fiecare minut: citește pozițiile la 10 secunde și notează trecerile prin stații. */
declare(strict_types=1);
require __DIR__ . '/baza.php';
if (PHP_SAPI !== 'cli') {
    header('Content-Type: text/plain; charset=utf-8'); header('Cache-Control: no-store');
    $cheie = (string) setari()['cheie'];
    if ($cheie === '' || !hash_equals($cheie, (string) ($_GET['cheie'] ?? ''))) { http_response_code(403); exit("Acces interzis\n"); }
}
@set_time_limit(90); ignore_user_abort(true);

function citeste(string $url): array {
    if (function_exists('curl_init')) {
        $c = curl_init($url); curl_setopt_array($c, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 7, CURLOPT_FOLLOWLOCATION => true, CURLOPT_USERAGENT => 'colector-autobuze']);
        $r = curl_exec($c); if ($r === false) throw new RuntimeException('Sursa nu răspunde: ' . curl_error($c));
    } else { $r = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 7]])); if ($r === false) throw new RuntimeException('Sursa nu răspunde'); }
    $d = json_decode((string) $r, true); if (!is_array($d) || ($d['success'] ?? null) === false) throw new RuntimeException('Sursa a trimis date greșite'); return $d;
}

if (!is_dir(__DIR__ . '/date')) mkdir(__DIR__ . '/date', 0755, true);
$lacat = fopen(__DIR__ . '/date/lacat', 'c');
if (!$lacat || !flock($lacat, LOCK_EX | LOCK_NB)) exit("Rulează deja\n");
$start = time(); $treceri = $citiri = $autobuze = 0;
try {
    $db = baza(); $trasee = trasee();
    do {
        $t0 = microtime(true);
        try { [$autobuze, $n] = proceseaza($db, $trasee, citeste(setari()['sursa']), time()); $treceri += $n; $citiri++; meta($db, 'ultima', (string) time()); meta($db, 'autobuze', (string) $autobuze); }
        catch (RuntimeException $e) { if ($e instanceof PDOException) throw $e; meta($db, 'eroare', date('Y-m-d H:i:s ') . mb_substr($e->getMessage(), 0, 150)); echo $e->getMessage(), "\n"; }
        $pas = 10 - (microtime(true) - $t0);
        if (time() - $start + $pas > 52) break;
        if ($pas > 0) usleep((int) ($pas * 1e6));
    } while (true);
    if (meta($db, 'curatat') !== date('Y-m-d')) {
        $db->prepare('DELETE FROM abz_treceri WHERE t < ?')->execute([time() - ZILE_PASTRATE * 86400]);
        $db->prepare('DELETE FROM abz_stare WHERE t < ?')->execute([time() - 86400]); meta($db, 'curatat', date('Y-m-d'));
    }
    echo "$citiri citiri, $autobuze autobuze pe traseu, $treceri treceri noi\n";
} catch (Throwable $e) { if (PHP_SAPI !== 'cli') http_response_code(500); error_log('colector: ' . $e->getMessage()); echo PHP_SAPI === 'cli' ? 'Eroare: ' . $e->getMessage() . "\n" : "Eroare, vezi jurnalul PHP\n"; exit(1); }
