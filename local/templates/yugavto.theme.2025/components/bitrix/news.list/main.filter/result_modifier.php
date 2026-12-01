<?php
if (!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED !== true) die();

use Bitrix\Main\Application;
use Bitrix\Main\Data\Cache;

$cityStr = '';
if (!empty($_COOKIE['SELECTED_CITY']) && is_string($_COOKIE['SELECTED_CITY'])) {
    $decodedCities = json_decode($_COOKIE['SELECTED_CITY'], true);
    if (is_array($decodedCities)) {
        $cleanCities = array_values(array_unique(array_filter(array_map('trim', array_map('strval', $decodedCities)))));
        if (!empty($cleanCities)) {
            sort($cleanCities);
            $cityStr = implode(',', $cleanCities);
        }
    }
}
$arResult['CITY'] = $cityStr;

$cache = Cache::createInstance();
$cacheTime = 300; // 5 минут
$cacheId = 'main_filter_api_data_' . md5($cityStr);
$cacheDir = '/main_filter_api';

if ($cache->initCache($cacheTime, $cacheId, $cacheDir)) {
    $vars = $cache->getVars();
    $arResult['FILTER'] = $vars['FILTER'];
    $arResult['COUNTS'] = $vars['COUNTS'];
} else {
    $goApi = 'https://'.YApp::GO_API_DOMAIN.'/api/v1/cis/filter?token=ef6541490c8bb9d481d37020b6a1953e';
    $cityParam = ($cityStr !== '') ? '&city=' . urlencode($cityStr) : '';

    $filterResp = YApp::httpGet($goApi.'&type=new'.$cityParam);
    $filterData = $filterResp ? json_decode($filterResp, true) : [];
    if (!is_array($filterData)) $filterData = [];

    $usedResp = YApp::httpGet($goApi.'&type=used'.$cityParam);
    $usedFilter = $usedResp ? json_decode($usedResp, true) : [];
    if (!is_array($usedFilter)) $usedFilter = [];

    $arResult['FILTER'] = $filterData;
    $arResult['COUNTS'] = [
        'NEW' => $filterData['totalCount'] ?? 0,
        'USED' => $usedFilter['totalCount'] ?? 0
    ];

    if (!empty($arResult['FILTER']) && !empty($arResult['COUNTS']['NEW']) && $arResult['COUNTS']['NEW'] > 0) {
        $cache->startDataCache();
        $cache->endDataCache([
            'FILTER' => $arResult['FILTER'],
            'COUNTS' => $arResult['COUNTS']
        ]);
    }
}

$arResult['BRANDS'] = $arResult['FILTER']['dropLists']['brands'] ?? [];
if ($arResult['FILTER'] && isset($arResult['FILTER']['dropLists']['brands'])) {
    usort($arResult['FILTER']['dropLists']['brands'], function($a, $b) {
        $nameA = $a['name'] ?? '';
        $nameB = $b['name'] ?? '';
        $isRusA = preg_match('/^[А-Яа-яЁё]/u', $nameA);
        $isRusB = preg_match('/^[А-Яа-яЁё]/u', $nameB);
        if ($isRusA && !$isRusB) return -1;
        if (!$isRusA && $isRusB) return 1;
        return strcmp(mb_strtolower($nameA, 'UTF-8'), mb_strtolower($nameB, 'UTF-8'));
    });
}
if ($arResult['BRANDS']) {
    array_multisort(array_column($arResult['BRANDS'], 'vehicles'), SORT_DESC, SORT_NUMERIC, $arResult['BRANDS']);
}

// --------------------------------------------------------------------------
// Выборка историй (Stories) с кэшированием через Bitrix D7 Cache
// --------------------------------------------------------------------------
$storiesCache = Cache::createInstance();
$storiesCacheId = 'main_filter_stories_cached_v2';
$storiesCacheDir = '/main_filter_stories';

if ($storiesCache->initCache(3600, $storiesCacheId, $storiesCacheDir)) {
    $arResult['STORIES'] = $storiesCache->getVars();
} else {
    $arResult['STORIES'] = [];
    $rs = CIBlockElement::GetList(
        ['SORT' => 'ASC', 'ACTIVE_FROM' => 'DESC', 'ID' => 'DESC'],
        [
            'IBLOCK_ID' => YApp::IBLOCK_OFFERS,
            'ACTIVE' => 'Y',
            'ACTIVE_DATE' => 'Y',
            '!PROPERTY_IS_STORIES' => false
        ],
        false, false,
        [
            'ID', 
            'NAME', 
            'CODE',
            'ACTIVE_FROM', 
            'PROPERTY_STORIES_MOBILE_PREVIEW_PICTURE', 
            'PROPERTY_STORIES_MOBILE_DETAIL_PICTURE', 
            'PROPERTY_STORIES_DESKTOP_DETAIL_PICTURE', 
            'PROPERTY_STORIES_LINK', 
            'PROPERTY_STORIES_COUNT_LIKE', 
            'PROPERTY_STORIES_COUNT_DISLIKE', 
            'PROPERTY_STORIES_COUNT_HEART', 
            'PROPERTY_STORIES_COUNT_FIRE'
        ]
    );
    while ($ob = $rs->GetNextElement()) {
        $arResult['STORIES'][] = $ob->GetFields();
    }

    if (!empty($arResult['STORIES'])) {
        $taggedCache = Application::getInstance()->getTaggedCache();
        $storiesCache->startDataCache();
        $taggedCache->startTagCache($storiesCacheDir);
        $taggedCache->registerTag('iblock_id_' . YApp::IBLOCK_OFFERS);
        $taggedCache->endTagCache();
        $storiesCache->endDataCache($arResult['STORIES']);
    }
}
?>