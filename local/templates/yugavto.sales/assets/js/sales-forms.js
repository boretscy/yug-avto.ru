(function () {
    'use strict';

    function initPhoneMasks() {
        if (window.jQuery && typeof window.jQuery.fn.mask === 'function') {
            window.jQuery('.js-phone-mask').mask('+7 999 999 99 99');
        }
    }

    function sendMetrikaGoal(goalName) {
        if (!goalName || typeof window.ym !== 'function') return;
        try {
            window.ym(6251896, 'reachGoal', goalName);
        } catch (e) {}
    }

    function sendCalltouch(subject, name, rawPhone) {
        var sessionId = window['call_value_78d47ede'];
        if (!sessionId) return;
        var phone = String(rawPhone || '').replace(/[^\d]/g, '');
        if (!phone) return;

        var url =
            'https://api.calltouch.ru/calls-service/RestAPI/requests/20621/register/?subject=' +
            encodeURIComponent(subject || 'Формы лендинга Sales2026 - Заявка') +
            '&sessionId=' + encodeURIComponent(sessionId) +
            '&fio=' + encodeURIComponent(name || '') +
            '&phoneNumber=' + encodeURIComponent(phone);

        fetch(url, { mode: 'no-cors' }).catch(function () {});
    }

    function resetFormUI(container) {
        if (!container) return;
        var form = container.querySelector('form[data-sales-form="1"]');
        var successEl = container.querySelector('[data-role="form-success"]');
        var errorEl = container.querySelector('[data-role="form-error"]');
        if (form) {
            form.classList.remove('d-none');
            form.querySelectorAll('.is-invalid').forEach(function (el) {
                el.classList.remove('is-invalid');
            });
        }
        if (successEl) successEl.classList.add('d-none');
        if (errorEl) errorEl.classList.add('d-none');
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        var form = e.currentTarget;
        if (form.dataset.submitting === '1') return;

        var nameInput = form.querySelector('input[name="NAME"]');
        var phoneInput = form.querySelector('input[name="PHONE"]');
        var consentInput = form.querySelector('input[name="CONSENT"]');
        var valid = true;

        if (!nameInput || !nameInput.value.trim()) {
            if (nameInput) nameInput.classList.add('is-invalid');
            valid = false;
        } else {
            nameInput.classList.remove('is-invalid');
        }

        var phoneDigits = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';
        if (!phoneInput || phoneDigits.length < 10) {
            if (phoneInput) phoneInput.classList.add('is-invalid');
            valid = false;
        } else {
            phoneInput.classList.remove('is-invalid');
        }

        if (consentInput && !consentInput.checked) {
            consentInput.classList.add('is-invalid');
            valid = false;
        } else if (consentInput) {
            consentInput.classList.remove('is-invalid');
        }

        if (!valid) return;

        form.dataset.submitting = '1';
        var submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;

        var formData = new FormData(form);
        formData.append('PAGE_URL', window.location.href);
        if (form.dataset.goal) {
            formData.append('FORM_GOAL', form.dataset.goal);
        }
        var tracking = getStoredTracking();
        Object.keys(tracking).forEach(function (key) {
            if (tracking[key]) {
                formData.append(key, tracking[key]);
            }
        });

        var parent = form.parentElement;
        var successEl = parent ? parent.querySelector('[data-role="form-success"]') : null;
        var errorEl = parent ? parent.querySelector('[data-role="form-error"]') : null;

        try {
            var response = await fetch('/sales/api/send.php', {
                method: 'POST',
                body: formData,
            });
            var data = await response.json();

            if (data && data.status === 'success') {
                form.classList.add('d-none');
                if (errorEl) errorEl.classList.add('d-none');
                if (successEl) successEl.classList.remove('d-none');

                sendMetrikaGoal(form.dataset.goal || '');
                sendCalltouch(
                    form.dataset.ctSubject || '',
                    nameInput.value.trim(),
                    phoneInput.value.trim()
                );
                form.reset();
            } else {
                if (errorEl) errorEl.classList.remove('d-none');
            }
        } catch (err) {
            if (errorEl) errorEl.classList.remove('d-none');
        } finally {
            form.dataset.submitting = '0';
            if (submitBtn) submitBtn.disabled = false;
        }
    }

    function openCarModal(modalId, car) {
        var modal = document.querySelector('[data-remodal-id="' + modalId + '"]');
        if (!modal) return;
        resetFormUI(modal);

        var carNameEl = modal.querySelector('[data-role="modal-car-name"]');
        if (carNameEl) carNameEl.textContent = (car && car.name) ? car.name : '';

        var setVal = function (name, val) {
            var inp = modal.querySelector('input[name="' + name + '"]');
            if (inp) inp.value = val || '';
        };
        setVal('CAR_NAME', car && car.name);
        setVal('CAR_ID', car && car.id);
        setVal('CAR_VIN', car && car.vin);
        setVal('CAR_PRICE', car && car.price);
        setVal('DEALERSHIP', car && car.dealership);

        if (window.jQuery) {
            window.jQuery(modal).remodal().open();
        }
    }

    function openCallbackModal(dealershipName) {
        var modal = document.querySelector('[data-remodal-id="callback"]');
        if (!modal) return;
        resetFormUI(modal);
        var inp = modal.querySelector('input[name="DEALERSHIP"]');
        if (inp) inp.value = dealershipName || '';
        if (window.jQuery) {
            window.jQuery(modal).remodal().open();
        }
    }

    function getCookie(name) {
        var matches = document.cookie.match(new RegExp(
            '(?:^|; )' + name.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)'
        ));
        return matches ? decodeURIComponent(matches[1]) : undefined;
    }

    function setCookie(name, value, maxAgeSeconds) {
        var ttl = typeof maxAgeSeconds === 'number' ? maxAgeSeconds : (3600 * 24 * 365);
        document.cookie = encodeURIComponent(name) + '=' + encodeURIComponent(value) + '; path=/; SameSite=Lax; max-age=' + ttl;
    }

    var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid', 'gclid'];
    var UTM_STORAGE_KEY = 'sales_utm_tracking_v1';

    function captureTrackingParams() {
        var params = new URLSearchParams(window.location.search || '');
        var incoming = {};
        var hasIncomingUtm = false;

        UTM_KEYS.forEach(function (key) {
            var val = params.get(key);
            if (val && val.trim()) {
                incoming[key] = val.trim();
                hasIncomingUtm = true;
            }
        });

        var stored = getStoredTracking();

        if (hasIncomingUtm) {
            var next = {};
            UTM_KEYS.forEach(function (key) {
                if (incoming[key]) next[key] = incoming[key];
            });
            if (document.referrer && document.referrer.indexOf(window.location.origin) !== 0) {
                next.REFERRER = document.referrer;
            } else if (stored.REFERRER) {
                next.REFERRER = stored.REFERRER;
            }
            saveTracking(next);
        } else if (!stored.REFERRER && document.referrer && document.referrer.indexOf(window.location.origin) !== 0) {
            stored.REFERRER = document.referrer;
            saveTracking(stored);
        }
    }

    function saveTracking(obj) {
        try {
            var serialized = JSON.stringify(obj);
            try {
                window.sessionStorage.setItem(UTM_STORAGE_KEY, serialized);
            } catch (e) {}
            setCookie('SALES_UTM', serialized, 3600 * 24 * 14);
        } catch (e) {}
    }

    function getStoredTracking() {
        var raw = null;
        try {
            raw = window.sessionStorage.getItem(UTM_STORAGE_KEY);
        } catch (e) {}
        if (!raw) {
            raw = getCookie('SALES_UTM');
        }
        if (raw) {
            try {
                var parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return parsed;
                }
            } catch (e) {}
        }
        return {};
    }

    function initCookieNotice() {
        var bar = document.getElementById('sales-cookie-bar');
        if (!bar) return;
        if (getCookie('COOKIE_AGRY') !== 'Y') {
            bar.style.display = 'block';
        }
        var btn = bar.querySelector('[role="close-cookie"]');
        if (btn) {
            btn.addEventListener('click', function (e) {
                e.preventDefault();
                setCookie('COOKIE_AGRY', 'Y');
                bar.style.display = 'none';
            });
        }
    }

    function init() {
        captureTrackingParams();
        initPhoneMasks();
        initCookieNotice();
        document.querySelectorAll('form[data-sales-form="1"]').forEach(function (form) {
            form.addEventListener('submit', handleFormSubmit);
            var cb = form.querySelector('input[name="CONSENT"]');
            if (cb) {
                cb.addEventListener('change', function () {
                    if (cb.checked) cb.classList.remove('is-invalid');
                });
            }
        });

        if (window.jQuery) {
            window.jQuery(document).on('opening', '.remodal', function () {
                var el = this;
                if (!el.dataset.skipReset) {
                    resetFormUI(el);
                }
            });
        }
    }

    window.SalesForms = {
        openCarModal: openCarModal,
        openCallbackModal: openCallbackModal,
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
