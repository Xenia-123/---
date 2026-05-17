<?php
header('Content-Type: application/json; charset=utf-8');
$host = '127.0.0.1'; $dbname = 'proforientation'; $user = 'site'; $pass = '12345';
try {
    $pdo = new PDO("mysql:host=$host;port=3306;dbname=$dbname;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $specs = $pdo->query('SELECT * FROM specialties ORDER BY id')->fetchAll(PDO::FETCH_ASSOC);
    $links = $pdo->query("SELECT ss.specialty_id, s.name AS scale_name FROM specialty_scales ss JOIN scales s ON ss.scale_id = s.id WHERE s.type_id = 2")->fetchAll(PDO::FETCH_ASSOC);
    $map = [];
    foreach ($links as $l) $map[$l['specialty_id']][] = $l['scale_name'];
    foreach ($specs as &$s) $s['scales'] = $map[$s['id']] ?? [];
    echo json_encode($specs, JSON_UNESCAPED_UNICODE);
} catch (PDOException $e) { http_response_code(500); echo json_encode(['error' => $e->getMessage()]); }