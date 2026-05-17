<?php
header('Content-Type: application/json; charset=utf-8');
$host = '127.0.0.1'; $dbname = 'proforientation'; $user = 'site'; $pass = '12345';
try {
    $pdo = new PDO("mysql:host=$host;port=3306;dbname=$dbname;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $rows = $pdo->query("SELECT q.id AS qid, q.stage, q.text AS qtext, ao.id AS oid, ao.option_text, s.name AS scale_name FROM questions q JOIN answer_options ao ON ao.question_id = q.id JOIN scales s ON ao.scale_id = s.id ORDER BY q.order_index, ao.id")->fetchAll(PDO::FETCH_ASSOC);
    $qs = [];
    foreach ($rows as $r) {
        if (!isset($qs[$r['qid']])) $qs[$r['qid']] = ['id'=>$r['qid'], 'stage'=>$r['stage'], 'text'=>$r['qtext'], 'options'=>[]];
        $qs[$r['qid']]['options'][] = ['id'=>$r['oid'], 'text'=>$r['option_text'], 'scale_name'=>$r['scale_name']];
    }
    echo json_encode(array_values($qs), JSON_UNESCAPED_UNICODE);
} catch (PDOException $e) { http_response_code(500); echo json_encode(['error'=>$e->getMessage()]); }