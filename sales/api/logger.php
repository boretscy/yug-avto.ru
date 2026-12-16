<?php
declare(strict_types=1);

/**
 * Хелпер для хранения и чтения логов заявок лендинга /sales/.
 * Все JSON-файлы и файл токена хранятся строго вне web-root и вне Git:
 * /var/www/admin/data/sales_logs/
 *   ├── .token
 *   ├── dd.mm.yyyy/leads.json
 *   ├── today -> dd.mm.yyyy
 *   └── yesterday -> dd.mm.yyyy
 */

function sales_logs_init_timezone(): void
{
    date_default_timezone_set('Europe/Moscow');
}

function sales_logs_base_dir(): string
{
    return dirname(__DIR__, 4) . '/sales_logs';
}

function sales_logs_token_path(): string
{
    return sales_logs_base_dir() . '/.token';
}

function sales_logs_is_valid_date(string $date): bool
{
    if (!preg_match('/^\d{2}\.\d{2}\.\d{4}$/', $date)) {
        return false;
    }
    $dt = DateTimeImmutable::createFromFormat('!d.m.Y', $date);
    return $dt !== false && $dt->format('d.m.Y') === $date;
}

function sales_logs_update_symlink(string $linkPath, string $targetName, bool $targetExists): void
{
    if (is_link($linkPath)) {
        $currentTarget = @readlink($linkPath);
        if ($targetExists && $currentTarget === $targetName) {
            return;
        }
        @unlink($linkPath);
    } elseif (file_exists($linkPath)) {
        // Не трогаем, если там реальная папка/файл
        return;
    }

    if ($targetExists) {
        @symlink($targetName, $linkPath);
    }
}

function sales_logs_sync_symlinks(string $baseDir): void
{
    sales_logs_init_timezone();
    $today = date('d.m.Y');
    $yesterday = date('d.m.Y', strtotime('yesterday'));

    sales_logs_update_symlink(
        $baseDir . '/today',
        $today,
        is_dir($baseDir . '/' . $today)
    );
    sales_logs_update_symlink(
        $baseDir . '/yesterday',
        $yesterday,
        is_dir($baseDir . '/' . $yesterday)
    );
}

/**
 * Извлекает UTM-метки и click-id из POST-полей с fallback-парсингом PAGE_URL.
 *
 * @param array<string, mixed> $post
 * @return array<string, string|null>
 */
function sales_logs_extract_utm(array $post, string $pageUrl): array
{
    $keys = [
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'utm_content',
        'utm_term',
        'yclid',
        'gclid',
    ];

    $urlParams = [];
    if ($pageUrl !== '') {
        $query = parse_url($pageUrl, PHP_URL_QUERY);
        if (is_string($query) && $query !== '') {
            parse_str($query, $parsed);
            if (is_array($parsed)) {
                foreach ($parsed as $k => $v) {
                    if (is_string($k) && is_scalar($v)) {
                        $urlParams[strtolower($k)] = trim((string)$v);
                    }
                }
            }
        }
    }

    $result = [];
    foreach ($keys as $key) {
        $upper = strtoupper($key);
        $val = '';
        if (isset($post[$upper]) && is_scalar($post[$upper])) {
            $val = trim((string)$post[$upper]);
        } elseif (isset($post[$key]) && is_scalar($post[$key])) {
            $val = trim((string)$post[$key]);
        }

        if ($val === '' && isset($urlParams[$key]) && $urlParams[$key] !== '') {
            $val = $urlParams[$key];
        }

        $result[$key] = ($val !== '') ? $val : null;
    }

    return $result;
}

/**
 * Добавляет заявку в дневной JSON-файл dd.mm.yyyy/leads.json под файловой блокировкой.
 *
 * @param array<string, mixed> $lead
 */
