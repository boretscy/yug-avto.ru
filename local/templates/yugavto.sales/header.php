<?php
if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();
\Bitrix\Main\Loader::includeModule('iblock');

use Bitrix\Main\Page\Asset;
$Asset = Asset::getInstance();
$tplPath = SITE_TEMPLATE_PATH;
$docRoot = $_SERVER['DOCUMENT_ROOT'];
?>
<!doctype html>
<html lang="ru">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">

        <!-- Bitrix Head -->
        <?php $APPLICATION->ShowHead(); ?>
        <!-- // Bitrix Head -->

        <title><?php $APPLICATION->ShowTitle(); ?></title>

        <?php
            $Asset->addCss($tplPath . '/assets/css/lib/bootstrap.min.css');
            $Asset->addCss($tplPath . '/assets/css/lib/remodal.min.css');
            $Asset->addCss($tplPath . '/assets/css/lib/remodal-default-theme.min.css');
            $Asset->addCss($tplPath . '/assets/fonts/font.css?' . @md5_file($docRoot . $tplPath . '/assets/fonts/font.css'));
            $Asset->addCss($tplPath . '/assets/css/app.css?' . @md5_file($docRoot . $tplPath . '/assets/css/app.css'));

            $Asset->addJs($tplPath . '/assets/js/lib/jquery.min.js');
            $Asset->addJs($tplPath . '/assets/js/lib/remodal.min.js');
            $Asset->addJs($tplPath . '/assets/js/lib/mask.min.js');
            $Asset->addJs($tplPath . '/assets/js/sales-forms.js?' . @md5_file($docRoot . $tplPath . '/assets/js/sales-forms.js'));
        ?>

        <script data-skip-moving="true">
            window.REMODAL_GLOBALS = {
                DEFAULTS: {
                    hashTracking: false
                }
            };
        </script>

        <!-- Favicon -->
        <link rel="icon" href="/favicon.ico" type="image/x-icon">
        <link rel="shortcut icon" href="/favicon.ico" type="image/x-icon">
        <link rel="apple-touch-icon" sizes="57x57" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-57x57.png?2">
        <link rel="apple-touch-icon" sizes="60x60" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-60x60.png?2">
        <link rel="apple-touch-icon" sizes="72x72" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-72x72.png?2">
        <link rel="apple-touch-icon" sizes="76x76" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-76x76.png?2">
        <link rel="apple-touch-icon" sizes="114x114" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-114x114.png?2">
        <link rel="apple-touch-icon" sizes="120x120" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-120x120.png?2">
        <link rel="apple-touch-icon" sizes="144x144" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-144x144.png?2">
        <link rel="apple-touch-icon" sizes="152x152" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-152x152.png?2">
        <link rel="apple-touch-icon" sizes="180x180" href="<?= $tplPath; ?>/assets/images/icon/apple-icon-180x180.png?2">
        <link rel="icon" type="image/png" sizes="192x192" href="<?= $tplPath; ?>/assets/images/icon/android-icon-192x192.png?2">
        <link rel="icon" type="image/png" sizes="32x32" href="<?= $tplPath; ?>/assets/images/icon/favicon-32x32.png?2">
        <link rel="icon" type="image/png" sizes="96x96" href="<?= $tplPath; ?>/assets/images/icon/favicon-96x96.png?2">
        <link rel="icon" type="image/png" sizes="16x16" href="<?= $tplPath; ?>/assets/images/icon/favicon-16x16.png?2">
        <link rel="manifest" href="<?= $tplPath; ?>/assets/images/icon/manifest.json?2">
        <meta name="msapplication-TileColor" content="#ffffff">
        <meta name="msapplication-TileImage" content="<?= $tplPath; ?>/assets/images/icon/ms-icon-144x144.png?2">
        <meta name="theme-color" content="#ffffff">
        <!-- // Favicon -->

        <!-- Open Graph -->
        <?php
            $ogScheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
            $ogHost = $_SERVER['HTTP_HOST'] ?? 'yug-avto.ru';
            $ogUrl = $ogScheme . '://' . $ogHost . $APPLICATION->GetCurPage(false);
            $ogImage = $ogScheme . '://' . $ogHost . $tplPath . '/assets/images/sales/banner.jpg';
        ?>
        <meta property="og:title" content="<?php $APPLICATION->ShowTitle(false); ?>"/>
        <meta property="og:description" content="<?php $APPLICATION->ShowProperty('description'); ?>"/>
        <meta property="og:site_name" content="Юг-Авто"/>
        <meta property="og:type" content="website"/>
        <meta property="og:url" content="<?= htmlspecialcharsbx($ogUrl); ?>"/>
        <meta property="og:image" content="<?= htmlspecialcharsbx($ogImage); ?>"/>
        <!-- // Open Graph -->
    </head>

    <body class="sales-body position-relative">
        <?php $APPLICATION->ShowPanel(); ?>

        <header class="sales-header bg-white">
            <div class="container">
                <div class="sales-header__inner d-flex align-items-center justify-content-between">
                    <a href="/sales/" class="sales-header__logo d-inline-flex align-items-center text-decoration-none">
                        <img src="<?= $tplPath; ?>/assets/images/sales/logo.svg" alt="Юг-Авто" class="sales-header__logo-img">
                    </a>

                    <div class="sales-header__actions d-flex align-items-center gap-3">
                        <a href="tel:+78612030460" class="sales-header__phone d-none d-md-inline-flex align-items-center text-decoration-none">
                            <span class="sales-header__phone-icon me-2">
                                <img src="<?= $tplPath; ?>/assets/images/sales/icon-header-phone-pc.svg" alt="">
                            </span>
                            <span>+7 (861) 203 04 60</span>
                        </a>
                        <a href="#callback" data-remodal-target="callback" class="btn sales-btn-yellow d-none d-md-inline-flex align-items-center justify-content-center">
                            ОБРАТНЫЙ ЗВОНОК
                        </a>
                        <a href="tel:+78612030460" class="sales-header__phone-mob d-inline-flex d-md-none align-items-center justify-content-center" aria-label="Позвонить +7 (861) 203 04 60">
                            <img src="<?= $tplPath; ?>/assets/images/sales/icon-header-phone-m.svg" alt="Позвонить">
                        </a>
                    </div>
                </div>
            </div>
        </header>
