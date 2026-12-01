<?php
declare(strict_types=1);

// Host Validation (Defense in Depth: block unauthorized hostnames/parasitic clones)
if (php_sapi_name() !== 'cli') {
    $allowedHosts = [
        'yug-avto.ru',
        'www.yug-avto.ru',
        'htest.yug-avto.ru',
        'www.htest.yug-avto.ru',
        'localhost',
        '127.0.0.1',
    ];
    $incomingHost = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]);
    if (!empty($incomingHost) && !in_array($incomingHost, $allowedHosts, true)) {
        http_response_code(403);
        header('Content-Type: text/plain; charset=utf-8');
        header('Connection: close');
        exit('403 Forbidden: Unauthorized Host');
    }
}


use Bitrix\Main\EventManager;
use Bitrix\Main\Loader;

// Глобальный тумблер оптимизации фронтенда
if (!defined('ENABLE_FRONTEND_OPTIMIZATION')) {
    define('ENABLE_FRONTEND_OPTIMIZATION', true);
}

// Инициализация объекта сайта и Culture в контексте D7 при AJAX / неполных точках входа
if (defined('SITE_ID')) {
    $context = \Bitrix\Main\Context::getCurrent();
    if (!$context->getSite()) {
        $site = \Bitrix\Main\SiteTable::getById(SITE_ID)->fetchObject();
        if ($site) {
            $context->setSite($site);
        }
    }
    if (!$context->getCulture()) {
        $culture = \Bitrix\Main\Localization\CultureTable::getById(1)->fetchObject();
        if ($culture) {
            $context->setCulture(new \Bitrix\Main\Context\Culture($culture));
        }
    }
}

// Регистрация автозагрузки классов пространств имен Local\Project
Loader::registerAutoLoadClasses(null, [
    'Local\Project\Handlers\SEO' => '/local/php_interface/classes/Local/Project/Handlers/SEO.php',
    'Local\Project\Handlers\IndexNowHandler' => '/local/php_interface/classes/Local/Project/Handlers/IndexNowHandler.php',
    'Local\Project\Handlers\MainStoriesCacheHandler' => '/local/php_interface/classes/Local/Project/Handlers/MainStoriesCacheHandler.php',
    'Local\Project\Services\IndexNowService' => '/local/php_interface/classes/Local/Project/Services/IndexNowService.php',
    'Local\Project\Services\LastModified' => '/local/php_interface/classes/Local/Project/Services/LastModified.php',
    'Local\Project\Services\PhoneService' => '/local/php_interface/classes/Local/Project/Services/PhoneService.php',
    'Local\Project\Services\FilterService' => '/local/php_interface/classes/Local/Project/Services/FilterService.php',
]);

// 1. Регистрация событийно-управляемых 301-редиректов (D7)
EventManager::getInstance()->addEventHandler(
    'main',
    'OnBeforeProlog',
    ['\Local\Project\Handlers\SEO', 'handleRedirects']
);

// 2. Регистрация событий отправки новых страниц в поисковики (IndexNow / Bing)
EventManager::getInstance()->addEventHandler(
    'iblock',
    'OnAfterIBlockElementAdd',
    ['\Local\Project\Handlers\IndexNowHandler', 'onAfterIBlockElementAdd']
);
EventManager::getInstance()->addEventHandler(
    'iblock',
    'OnAfterIBlockElementUpdate',
    ['\Local\Project\Handlers\IndexNowHandler', 'onAfterIBlockElementUpdate']
);
EventManager::getInstance()->addEventHandler(
    'iblock',
    'OnAfterIBlockSectionAdd',
    ['\Local\Project\Handlers\IndexNowHandler', 'onAfterIBlockSectionAdd']
);

// 3. Сброс кеша сторис и композита главной при изменении акций (IBLOCK_OFFERS = 13)
EventManager::getInstance()->addEventHandler(
    'iblock',
    'OnAfterIBlockElementAdd',
    ['\Local\Project\Handlers\MainStoriesCacheHandler', 'onAfterIBlockElementAdd']
);
EventManager::getInstance()->addEventHandler(
    'iblock',
    'OnAfterIBlockElementUpdate',
    ['\Local\Project\Handlers\MainStoriesCacheHandler', 'onAfterIBlockElementUpdate']
);
EventManager::getInstance()->addEventHandler(
    'iblock',
    'OnAfterIBlockElementDelete',
    ['\Local\Project\Handlers\MainStoriesCacheHandler', 'onAfterIBlockElementDelete']
);

// 2. Обработка заголовков Last-Modified через D7 ORM
\Local\Project\Services\LastModified::process();

// 3. Загрузка вспомогательного приложения YApp
require_once __DIR__ . '/YApp/YApp.php';
$yapp = new YApp();

/**
 * Вспомогательный дамп массива для администраторов
 */
function showArray($aRR): void
{
    global $USER;
    if (isset($USER) && is_object($USER) && $USER->IsAdmin()) {
        echo '<pre style="text-align: left; word-wrap: break-word; background: #fff; color: #000; display: block; width: 100%; box-sizing: border-box; padding: 10px; border-radius: 3px;">';
        print_r($aRR);
        echo '</pre>';
    }
}