function sales_logs_append_lead(array $lead): bool
{
    sales_logs_init_timezone();
    $baseDir = sales_logs_base_dir();

    if (!is_dir($baseDir) && !@mkdir($baseDir, 0750, true) && !is_dir($baseDir)) {
        return false;
    }

    $today = date('d.m.Y');
    $nowIso = date('c');
    $dayDir = $baseDir . '/' . $today;

    if (!is_dir($dayDir) && !@mkdir($dayDir, 0750, true) && !is_dir($dayDir)) {
        return false;
    }

    $filePath = $dayDir . '/leads.json';
    $fp = @fopen($filePath, 'c+');
    if ($fp === false) {
        return false;
    }

    $ok = false;
    if (flock($fp, LOCK_EX)) {
        $raw = stream_get_contents($fp);
        $decoded = (is_string($raw) && trim($raw) !== '') ? json_decode($raw, true) : null;

        if (is_array($decoded) && isset($decoded['leads']) && is_array($decoded['leads'])) {
            $payload = $decoded;
        } else {
            $payload = [
                'date' => $today,
                'timezone' => 'Europe/Moscow',
                'updated_at' => $nowIso,
                'count' => 0,
                'leads' => [],
            ];
        }

        try {
            $randSuffix = bin2hex(random_bytes(3));
        } catch (Throwable $e) {
            $randSuffix = substr(md5(uniqid('', true)), 0, 6);
        }

        $leadRecord = array_merge([
            'id' => date('Ymd-His') . '-' . $randSuffix,
            'timestamp' => $nowIso,
        ], $lead);

        $payload['date'] = $today;
        $payload['timezone'] = 'Europe/Moscow';
        $payload['updated_at'] = $nowIso;
        $payload['leads'][] = $leadRecord;
        $payload['count'] = !empty($payload['leads']) ? count($payload['leads']) : 0;

        $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
        if ($json !== false) {
            ftruncate($fp, 0);
            rewind($fp);
            $written = fwrite($fp, $json . "\n");
            fflush($fp);
            $ok = ($written !== false);
        }

        flock($fp, LOCK_UN);
    }

    fclose($fp);

    if ($ok) {
        @chmod($filePath, 0640);
        sales_logs_sync_symlinks($baseDir);
    }

    return $ok;
}

/**
 * Возвращает декодированный лог за указанную дату dd.mm.yyyy (или пустую структуру).
 *
 * @return array<string, mixed>
 */
function sales_logs_read_day(string $date): array
{
    sales_logs_init_timezone();
    $empty = [
        'date' => $date,
        'timezone' => 'Europe/Moscow',
        'updated_at' => null,
        'count' => 0,
        'leads' => [],
    ];

    if (!sales_logs_is_valid_date($date)) {
        return $empty;
    }

    $filePath = sales_logs_base_dir() . '/' . basename($date) . '/leads.json';
    if (!is_file($filePath) || !is_readable($filePath)) {
        return $empty;
    }

    $fp = @fopen($filePath, 'r');
    if ($fp === false) {
        return $empty;
    }

    $raw = '';
    if (flock($fp, LOCK_SH)) {
        $content = stream_get_contents($fp);
        if (is_string($content)) {
            $raw = $content;
        }
        flock($fp, LOCK_UN);
    }
    fclose($fp);

    $decoded = json_decode($raw, true);
    if (!is_array($decoded) || !isset($decoded['leads']) || !is_array($decoded['leads'])) {
        return $empty;
    }

    $decoded['date'] = $date;
    $decoded['timezone'] = 'Europe/Moscow';
    $decoded['count'] = !empty($decoded['leads']) ? count($decoded['leads']) : 0;

    return $decoded;
}

/**
 * Возвращает список всех доступных дат (dd.mm.yyyy), отсортированный по возрастанию даты.
 *
 * @return array<int, string>
 */
function sales_logs_list_dates(): array
{
    sales_logs_init_timezone();
    $baseDir = sales_logs_base_dir();
    if (!is_dir($baseDir)) {
        return [];
    }

    $entries = @scandir($baseDir);
    if (!is_array($entries)) {
        return [];
    }

    $dates = [];
    foreach ($entries as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }
        $fullPath = $baseDir . '/' . $entry;
        if (is_link($fullPath) || !is_dir($fullPath)) {
            continue;
        }
        if (sales_logs_is_valid_date($entry) && is_file($fullPath . '/leads.json')) {
            $dates[] = $entry;
        }
    }

    usort($dates, static function (string $a, string $b): int {
        $da = DateTimeImmutable::createFromFormat('!d.m.Y', $a);
        $db = DateTimeImmutable::createFromFormat('!d.m.Y', $b);
        $ta = $da ? $da->getTimestamp() : 0;
        $tb = $db ? $db->getTimestamp() : 0;
        return $ta <=> $tb;
    });

    return $dates;
}
