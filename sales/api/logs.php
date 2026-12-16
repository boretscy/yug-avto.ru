<?php
declare(strict_types=1);

error_reporting(0);
ini_set('log_errors', '0');

if (isset($_GET['debug']) && (int)$_GET['debug'] === 1) {
    error_reporting(E_ALL & ~E_NOTICE);
    ini_set('display_errors', '1');
    ini_set('display_startup_errors', '1');
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, private');
header('Pragma: no-cache');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: no-referrer');

require_once __DIR__ . '/logger.php';
sales_logs_init_timezone();

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method not allowed'], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Извлекает заголовок Authorization с учётом особенностей Apache / Nginx / PHP-FPM.
 */
function sales_logs_get_auth_header(): string
{
    if (!empty($_SERVER['HTTP_AUTHORIZATION']) && is_string($_SERVER['HTTP_AUTHORIZATION'])) {
        return $_SERVER['HTTP_AUTHORIZATION'];
    }
    if (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION']) && is_string($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        return $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
    }
    if (function_exists('getallheaders')) {
        $headers = getallheaders();
        if (is_array($headers)) {
            foreach ($headers as $k => $v) {
                if (is_string($k) && strtolower($k) === 'authorization' && is_string($v)) {
                    return $v;
                }
            }
        }
    }
    if (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (is_array($headers)) {
            foreach ($headers as $k => $v) {
                if (is_string($k) && strtolower($k) === 'authorization' && is_string($v)) {
                    return $v;
                }
            }
        }
    }
    return '';
}

// 1. Проверка Bearer-токена
$tokenPath = sales_logs_token_path();
$expectedToken = is_file($tokenPath) && is_readable($tokenPath)
    ? trim((string)@file_get_contents($tokenPath))
    : '';

if ($expectedToken === '' || strlen($expectedToken) < 16) {
    http_response_code(503);
    echo json_encode(['status' => 'error', 'message' => 'Service not configured'], JSON_UNESCAPED_UNICODE);
    exit;
}

$authHeader = sales_logs_get_auth_header();
$providedToken = '';
if (preg_match('/^\s*Bearer\s+(.+?)\s*$/i', $authHeader, $matches)) {
    $providedToken = $matches[1];
} elseif (isset($_GET['token']) && is_string($_GET['token'])) {
    $providedToken = trim($_GET['token']);
}

if ($providedToken === '' || !hash_equals($expectedToken, $providedToken)) {
    http_response_code(401);
    header('WWW-Authenticate: Bearer realm="Sales Logs API"');
    echo json_encode(['status' => 'error', 'message' => 'Unauthorized'], JSON_UNESCAPED_UNICODE);
    exit;
}

$isDownload = isset($_GET['download']) && ((string)$_GET['download'] === '1' || strtolower((string)$_GET['download']) === 'true');

// 2. Актуализируем симлинки today/ и yesterday/ на диске
sales_logs_sync_symlinks(sales_logs_base_dir());

$action = isset($_GET['action']) ? trim((string)$_GET['action']) : '';
$period = isset($_GET['period']) ? trim((string)$_GET['period']) : '';
$dateParam = isset($_GET['date']) ? trim((string)$_GET['date']) : '';

// Режим 1: Оглавление всех доступных дней (?action=index)
if ($action === 'index') {
    $dates = sales_logs_list_dates();
    $days = [];
    $totalLeads = 0;

    foreach ($dates as $d) {
        $dayData = sales_logs_read_day($d);
        $cnt = isset($dayData['count']) ? (int)$dayData['count'] : 0;
        $totalLeads += $cnt;
        $days[] = [
            'date' => $d,
            'count' => $cnt,
            'updated_at' => $dayData['updated_at'] ?? null,
        ];
    }

    echo json_encode([
        'status' => 'ok',
        'timezone' => 'Europe/Moscow',
        'today' => date('d.m.Y'),
        'yesterday' => date('d.m.Y', strtotime('yesterday')),
        'total_days' => !empty($days) ? count($days) : 0,
        'total_leads' => $totalLeads,
        'days' => $days,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

// Режим 2: Объединённая выборка за весь период или диапазон (?period=all[&from=dd.mm.yyyy&to=dd.mm.yyyy])
if ($period === 'all') {
    $fromParam = isset($_GET['from']) ? trim((string)$_GET['from']) : '';
    $toParam = isset($_GET['to']) ? trim((string)$_GET['to']) : '';

    $fromTs = null;
    if ($fromParam !== '') {
        if (!sales_logs_is_valid_date($fromParam)) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Invalid "from" date format. Expected dd.mm.yyyy'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $dtFrom = DateTimeImmutable::createFromFormat('!d.m.Y', $fromParam);
        $fromTs = $dtFrom ? $dtFrom->getTimestamp() : null;
    }

    $toTs = null;
    if ($toParam !== '') {
        if (!sales_logs_is_valid_date($toParam)) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Invalid "to" date format. Expected dd.mm.yyyy'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $dtTo = DateTimeImmutable::createFromFormat('!d.m.Y', $toParam);
        $toTs = $dtTo ? $dtTo->getTimestamp() : null;
    }

    $dates = sales_logs_list_dates();
    $daysSummary = [];
    $allLeads = [];

    foreach ($dates as $d) {
        $dt = DateTimeImmutable::createFromFormat('!d.m.Y', $d);
        $ts = $dt ? $dt->getTimestamp() : 0;
        if ($fromTs !== null && $ts < $fromTs) {
            continue;
        }
        if ($toTs !== null && $ts > $toTs) {
            continue;
        }

        $dayData = sales_logs_read_day($d);
        $cnt = isset($dayData['count']) ? (int)$dayData['count'] : 0;
        $daysSummary[] = [
            'date' => $d,
            'count' => $cnt,
            'updated_at' => $dayData['updated_at'] ?? null,
        ];

        if (!empty($dayData['leads']) && is_array($dayData['leads'])) {
            foreach ($dayData['leads'] as $lead) {
                if (is_array($lead)) {
                    $lead['log_date'] = $d;
                    $allLeads[] = $lead;
                }
            }
        }
    }

    if ($isDownload) {
        header('Content-Disposition: attachment; filename="sales_leads_all.json"');
    }

    echo json_encode([
        'status' => 'ok',
        'period' => 'all',
        'timezone' => 'Europe/Moscow',
        'from' => ($fromParam !== '') ? $fromParam : null,
        'to' => ($toParam !== '') ? $toParam : null,
        'days_count' => !empty($daysSummary) ? count($daysSummary) : 0,
        'count' => !empty($allLeads) ? count($allLeads) : 0,
        'days' => $daysSummary,
        'leads' => $allLeads,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    exit;
}

// Режим 3: Конкретный день (?date=dd.mm.yyyy, ?period=today, ?period=yesterday, либо по умолчанию today)
$targetDate = '';
$folderLabel = '';

if ($dateParam !== '') {
    if (!sales_logs_is_valid_date($dateParam)) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid date format. Expected dd.mm.yyyy'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $targetDate = $dateParam;
    $folderLabel = $dateParam;
} elseif ($period === '' || $period === 'today') {
    $targetDate = date('d.m.Y');
    $folderLabel = 'today';
} elseif ($period === 'yesterday') {
    $targetDate = date('d.m.Y', strtotime('yesterday'));
    $folderLabel = 'yesterday';
} elseif (sales_logs_is_valid_date($period)) {
    $targetDate = $period;
    $folderLabel = $period;
} else {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid period. Allowed: today, yesterday, all, or dd.mm.yyyy'], JSON_UNESCAPED_UNICODE);
    exit;
}

$dayPayload = sales_logs_read_day($targetDate);
$response = array_merge([
    'status' => 'ok',
    'folder' => $folderLabel,
], $dayPayload);

if ($isDownload) {
    $safeDate = preg_replace('/[^0-9.\-]/', '', $targetDate);
    header('Content-Disposition: attachment; filename="sales_leads_' . $safeDate . '.json"');
}

echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
