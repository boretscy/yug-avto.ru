<?php
require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/header.php");

/**
 * @global CMain $APPLICATION
 */

$APPLICATION->SetTitle("Распродажа в Юг-Авто — во всех автосалонах новых и подержанных б/у автомобилей с пробегом в Краснодаре, Новороссийске и Республике Адыгея");
$APPLICATION->SetPageProperty("title", "Распродажа в Юг-Авто — во всех автосалонах новых и подержанных б/у автомобилей с пробегом в Краснодаре, Новороссийске и Республике Адыгея");
$APPLICATION->SetPageProperty("description", "Продажа новых и подержанных автомобилей с пробегом в Краснодаре, поселке Яблоновский республики Адыгея и Новороссийске у официального дилера — Юг-Авто. *Все марки и модели в наличии *Выгодные цены");
$tplPath = SITE_TEMPLATE_PATH;
$docRoot = $_SERVER['DOCUMENT_ROOT'];
?>

<main class="sales-main">
    <!-- Banner -->
    <section class="sales-banner">
        <div class="sales-banner__bg d-none d-md-block" style="background-image: url('<?= $tplPath; ?>/assets/images/sales/banner.jpg?<?= @md5_file($docRoot . $tplPath . '/assets/images/sales/banner.jpg'); ?>');"></div>
        <div class="sales-banner__bg d-block d-md-none" style="background-image: url('<?= $tplPath; ?>/assets/images/sales/banner-m.jpg?<?= @md5_file($docRoot . $tplPath . '/assets/images/sales/banner-m.jpg'); ?>');"></div>

        <div class="container position-relative sales-banner__content">
            <div class="row align-items-start">
                <div class="col-12 col-md-7">
                    <div class="sales-banner__heading">
                        <h1 class="m-0">
                            <span class="sales-banner__title d-block">РАСПРОДАЖА</span>
                            <span class="sales-banner__subtitle d-block"><span class="d-block">НИЖЕ НУЛЯ</span><span class="sales-banner__subtitle-indent">В ЮГ-АВТО!</span></span>
                        </h1>
                    </div>
                </div>
                <div class="col-12 col-md-5 text-md-end mt-2 mt-md-0">
                    <div class="sales-banner__note">ТОЛЬКО 3 ДНЯ<br><span class="sales-banner__note-indent">ЦЕНЫ В МИНУСЕ</span></div>
                </div>
            </div>

            <div class="sales-banner__plate">
                <img src="<?= $tplPath; ?>/assets/images/sales/plate.png" alt="18, 19, 20 ДЕКАБРЯ" class="img-fluid">
            </div>

            <div class="sales-banner__bottom">
                <a href="#fix" data-remodal-target="fix" class="btn sales-btn-yellow sales-btn-lg sales-banner__cta">
                    ЗАФИКСИРОВАТЬ УСЛОВИЯ
                </a>
            </div>
        </div>
    </section>

    <!-- CiS Showcase (Vue 3 Mount #1) -->
    <section class="sales-section sales-cis-section">
        <div id="sales-cis-app" v-cloak>
            <div class="container text-center py-5 text-muted">Загрузка каталога автомобилей…</div>
        </div>
    </section>

    <!-- Advantages -->
    <section class="sales-section sales-advantages">
        <div class="container">
            <h2 class="sales-block-title mb-4">Преимущества покупки в Юг-Авто</h2>
            <div class="row g-3">
                <div class="col-12 col-lg-4">
                    <div class="sales-adv-card sales-adv-card--tall h-100">
                        <div class="sales-adv-card__icon-wrap">
                            <img src="<?= $tplPath; ?>/assets/images/sales/warranty.png" alt="Официальная гарантия" class="sales-adv-card__icon" loading="lazy">
                        </div>
                        <div class="sales-adv-card__body">
                            <div class="sales-adv-card__title">ОФИЦИАЛЬНАЯ ГАРАНТИЯ</div>
                            <div class="sales-adv-card__text">на новые автомобили и автомобили с пробегом</div>
                        </div>
                    </div>
                </div>
                <div class="col-12 col-lg-4 d-flex flex-column gap-3">
                    <div class="sales-adv-card sales-adv-card--row sales-adv-card--clickable flex-fill" data-remodal-target="tradein" role="button" tabindex="0">
                        <div class="sales-adv-card__icon-wrap">
                            <img src="<?= $tplPath; ?>/assets/images/sales/tradein.png" alt="Трейд-ин в Вашу пользу" class="sales-adv-card__icon" loading="lazy">
                        </div>
                        <div class="sales-adv-card__body">
                            <div class="sales-adv-card__title">ТРЕЙД-ИН<br class="d-none d-lg-inline"> В ВАШУ ПОЛЬЗУ</div>
                            <div class="sales-adv-card__text">на особых условиях</div>
                        </div>
                    </div>
                    <div class="sales-adv-card sales-adv-card--row sales-adv-card--clickable flex-fill" data-remodal-target="fix" role="button" tabindex="0">
                        <div class="sales-adv-card__icon-wrap">
                            <img src="<?= $tplPath; ?>/assets/images/sales/deal.png" alt="Прозрачные условия сделки" class="sales-adv-card__icon" loading="lazy">
                        </div>
                        <div class="sales-adv-card__body">
                            <div class="sales-adv-card__title">ПРОЗРАЧНЫЕ<br class="d-none d-lg-inline"> УСЛОВИЯ СДЕЛКИ</div>
                            <div class="sales-adv-card__text">без скрытых платежей и навязанных услуг</div>
                        </div>
                    </div>
                </div>
                <div class="col-12 col-lg-4">
                    <div class="sales-adv-card sales-adv-card--tall sales-adv-card--clickable h-100" data-remodal-target="credit" role="button" tabindex="0">
                        <div class="sales-adv-card__icon-wrap">
                            <img src="<?= $tplPath; ?>/assets/images/sales/credit.png" alt="Специальные кредитные предложения" class="sales-adv-card__icon" loading="lazy">
                        </div>
                        <div class="sales-adv-card__body">
                            <div class="sales-adv-card__title">СПЕЦИАЛЬНЫЕ КРЕДИТНЫЕ ПРЕДЛОЖЕНИЯ</div>
                            <div class="sales-adv-card__text">от банков-партнеров</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Inline Form -->
    <section class="sales-section sales-inline-form-section">
        <div class="container">
            <div class="sales-inline-form position-relative overflow-hidden">
                <div class="sales-inline-form__bg d-none d-md-block" style="background-image: url('<?= $tplPath; ?>/assets/images/sales/form-bg-pc.jpg?<?= @md5_file($docRoot . $tplPath . '/assets/images/sales/form-bg-pc.jpg'); ?>');"></div>
                <div class="sales-inline-form__bg d-block d-md-none" style="background-image: url('<?= $tplPath; ?>/assets/images/sales/form-bg-m.jpg?<?= @md5_file($docRoot . $tplPath . '/assets/images/sales/form-bg-m.jpg'); ?>');"></div>

                <div class="row position-relative sales-inline-form__inner">
                    <div class="col-12 col-md-6 offset-md-6">
                        <h2 class="sales-inline-form__title">ЗАФИКСИРУЙТЕ ЦЕНУ<br>РАСПРОДАЖИ <br class="d-md-none">ДО 20 ДЕКАБРЯ</h2>

                        <form class="sales-form" data-sales-form="1" data-goal="Land_Sales2026_inline" data-ct-subject="Формы лендинга Sales2026 - Зафиксируйте цену распродажи" novalidate>
                            <input type="hidden" name="FORM_NAME" value="Инлайн-форма (Зафиксируйте цену распродажи)">
                            <div class="row g-2 mb-3">
                                <div class="col-12 col-md-6">
                                    <input type="text" name="NAME" class="form-control sales-input" placeholder="Имя*" required>
                                </div>
                                <div class="col-12 col-md-6">
                                    <input type="tel" name="PHONE" class="form-control sales-input js-phone-mask" data-phone-pattern="+7 ___ ___ __ __" placeholder="Телефон*" required>
                                </div>
                            </div>
                            <div class="mb-3">
                                <label class="sales-consent sales-consent--light d-flex align-items-start gap-2">
                                    <input type="checkbox" name="CONSENT" class="form-check-input sales-consent__checkbox" required>
                                    <span class="sales-consent__text">
                                        Нажимая кнопку, я подтверждаю свое ознакомление с <a href="/about/personal-data-policy/" target="_blank" rel="nofollow">политикой обработки персональных данных</a> и даю согласие на их обработку
                                    </span>
                                </label>
                            </div>
                            <button type="submit" class="btn sales-btn-yellow sales-inline-form__btn">ЖДУ ЗВОНКА</button>
                        </form>

                        <div class="sales-form-status sales-form-status--success sales-form-status--dark d-none" data-role="form-success">
                            <div class="sales-form-status__title">Спасибо! Ваша заявка отправлена</div>
                            <div class="sales-form-status__text">Наш менеджер свяжется с вами в ближайшее время.</div>
                        </div>
                        <div class="sales-form-status sales-form-status--error sales-form-status--dark d-none" data-role="form-error">
                            <div class="sales-form-status__title">Ошибка отправки</div>
                            <div class="sales-form-status__text">Не удалось отправить заявку. Пожалуйста, попробуйте ещё раз.</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Dealerships (Vue 3 Mount #2) -->
    <section class="sales-section sales-dealerships-section">
        <div id="sales-dealerships-app" v-cloak>
            <div class="container text-center py-5 text-muted">Загрузка дилерских центров…</div>
        </div>
    </section>
</main>

<script type="module" src="<?= $tplPath; ?>/assets/js/sales-app.js?<?= @md5_file($docRoot . $tplPath . '/assets/js/sales-app.js'); ?>"></script>

<?php
require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/footer.php");
?>
