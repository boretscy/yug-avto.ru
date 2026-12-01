<?php
declare(strict_types=1);

namespace Local\Project\Handlers;

use Bitrix\Main\Composite\Helper;
use Bitrix\Main\Composite\Internals\Model\PageTable;
use Bitrix\Main\Composite\Page;
use Bitrix\Main\Data\Cache;

/**
 * Обработчик событий инфоблока акций (IBLOCK_OFFERS) для сброса кеша сторис на главной.
 */
class MainStoriesCacheHandler
{
    private const DEFAULT_OFFERS_IBLOCK_ID = 13;
    private const STORIES_CACHE_ID = 'main_filter_stories_cached_v2';
    private const STORIES_CACHE_DIR = '/main_filter_stories';

    /**
     * Обработчик события OnAfterIBlockElementAdd.
     */
    public static function onAfterIBlockElementAdd(array &$fields): void
    {
        if (isset($fields['RESULT']) && $fields['RESULT'] === false) {
            return;
        }

        self::invalidateIfOffers($fields);
    }

    /**
     * Обработчик события OnAfterIBlockElementUpdate.
     */
    public static function onAfterIBlockElementUpdate(array &$fields): void
    {
        if (isset($fields['RESULT']) && $fields['RESULT'] === false) {
            return;
        }

        self::invalidateIfOffers($fields);
    }

    /**
     * Обработчик события OnAfterIBlockElementDelete.
     */
    public static function onAfterIBlockElementDelete(array $fields): void
    {
        self::invalidateIfOffers($fields);
    }

    /**
     * Проверяет принадлежность элемента к инфоблоку акций и очищает кеш сторис и композит главной.
     */
    private static function invalidateIfOffers(array $fields): void
    {
        if (empty($fields['IBLOCK_ID']) || (int)$fields['IBLOCK_ID'] !== self::getOffersIblockId()) {
            return;
        }

        try {
            Cache::createInstance()->clean(self::STORIES_CACHE_ID, self::STORIES_CACHE_DIR);
        } catch (\Throwable $e) {
            // Не блокируем сохранение/удаление элемента при ошибке кеша
        }

        self::clearMainPageCompositeCache();
    }

    /**
     * Возвращает ID инфоблока акций из YApp или значение по умолчанию.
     */
    private static function getOffersIblockId(): int
    {
        if (class_exists('\\YApp') && defined('YApp::IBLOCK_OFFERS')) {
            return (int)\YApp::IBLOCK_OFFERS;
        }

        return self::DEFAULT_OFFERS_IBLOCK_ID;
    }

    /**
     * Точечно удаляет композитный кеш главной страницы (без сброса остальных страниц сайта).
     */
    private static function clearMainPageCompositeCache(): void
    {
        if (!class_exists(Helper::class) || !Helper::isCompositeEnabled()) {
            return;
        }

        try {
            $hosts = self::resolveCompositeHosts();

            foreach ($hosts as $host) {
                (new Page('/', $host))->delete();
            }

            $filter = [
                'LOGIC' => 'OR',
                ['=URI' => ['/', '/index.php']],
            ];
            foreach ($hosts as $host) {
                $normalizedHost = preg_replace('/:(\d+)$/', '-$1', $host);
                if (is_string($normalizedHost) && $normalizedHost !== '') {
                    $filter[] = ['%=CACHE_KEY' => '/' . $normalizedHost . '/index@%'];
                }
            }

            $pages = PageTable::getList([
                'select' => ['CACHE_KEY'],
                'filter' => $filter,
            ]);

            while ($pageRow = $pages->fetch()) {
                if (!empty($pageRow['CACHE_KEY'])) {
                    Page::createFromCacheKey((string)$pageRow['CACHE_KEY'])->delete();
                }
            }
        } catch (\Throwable $e) {
            // Не блокируем работу админки при сбое очистки композитного кеша
        }
    }

    /**
     * Собирает список доменов, для которых может быть закеширована главная страница.
     *
     * @return string[]
     */
    private static function resolveCompositeHosts(): array
    {
        $hosts = [];
        $options = Helper::getOptions();

        if (!empty($options['DOMAINS']) && is_array($options['DOMAINS'])) {
            foreach ($options['DOMAINS'] as $domain) {
                if (is_string($domain) && $domain !== '') {
                    $hosts[$domain] = true;
                }
            }
        }

        $currentHost = Helper::getHttpHost();
        if (is_string($currentHost) && $currentHost !== '') {
            $hosts[$currentHost] = true;
        }

        return array_keys($hosts);
    }
}
