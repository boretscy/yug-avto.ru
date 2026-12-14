<?php
$dealershipId = (int)($data['_dealership']['ID'] ?? 0);
$hasDealershipOffers = false;

if ($dealershipId > 0 && \Bitrix\Main\Loader::includeModule('iblock')) {
    $rsOffer = CIBlockElement::GetList(
        ['ACTIVE_FROM' => 'DESC', 'SORT' => 'ASC'],
        [
            'IBLOCK_ID' => 13,
            'ACTIVE' => 'Y',
            'ACTIVE_DATE' => 'Y',
            'PROPERTY_DEALERSHIP' => $dealershipId,
        ],
        false,
        ['nTopCount' => 1],
        ['ID']
    );
    $hasDealershipOffers = (bool)$rsOffer->Fetch();
}

if ($hasDealershipOffers) {
    $GLOBALS['arFilterVehicleOffers'] = [
        'PROPERTY_DEALERSHIP' => $dealershipId,
    ];
    $bottomBlockParams = [
        'IBLOCK_ID' => '13',
        'FILTER_NAME' => 'arFilterVehicleOffers',
        'PAGER_TITLE' => 'Акции',
        'DISPLAY_TITLE' => 'Акции',
        'ALL_LINK' => 'Все акции',
    ];
} else {
    $bottomBlockParams = [
        'IBLOCK_ID' => '26',
        'FILTER_NAME' => '',
        'PAGER_TITLE' => 'Новости',
        'DISPLAY_TITLE' => 'Блог',
        'ALL_LINK' => 'Все статьи',
    ];
}
?>
<div class="bg-yalightbluegray py-3">
    <?php $APPLICATION->IncludeComponent(
        "bitrix:news.list",
        "main.news",
        [
            "ACTIVE_DATE_FORMAT" => "d.m.Y",
            "ADD_SECTIONS_CHAIN" => "N",
            "AJAX_MODE" => "N",
            "AJAX_OPTION_ADDITIONAL" => "",
            "AJAX_OPTION_HISTORY" => "N",
            "AJAX_OPTION_JUMP" => "N",
            "AJAX_OPTION_STYLE" => "N",
            "CACHE_FILTER" => "N",
            "CACHE_GROUPS" => "N",
            "CACHE_TIME" => "36000000",
            "CACHE_TYPE" => "N",
            "CHECK_DATES" => "Y",
            "COMPONENT_TEMPLATE" => "main.news",
            "DETAIL_URL" => "",
            "DISPLAY_BOTTOM_PAGER" => "N",
            "DISPLAY_DATE" => "N",
            "DISPLAY_NAME" => "N",
            "DISPLAY_PICTURE" => "N",
            "DISPLAY_PREVIEW_TEXT" => "N",
            "DISPLAY_TOP_PAGER" => "N",
            "FIELD_CODE" => [
                0 => "DETAIL_PICTURE",
                1 => "DATE_ACTIVE_FROM",
                2 => "",
            ],
            "FILTER_NAME" => $bottomBlockParams['FILTER_NAME'],
            "HIDE_LINK_WHEN_NO_DETAIL" => "N",
            "IBLOCK_ID" => $bottomBlockParams['IBLOCK_ID'],
            "IBLOCK_TYPE" => "content",
            "INCLUDE_IBLOCK_INTO_CHAIN" => "N",
            "INCLUDE_SUBSECTIONS" => "N",
            "MESSAGE_404" => "",
            "NEWS_COUNT" => "20",
            "PAGER_BASE_LINK_ENABLE" => "N",
            "PAGER_DESC_NUMBERING" => "N",
            "PAGER_DESC_NUMBERING_CACHE_TIME" => "36000",
            "PAGER_SHOW_ALL" => "N",
            "PAGER_SHOW_ALWAYS" => "N",
            "PAGER_TEMPLATE" => ".default",
            "PAGER_TITLE" => $bottomBlockParams['PAGER_TITLE'],
            "PARENT_SECTION" => "",
            "PARENT_SECTION_CODE" => "",
            "PREVIEW_TRUNCATE_LEN" => "",
            "PROPERTY_CODE" => [
                0 => "",
                1 => "",
            ],
            "SET_BROWSER_TITLE" => "N",
            "SET_LAST_MODIFIED" => "N",
            "SET_META_DESCRIPTION" => "N",
            "SET_META_KEYWORDS" => "N",
            "SET_STATUS_404" => "N",
            "SET_TITLE" => "N",
            "SHOW_404" => "N",
            "SORT_BY1" => "ACTIVE_FROM",
            "SORT_BY2" => "SORT",
            "SORT_ORDER1" => "DESC",
            "SORT_ORDER2" => "ASC",
            "STRICT_SECTION_CHECK" => "N",
            "DISPLAY_TITLE" => $bottomBlockParams['DISPLAY_TITLE'],
            "ALL_LINK" => $bottomBlockParams['ALL_LINK'],
            "COMPOSITE_FRAME_MODE" => "A",
            "COMPOSITE_FRAME_TYPE" => "AUTO",
        ],
        false
    ); ?>
</div>
