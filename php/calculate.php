<?php
header('Content-Type: application/json; charset=utf-8');

$WEIGHTS = [
    1 => ['communication' => 0.50, 'analysis' => 0.35, 'organization' => 0.15],
    2 => ['organization'  => 0.60, 'analysis' => 0.25, 'communication' => 0.15],
    3 => ['communication' => 0.45, 'law' => 0.30, 'analysis' => 0.25],
    4 => ['analysis'      => 0.55, 'organization' => 0.30, 'law' => 0.15],
    5 => ['analysis'      => 0.70, 'organization' => 0.20, 'law' => 0.10],
    6 => ['law'           => 0.60, 'communication' => 0.25, 'organization' => 0.15],
    7 => ['tech'          => 0.70, 'analysis' => 0.20, 'organization' => 0.10],
];

$SPEC_PERSONALITY = [
    1 => ['общительность', 'усидчивость', 'организованность'],
    2 => ['организованность', 'самостоятельность', 'стрессоустойчивость'],
    3 => ['общительность', 'стрессоустойчивость', 'усидчивость'],
    4 => ['усидчивость', 'организованность', 'самостоятельность'],
    5 => ['усидчивость', 'организованность', 'самостоятельность'],
    6 => ['стрессоустойчивость', 'общительность', 'организованность'],
    7 => ['любознательность', 'усидчивость', 'самостоятельность'],
];

$host = '127.0.0.1'; $dbname = 'proforientation'; $user = 'site'; $pass = '12345';

try {
    $pdo = new PDO("mysql:host=$host;port=3306;dbname=$dbname;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $in = json_decode(file_get_contents('php://input'), true);
    $otvety = $in['answers'] ?? [];
    if (!$otvety) { echo json_encode(['error' => 'Нет ответов']); exit; }

    $ids = array_values($otvety);
    $ph = implode(',', array_fill(0, count($ids), '?'));
    $st = $pdo->prepare("SELECT ao.id AS oid, s.name AS scale_name, s.type_id AS scale_type FROM answer_options ao JOIN scales s ON ao.scale_id = s.id WHERE ao.id IN ($ph)");
    $st->execute($ids);
    $map = [];
    foreach ($st->fetchAll(PDO::FETCH_ASSOC) as $r) $map[(int)$r['oid']] = ['name' => $r['scale_name'], 'type' => (int)$r['scale_type']];

    $pNames = ['общительность','усидчивость','самостоятельность','организованность','стрессоустойчивость','любознательность'];
    $vNames = ['communication','analysis','organization','tech','law'];

    $pRaw = array_fill_keys($pNames, 0);
    $vRaw = array_fill_keys($vNames, 0);
    foreach ($otvety as $oid) {
        $oid = (int)$oid;
        if (!isset($map[$oid])) continue;
        $s = $map[$oid];
        if ($s['type'] === 1 && in_array($s['name'], $pNames)) $pRaw[$s['name']]++;
        elseif ($s['type'] === 2 && in_array($s['name'], $vNames)) $vRaw[$s['name']]++;
    }

    // Максимумы из БД
    $maxQ = $pdo->query("SELECT s.name, s.type_id, COUNT(*) AS cnt FROM answer_options ao JOIN scales s ON ao.scale_id = s.id GROUP BY s.name")->fetchAll(PDO::FETCH_ASSOC);
    $pMax = []; $vMax = [];
    foreach ($maxQ as $r) {
        if ($r['type_id'] == 1) $pMax[$r['name']] = (int)$r['cnt'];
        else $vMax[$r['name']] = (int)$r['cnt'];
    }

    // Личностный профиль 0..5
    $personality = [];
    foreach ($pNames as $sc) {
        $mx = max(1, (int)($pMax[$sc] ?? 1));
        $personality[$sc] = min(5, max(0, (int)round(($pRaw[$sc] / $mx) * 5)));
    }

    // Нормализованные 0..1
    $pNorm = [];
    foreach ($pNames as $sc) {
        $mx = max(1, (int)($pMax[$sc] ?? 1));
        $pNorm[$sc] = min(1.0, $pRaw[$sc] / $mx);
    }

    // Профсклонности %
    $scores = [];
    foreach ($vNames as $sc) {
        $mx = max(1, (int)($vMax[$sc] ?? 1));
        $scores[$sc] = min(100, (int)round(($vRaw[$sc] / $mx) * 100));
    }

    // Специальности: 90% проф + 10% личность
    $specs = $pdo->query("SELECT id, title FROM specialties ORDER BY id")->fetchAll(PDO::FETCH_ASSOC);
    $equalW = array_fill_keys($vNames, 0.2);
    $specScores = [];

    foreach ($specs as $spec) {
        $id = (int)$spec['id'];
        $weights = $WEIGHTS[$id] ?? $equalW;
        $profScore = 0.0;
        foreach ($weights as $sc => $w) {
            $mx = max(1, (int)($vMax[$sc] ?? 1));
            $profScore += ($vRaw[$sc] / $mx) * $w;
        }
        $traits = $SPEC_PERSONALITY[$id] ?? [];
        $persScore = 0.0;
        if (count($traits) > 0) {
            foreach ($traits as $t) $persScore += $pNorm[$t] ?? 0;
            $persScore /= count($traits);
        }
        $specScores[$spec['title']] = max(1, (int)round(($profScore * 0.9 + $persScore * 0.1) * 100));
    }

    // Бонус лидеру за отрыв
    arsort($specScores);
    $titles = array_keys($specScores);
    $gap = $specScores[$titles[0]] - ($specScores[$titles[1]] ?? $specScores[$titles[0]]);
    if ($gap < 15 && $specScores[$titles[0]] < 90) {
        $specScores[$titles[0]] = min(95, $specScores[$titles[0]] + min(15, 15 - $gap));
    }

    // Уникальность
    $seen = [];
    foreach ($specScores as $title => &$pct) {
        while (in_array($pct, $seen, true) && $pct > 1) $pct--;
        $seen[] = $pct;
    }
    unset($pct);

    arsort($specScores);
    arsort($scores);

    echo json_encode([
        'personality'           => $personality,
        'scores'                => $scores,
        'specialties'           => $specScores,
        'dominant_scale'        => array_key_first($scores),
        'recommended_specialty' => array_key_first($specScores),
    ], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}