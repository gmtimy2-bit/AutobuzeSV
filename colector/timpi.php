<?php
/* timpi.php        = duratele învățate, pentru hartă
   timpi.php?stare  = merge colectorul? */
declare(strict_types=1);
require __DIR__ . '/baza.php';
header('Content-Type: application/json; charset=utf-8'); header('Access-Control-Allow-Origin: *'); header('X-Content-Type-Options: nosniff');
try {
    if (isset($_GET['stare'])) {
        header('Cache-Control: no-store'); $db = baza(); $u = (int) meta($db, 'ultima'); $azi = $db->prepare('SELECT COUNT(*) FROM abz_treceri WHERE t >= ?'); $azi->execute([strtotime('today')]);
        exit(json_encode(['merge' => time() - $u < 180, 'ultima_citire' => $u ? date('Y-m-d H:i:s', $u) : null, 'autobuze_pe_traseu' => (int) meta($db, 'autobuze'), 'treceri_azi' => (int) $azi->fetchColumn(), 'durate_invatate' => (int) $db->query('SELECT COUNT(*) FROM (SELECT 1 AS x FROM abz_medii GROUP BY linie, sens, din, spre HAVING SUM(n) >= 3) q')->fetchColumn(), 'ultima_eroare' => meta($db, 'eroare')], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    }
    header('Cache-Control: public, max-age=300'); $f = __DIR__ . '/date/timpi.json';
    if (!is_file($f) || time() - filemtime($f) > 300 || date('G', filemtime($f)) !== date('G')) {
        $j = json_encode(['actualizat' => time(), 'timpi' => (object) timpi(baza(), time())]);
        if (is_dir(dirname($f)) && @file_put_contents($f . '.nou', $j, LOCK_EX) !== false) @rename($f . '.nou', $f);
        exit($j);
    }
    readfile($f);
} catch (Throwable $e) { error_log('timpi: ' . $e->getMessage()); header('Cache-Control: no-store'); http_response_code(500); echo '{"eroare":"Baza de date nu răspunde"}'; }
