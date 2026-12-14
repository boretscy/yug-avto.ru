<?php
if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();
$tplPath = SITE_TEMPLATE_PATH;
?>
        <footer class="sales-footer">
            <div class="container">
                <div class="sales-footer__top d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
                    <a href="/sales/" class="sales-footer__logo d-inline-flex align-items-center text-decoration-none">
                        <img src="<?= $tplPath; ?>/assets/images/sales/logo.svg" alt="Юг-Авто" class="sales-footer__logo-img">
                    </a>
                    <a href="#callback" data-remodal-target="callback" class="btn sales-btn-outline-light">
                        ОБРАТНЫЙ ЗВОНОК
                    </a>
                </div>

                <div class="sales-footer__policy mt-3">
                    <a href="/about/personal-data-policy/" target="_blank" rel="noopener noreferrer" class="sales-footer__policy-link">
                        Политика конфиденциальности
                    </a>
                </div>

                <div class="sales-footer__disclaimer mt-3">
                    <p>
                        *Акция «Распродажа ниже нуля» проводится с 18 по 20 декабря 2026 года в дилерских центрах Юг-Авто. Указанная выгода складывается из скидки дилера, предложения по программе трейд-ин и/или кредитной программы банка-партнёра и зависит от модели, комплектации и выбранных условий покупки. Количество автомобилей ограничено. Подробные условия уточняйте у менеджеров отдела продаж. Вся представленная на сайте информация, касающаяся стоимости автомобилей носит информационный характер и не является публичной офертой, определяемой положениями ст. 437 (2) ГК РФ. Опубликованная на данном сайте информация может быть изменена в любое время без предварительного уведомления. Все материалы размещены в соответствии с законодательством РФ. Оценивайте свои финансовые возможности и риски.
                    </p>
                </div>
            </div>
        </footer>

        <!-- Cookie Notice -->
        <div class="sales-cookie p-3 position-fixed w-100 bottom-0" id="sales-cookie-bar">
            <div class="container">
                <div class="row align-items-center">
                    <div class="col-12 col-md-9 text-center text-md-start sales-cookie__text">
                        Мы используем системы веб-аналитики (в том числе Яндекс.Метрика) и файлы набора данных (cookie) для полноценного функционирования сайта. Вы всегда можете отключить файлы набора данных (cookie) в настройках вашего браузера. Продолжая использовать сайт, вы соглашаетесь с <a href="/about/personal-data-policy/" target="_blank" rel="nofollow" class="sales-cookie__link">политикой обработки персональных данных</a>.
                    </div>
                    <div class="col-12 col-md-3 d-flex justify-content-center justify-content-md-end align-items-center pt-3 pt-md-0">
                        <a href="#" role="close-cookie" class="sales-cookie__btn text-center text-decoration-none py-2 px-4">Я согласен</a>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modals (Remodal) -->
        <?php
        $modalsConfig = [
            [
                'id' => 'callback',
                'title' => 'Обратный звонок',
                'subtitle' => false,
                'goal' => 'Land_Sales2026_callback',
                'ct_subject' => 'Формы лендинга Sales2026 - Обратный звонок',
                'form_name' => 'Обратный звонок',
            ],
            [
                'id' => 'fix',
                'title' => 'Зафиксировать условия',
                'subtitle' => false,
                'goal' => 'Land_Sales2026_fix',
                'ct_subject' => 'Формы лендинга Sales2026 - Зафиксировать условия',
                'form_name' => 'Зафиксировать условия',
            ],
            [
                'id' => 'fix-car',
                'title' => 'Зафиксировать условия',
                'subtitle' => true,
                'goal' => 'Land_Sales2026_fix-car',
                'ct_subject' => 'Формы лендинга Sales2026 - Зафиксировать условия - на авто',
                'form_name' => 'Зафиксировать условия - на авто',
            ],
            [
                'id' => 'credit-car',
                'title' => 'Рассчитать кредит',
                'subtitle' => true,
                'goal' => 'Land_Sales2026_credit-car',
                'ct_subject' => 'Формы лендинга Sales2026 - Рассчитать кредит - на авто',
                'form_name' => 'Рассчитать кредит - на авто',
            ],
            [
                'id' => 'credit',
                'title' => 'Рассчитать кредит',
                'subtitle' => false,
                'goal' => 'Land_Sales2026_credit',
                'ct_subject' => 'Формы лендинга Sales2026 - Рассчитать кредит',
                'form_name' => 'Рассчитать кредит',
            ],
            [
                'id' => 'tradein',
                'title' => 'Обменять автомобиль',
                'subtitle' => false,
                'goal' => 'Land_Sales2026_tradein',
                'ct_subject' => 'Формы лендинга Sales2026 - Обменять автомобиль',
                'form_name' => 'Обменять автомобиль',
            ],
        ];
        foreach ($modalsConfig as $m):
        ?>
        <div class="remodal sales-modal text-start" data-remodal-id="<?= $m['id']; ?>">
            <button data-remodal-action="close" class="remodal-close" aria-label="Закрыть"></button>
            <div class="sales-modal__title"><?= $m['title']; ?></div>
            <?php if ($m['subtitle']): ?>
            <div class="sales-modal__car-name" data-role="modal-car-name"></div>
            <?php endif; ?>

            <form class="sales-form" data-sales-form="1" data-goal="<?= $m['goal']; ?>" data-ct-subject="<?= htmlspecialchars($m['ct_subject']); ?>" novalidate>
                <input type="hidden" name="FORM_NAME" value="<?= htmlspecialchars($m['form_name']); ?>">
                <input type="hidden" name="CAR_NAME" value="">
                <input type="hidden" name="CAR_ID" value="">
                <input type="hidden" name="CAR_VIN" value="">
                <input type="hidden" name="CAR_PRICE" value="">
                <input type="hidden" name="DEALERSHIP" value="">

                <div class="mb-3">
                    <input type="text" name="NAME" class="form-control sales-input" placeholder="Имя*" required>
                </div>
                <div class="mb-3">
                    <input type="tel" name="PHONE" class="form-control sales-input js-phone-mask" data-phone-pattern="+7 ___ ___ __ __" placeholder="Телефон*" required>
                </div>
                <div class="mb-4">
                    <label class="sales-consent d-flex align-items-start gap-2">
                        <input type="checkbox" name="CONSENT" class="form-check-input sales-consent__checkbox" required>
                        <span class="sales-consent__text">
                            Нажимая кнопку, я подтверждаю свое ознакомление с <a href="/about/personal-data-policy/" target="_blank" rel="nofollow">политикой обработки персональных данных</a> и даю согласие на их обработку
                        </span>
                    </label>
                </div>
                <button type="submit" class="btn sales-btn-yellow sales-btn-lg">ЖДУ ЗВОНКА</button>
            </form>

            <div class="sales-form-status sales-form-status--success d-none" data-role="form-success">
                <div class="sales-form-status__title">Спасибо! Ваша заявка отправлена</div>
                <div class="sales-form-status__text">Наш менеджер свяжется с вами в ближайшее время.</div>
            </div>
            <div class="sales-form-status sales-form-status--error d-none" data-role="form-error">
                <div class="sales-form-status__title">Ошибка отправки</div>
                <div class="sales-form-status__text">Не удалось отправить заявку. Пожалуйста, попробуйте ещё раз или позвоните нам по телефону +7 (861) 203 04 60.</div>
            </div>
        </div>
        <?php endforeach; ?>
        <!-- // Modals -->

        <!-- Yandex.Metrika (6251896) & Calltouch (78d47ede) — без Talk-Me и виджетов -->
        <script data-skip-moving="true">
        (function() {
            var loaded = false;
            function loadAnalytics() {
                if (loaded) return;
                loaded = true;

                (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
                m[i].l=1*new Date();k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
                (window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
                ym(6251896, "init", { clickmap:true, trackLinks:true, accurateTrackBounce:true, webvisor:true, trackHash:true });

                (function(w,d,n,c){w.CalltouchDataObject=n;w[n]=function(){w[n]["callbacks"].push(arguments)};if(!w[n]["callbacks"]){w[n]["callbacks"]=[]}w[n]["loaded"]=false;if(typeof c!=="object"){c=[c]}w[n]["counters"]=c;for(var i=0;i<c.length;i+=1){p(c[i])}function p(cId){var a=d.getElementsByTagName("script")[0],s=d.createElement("script"),i=function(){a.parentNode.insertBefore(s,a)},m=typeof Array.prototype.find === 'function',n=m?"init-min.js":"init.js";s.type="text/javascript";s.async=true;s.src="https://mod.calltouch.ru/"+n+"?id="+cId;if(w.opera=="[object Opera]"){d.addEventListener("DOMContentLoaded",i,false)}else{i()}}})(window,document,"ct","78d47ede");
            }
            ['pointerdown', 'touchstart', 'scroll', 'mousemove', 'keydown'].forEach(function(e) {
                window.addEventListener(e, loadAnalytics, {passive: true, once: true});
            });
            setTimeout(loadAnalytics, 3000);
        })();
        </script>
    </body>
</html>
