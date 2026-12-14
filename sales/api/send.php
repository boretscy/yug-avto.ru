<?php
error_reporting(0);
ini_set('log_errors', 0);

if (isset($_GET['debug']) && (int)$_GET['debug'] === 1) {
    error_reporting(E_ALL & ~E_NOTICE);
    ini_set('display_errors', '1');
    ini_set('display_startup_errors', '1');
}

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
    exit;
}

// Список получателей (для расширения достаточно добавить адреса в массив)
$recipients = [
    'callcenter@yug-avto.ru',
    'natalya.kobeleva@yug-avto.ru',
];

$name = isset($_POST['NAME']) ? trim((string)$_POST['NAME']) : '';
$phone = isset($_POST['PHONE']) ? trim((string)$_POST['PHONE']) : '';
$consent = isset($_POST['CONSENT']) ? trim((string)$_POST['CONSENT']) : '';
$formName = isset($_POST['FORM_NAME']) ? trim((string)$_POST['FORM_NAME']) : 'Заявка с лендинга Sales2026';
$carName = isset($_POST['CAR_NAME']) ? trim((string)$_POST['CAR_NAME']) : '';
$carId = isset($_POST['CAR_ID']) ? trim((string)$_POST['CAR_ID']) : '';
$carVin = isset($_POST['CAR_VIN']) ? trim((string)$_POST['CAR_VIN']) : '';
$carPrice = isset($_POST['CAR_PRICE']) ? trim((string)$_POST['CAR_PRICE']) : '';
$dealership = isset($_POST['DEALERSHIP']) ? trim((string)$_POST['DEALERSHIP']) : '';
$pageUrl = isset($_POST['PAGE_URL']) ? trim((string)$_POST['PAGE_URL']) : (string)($_SERVER['HTTP_REFERER'] ?? '');

$phoneDigits = preg_replace('/\D+/', '', $phone);
if ($name === '' || strlen($phoneDigits) < 10 || $consent === '') {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Заполните обязательные поля']);
    exit;
}

$subjectText = 'Заявка с лендинга Sales2026: ' . $formName;
$encodedSubject = '=?UTF-8?B?' . base64_encode($subjectText) . '?=';

$lines = [
    'Форма: ' . $formName,
    'Имя: ' . $name,
    'Телефон: ' . $phone,
];
if ($carName !== '') {
    $lines[] = 'Автомобиль: ' . $carName;
}
if ($carId !== '') {
    $lines[] = 'ID авто: ' . $carId;
}
if ($carVin !== '') {
    $lines[] = 'VIN: ' . $carVin;
}
if ($carPrice !== '') {
    $lines[] = 'Цена: ' . $carPrice;
}
if ($dealership !== '') {
    $lines[] = 'Дилерский центр: ' . $dealership;
}
if ($pageUrl !== '') {
    $lines[] = 'Страница: ' . $pageUrl;
}
$lines[] = 'Дата/время: ' . date('d.m.Y H:i:s');

$body = implode("\r\n", $lines);
$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: =?UTF-8?B?' . base64_encode('Юг-Авто Sales2026') . '?= <noreply@yug-avto.ru>',
];

$sent = @mail(implode(', ', $recipients), $encodedSubject, $body, implode("\r\n", $headers));

if ($sent) {
    echo json_encode(['status' => 'success']);
} else {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Не удалось отправить письмо']);
}
