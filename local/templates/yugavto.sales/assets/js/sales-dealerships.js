import { computed, nextTick, onMounted, ref, watch } from './lib/vue.esm-browser.prod.js';
import {
    SALES_CONFIG,
    salesStore,
    applyDealershipFilterToVitrine,
    switchTypeFromDealerships,
} from './sales-store.js?v=20261214-7';
import { SalesDropdown } from './sales-dropdown.js?v=20261214-5';

let ymapsPromise = null;
function loadYmapsScript() {
    if (window.ymaps) return Promise.resolve(window.ymaps);
    if (!ymapsPromise) {
        ymapsPromise = new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = `https://api-maps.yandex.ru/2.1/?apikey=${SALES_CONFIG.ymapsApiKey}&lang=ru_RU`;
            s.async = true;
            s.onload = () => window.ymaps.ready(() => resolve(window.ymaps));
            s.onerror = reject;
            document.head.appendChild(s);
        });
    }
    return ymapsPromise;
}

export const SalesDealershipsApp = {
    components: { SalesDropdown },
    setup() {
        const rootEl = ref(null);
        const mapEl = ref(null);
        let ymap = null;
        let placemarksCollection = null;

        async function withPreservedScroll(action) {
            const prevTop = rootEl.value ? rootEl.value.getBoundingClientRect().top : null;
            await action();
            if (prevTop !== null && rootEl.value) {
                await nextTick();
                const adjust = () => {
                    if (!rootEl.value) return;
                    const delta = rootEl.value.getBoundingClientRect().top - prevTop;
                    if (Math.abs(delta) > 1) {
                        window.scrollBy(0, delta);
                    }
                };
                adjust();
                requestAnimationFrame(adjust);
            }
        }

        // Все активные ДЦ из Go API для текущего типа авто (без сужения по выбранным городам)
        const validDealerships = computed(() => {
            const baseCodes = new Set(
                salesStore.baseDealershipCodes.length > 0
                    ? salesStore.baseDealershipCodes
                    : (salesStore.activeDealershipCodes || [])
            );
            return salesStore.dealerships.filter((d) => {
                if (!d.coords_lat || !d.coords_lon) return false;
                if (baseCodes.size > 0 && !baseCodes.has(Number(d.code))) return false;
                return true;
            });
        });

        const cityOptions = computed(() => {
            const activeCodes = new Set(salesStore.activeDealershipCodes || []);
            const set = new Set();
            validDealerships.value.forEach((d) => {
                if (salesStore.dsBrand) {
                    if (salesStore.type === 'new') {
                        if (d.brand_code !== salesStore.dsBrand) return;
                    } else if (activeCodes.size > 0 && !activeCodes.has(Number(d.code))) {
                        return;
                    }
                }
                if (d.city) set.add(d.city);
            });
            const list = Array.from(set)
                .sort((a, b) => a.localeCompare(b, 'ru'))
                .map((c) => ({ value: c, label: c }));
            return [{ value: '', label: 'Город (Все)' }, ...list];
        });

        const brandOptions = computed(() => {
            const selectedCities = salesStore.dsCities || [];
            const map = new Map();
            validDealerships.value.forEach((d) => {
                if (selectedCities.length > 0 && !selectedCities.includes(d.city)) return;
                if (d.brand_code && !map.has(d.brand_code)) {
                    map.set(d.brand_code, d.brand_name || d.brand_code);
                }
            });
            const list = Array.from(map.entries())
                .map(([value, label]) => ({ value, label }))
                .sort((a, b) => a.label.localeCompare(b.label, 'ru'));
            return [{ value: '', label: 'Марка (Все)' }, ...list];
        });

        const filteredSalons = computed(() => {
            const selectedCities = salesStore.dsCities || [];
            const activeCodes = new Set(salesStore.activeDealershipCodes || []);
            return validDealerships.value.filter((d) => {
                if (selectedCities.length > 0 && !selectedCities.includes(d.city)) return false;
                if (salesStore.dsBrand) {
                    if (salesStore.type === 'new') {
                        if (d.brand_code !== salesStore.dsBrand) return false;
                    } else if (activeCodes.size > 0 && !activeCodes.has(Number(d.code))) {
                        return false;
                    }
                }
                return true;
            });
        });

        const salonOptions = computed(() => {
            const list = [...filteredSalons.value]
                .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ru'))
                .map((d) => ({ value: String(d.code), label: d.name }));
            return [{ value: '', label: 'Автосалон (Все)' }, ...list];
        });

        const selectedDealership = computed(() => {
            if (salesStore.dsSalon) {
                return (
                    validDealerships.value.find((d) => String(d.code) === String(salesStore.dsSalon)) ||
                    null
                );
            }
            return null;
        });

        function autoSelectSingles() {
            const selectedCities = salesStore.dsCities || [];
            // При множественном выборе города выбор ДЦ сбрасывается и не автовыбирается
            if (selectedCities.length > 1) {
                salesStore.dsSalon = '';
                return;
            }

            const brands = brandOptions.value.filter((o) => o.value !== '');
            const cities = cityOptions.value.filter((o) => o.value !== '');
            const salons = filteredSalons.value;

            if (selectedCities.length === 1 && !salesStore.dsBrand && brands.length === 1 && salons.length === 1) {
                salesStore.dsBrand = brands[0].value;
                salesStore.dsSalon = String(salons[0].code);
                return;
            }
            if (salesStore.dsBrand && selectedCities.length === 0 && cities.length === 1 && salons.length === 1) {
                salesStore.dsCities = [cities[0].value];
                salesStore.dsSalon = String(salons[0].code);
                return;
            }
            if (selectedCities.length === 1 && salesStore.dsBrand && !salesStore.dsSalon && salons.length === 1) {
                salesStore.dsSalon = String(salons[0].code);
            }
        }

        async function onTypeSwitch(newType) {
            await withPreservedScroll(async () => {
                await switchTypeFromDealerships(newType);
                renderMap();
            });
        }

        async function onCityChange() {
            await withPreservedScroll(async () => {
                if (salesStore.dsBrand && !brandOptions.value.some((b) => b.value === salesStore.dsBrand)) {
                    salesStore.dsBrand = '';
                }
                salesStore.dsSalon = '';
                if (salesStore.dsCities.length <= 1) {
                    autoSelectSingles();
                }
                await applyDealershipFilterToVitrine(salesStore.dsBrand, salesStore.dsCities);
                renderMap();
            });
        }

        async function onBrandChange() {
            await withPreservedScroll(async () => {
                const allowedCities = new Set(cityOptions.value.filter((c) => c.value !== '').map((c) => c.value));
                if (salesStore.dsCities.length > 0) {
                    salesStore.dsCities = salesStore.dsCities.filter((c) => allowedCities.has(c));
                }
                salesStore.dsSalon = '';
                autoSelectSingles();
                await applyDealershipFilterToVitrine(salesStore.dsBrand, salesStore.dsCities);
                renderMap();
            });
        }

        async function onSalonChange() {
            await withPreservedScroll(async () => {
                if (salesStore.dsSalon) {
                    const found = validDealerships.value.find(
                        (d) => String(d.code) === String(salesStore.dsSalon)
                    );
                    if (found) {
                        salesStore.dsCities = found.city ? [found.city] : [];
                        salesStore.dsBrand = found.brand_code || '';
                    }
                    await applyDealershipFilterToVitrine(salesStore.dsBrand, salesStore.dsCities);
                }
                renderMap();
            });
        }

        function clearSelectedSalon() {
            salesStore.dsSalon = '';
            renderMap();
        }

        async function selectDealershipFromMap(d) {
            if (!d) return;
            await withPreservedScroll(async () => {
                salesStore.dsSalon = String(d.code);
                salesStore.dsCities = d.city ? [d.city] : [];
                salesStore.dsBrand = d.brand_code || '';
                await applyDealershipFilterToVitrine(salesStore.dsBrand, salesStore.dsCities);
                renderMap();
            });
        }

        function renderMap() {
            if (!ymap || !window.ymaps) return;
            if (placemarksCollection) {
                ymap.geoObjects.remove(placemarksCollection);
            }
            placemarksCollection = new window.ymaps.GeoObjectCollection();

            const list = selectedDealership.value
                ? [selectedDealership.value]
                : filteredSalons.value;

            list.forEach((d) => {
                const lat = parseFloat(d.coords_lat);
                const lon = parseFloat(d.coords_lon);
                if (isNaN(lat) || isNaN(lon)) return;

                const pm = new window.ymaps.Placemark(
                    [lat, lon],
                    { hintContent: d.name },
                    {
                        iconLayout: 'default#image',
                        iconImageHref: SALES_CONFIG.placemarkIcon,
                        iconImageSize: [34, 44],
                        iconImageOffset: [-17, -44],
                        hasBalloon: false,
                        openBalloonOnClick: false,
                    }
                );
                pm.events.add('click', () => {
                    selectDealershipFromMap(d);
                });
                placemarksCollection.add(pm);
            });

            ymap.geoObjects.add(placemarksCollection);

            if (selectedDealership.value) {
                ymap.setCenter(
                    [
                        parseFloat(selectedDealership.value.coords_lat),
                        parseFloat(selectedDealership.value.coords_lon),
                    ],
                    15,
                    { duration: 300 }
                );
            } else if (placemarksCollection.getLength() > 0) {
                const bounds = placemarksCollection.getBounds();
                if (bounds) {
                    ymap.setBounds(bounds, { checkZoomRange: true, zoomMargin: 36 });
                }
            }
        }

        async function initMap() {
            if (ymap || !mapEl.value) return;
            try {
                const ym = await loadYmapsScript();
                ymap = new ym.Map(mapEl.value, {
                    center: [45.03547, 38.975313],
                    zoom: 10,
                    controls: ['zoomControl'],
                });
                renderMap();
            } catch (e) {
                console.error('Yandex Maps init error:', e);
            }
        }

        function openCallbackForDealership(d) {
            if (window.SalesForms && typeof window.SalesForms.openCallbackModal === 'function') {
                window.SalesForms.openCallbackModal(d ? d.name : '');
            }
        }

        function formatPhone(raw) {
            const digits = String(raw || '').replace(/\D/g, '');
            if (digits.length === 11) {
                return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
            }
            return raw;
        }

        watch(
            () => [salesStore.dsBrand, salesStore.dsCities.join(',')],
            () => {
                autoSelectSingles();
            }
        );

        watch(
            () => [
                salesStore.dealershipsLoaded,
                salesStore.type,
                salesStore.baseDealershipCodes.length,
                salesStore.activeDealershipCodes.length,
                salesStore.dsBrand,
                salesStore.dsCities.join(','),
                salesStore.dsSalon,
            ],
            () => {
                renderMap();
            }
        );

        onMounted(() => {
            if ('IntersectionObserver' in window && mapEl.value) {
                const observer = new IntersectionObserver(
                    (entries) => {
                        if (entries.some((e) => e.isIntersecting)) {
                            observer.disconnect();
                            initMap();
                        }
                    },
                    { rootMargin: '250px' }
                );
                observer.observe(mapEl.value);
            } else {
                initMap();
            }
        });

        return {
            store: salesStore,
            rootEl,
            mapEl,
            cityOptions,
            brandOptions,
            salonOptions,
            selectedDealership,
            onTypeSwitch,
            onCityChange,
            onBrandChange,
            onSalonChange,
            clearSelectedSalon,
            openCallbackForDealership,
            formatPhone,
        };
    },
    template: `
    <div class="container">
        <div ref="rootEl" class="sales-dealerships-box">
            <!-- Header + New/Used Switch -->
            <div class="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-4">
                <h2 class="sales-block-title">Наши адреса</h2>
                <div class="sales-type-switch" role="group" aria-label="Тип автомобилей">
                    <button
                        type="button"
                        class="sales-type-switch__btn sales-type-switch__btn--left"
                        :class="{ 'is-active': store.type === 'new' }"
                        @click="onTypeSwitch('new')"
                    >НОВЫЕ</button>
                    <button
                        type="button"
                        class="sales-type-switch__btn sales-type-switch__btn--right"
                        :class="{ 'is-active': store.type === 'used' }"
                        @click="onTypeSwitch('used')"
                    >С ПРОБЕГОМ</button>
                </div>
            </div>

            <!-- 3 Dropdowns -->
            <div class="sales-ds-filters mb-4">
                <SalesDropdown
                    v-model="store.dsCities"
                    :options="cityOptions"
                    :multiple="true"
                    placeholder="Город (Все)"
                    title="Город"
                    @change="onCityChange"
                />
                <SalesDropdown
                    v-model="store.dsBrand"
                    :options="brandOptions"
                    placeholder="Марка (Все)"
                    title="Марка"
                    @change="onBrandChange"
                />
                <SalesDropdown
                    v-model="store.dsSalon"
                    :options="salonOptions"
                    placeholder="Автосалон (Все)"
                    title="Автосалон"
                    @change="onSalonChange"
                />
            </div>

            <!-- Map + Floating Card (PC overlay left / Mobile above map) -->
            <div class="sales-ds-map-wrap">
                <div v-if="selectedDealership" class="sales-ds-card d-flex flex-column justify-content-between">
                    <button
                        type="button"
                        class="sales-ds-card__close d-none d-md-inline-flex"
                        aria-label="Сбросить выбор автосалона"
                        @click="clearSelectedSalon"
                    >×</button>
                    <div class="sales-dealership-info__name mb-0">{{ selectedDealership.name }}</div>

                    <div class="sales-ds-card__details">
                        <div class="sales-dealership-info__row" v-if="selectedDealership.address">
                            <img src="/local/templates/yugavto.sales/assets/images/sales/icon-dealerships-map-marker.svg" alt="" width="16" height="16">
                            <span>{{ selectedDealership.address }}</span>
                        </div>
                        <div class="sales-dealership-info__row" v-if="selectedDealership.phone">
                            <img src="/local/templates/yugavto.sales/assets/images/sales/icon-dealerships-phone.svg" alt="" width="16" height="16">
                            <a :href="'tel:+' + selectedDealership.phone.replace(/\\D/g, '')" class="sales-dealership-info__phone">
                                {{ formatPhone(selectedDealership.phone) }}
                            </a>
                        </div>
                        <div class="sales-dealership-info__row mb-0">
                            <img src="/local/templates/yugavto.sales/assets/images/sales/icon-dealerships-clock.svg" alt="" width="16" height="16">
                            <span>{{ selectedDealership.work_time }}</span>
                        </div>
                    </div>

                    <div class="sales-ds-card__footer">
                        <a
                            :href="'https://yandex.ru/maps/?rtext=~' + selectedDealership.coords_lat + ',' + selectedDealership.coords_lon"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="sales-dealership-info__route"
                        >
                            ПОСТРОИТЬ МАРШРУТ &gt;
                        </a>
                        <div>
                            <button type="button" class="btn sales-btn-yellow w-100" @click="openCallbackForDealership(selectedDealership)">
                                ЗАКАЗАТЬ ЗВОНОК
                            </button>
                        </div>
                    </div>
                </div>

                <div ref="mapEl" class="sales-dealership-map"></div>
            </div>
        </div>
    </div>
    `,
};
