import { computed, onMounted, ref, watch } from './lib/vue.esm-browser.prod.js';
import {
    SALES_CONFIG,
    salesStore,
    applyDealershipFilterToVitrine,
} from './sales-store.js';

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
    setup() {
        const mapEl = ref(null);
        let ymap = null;
        let placemarksCollection = null;

        const validDealerships = computed(() =>
            salesStore.dealerships.filter((d) => d.coords_lat && d.coords_lon)
        );

        const availableBrands = computed(() => {
            const map = new Map();
            validDealerships.value.forEach((d) => {
                if (salesStore.dsCity && d.city !== salesStore.dsCity) return;
                if (d.brand_code && !map.has(d.brand_code)) {
                    map.set(d.brand_code, d.brand_name || d.brand_code);
                }
            });
            return Array.from(map.entries())
                .map(([code, name]) => ({ code, name }))
                .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
        });

        const availableCities = computed(() => {
            const set = new Set();
            validDealerships.value.forEach((d) => {
                if (salesStore.dsBrand && d.brand_code !== salesStore.dsBrand) return;
                if (d.city) set.add(d.city);
            });
            return Array.from(set).sort((a, b) => a.localeCompare(b, 'ru'));
        });

        const selectedDealership = computed(() => {
            if (!salesStore.dsBrand || !salesStore.dsCity) return null;
            return (
                validDealerships.value.find(
                    (d) => d.brand_code === salesStore.dsBrand && d.city === salesStore.dsCity
                ) || null
            );
        });

        function autoSelectSingles() {
            if (salesStore.dsCity && !salesStore.dsBrand && availableBrands.value.length === 1) {
                salesStore.dsBrand = availableBrands.value[0].code;
            }
            if (salesStore.dsBrand && !salesStore.dsCity && availableCities.value.length === 1) {
                salesStore.dsCity = availableCities.value[0];
            }
        }

        async function onBrandChange() {
            if (salesStore.dsCity && !availableCities.value.includes(salesStore.dsCity)) {
                salesStore.dsCity = '';
            }
            autoSelectSingles();
            await applyDealershipFilterToVitrine(salesStore.dsBrand, salesStore.dsCity);
            renderMap();
        }

        async function onCityChange() {
            if (salesStore.dsBrand && !availableBrands.value.some((b) => b.code === salesStore.dsBrand)) {
                salesStore.dsBrand = '';
            }
            autoSelectSingles();
            await applyDealershipFilterToVitrine(salesStore.dsBrand, salesStore.dsCity);
            renderMap();
        }

        function renderMap() {
            if (!ymap || !window.ymaps) return;
            if (placemarksCollection) {
                ymap.geoObjects.remove(placemarksCollection);
            }
            placemarksCollection = new window.ymaps.GeoObjectCollection();

            const list = selectedDealership.value
                ? [selectedDealership.value]
                : validDealerships.value;

            list.forEach((d) => {
                const lat = parseFloat(d.coords_lat);
                const lon = parseFloat(d.coords_lon);
                if (isNaN(lat) || isNaN(lon)) return;

                const pm = new window.ymaps.Placemark(
                    [lat, lon],
                    {
                        balloonContentHeader: d.name,
                        balloonContentBody: `${d.address}<br>${d.phone}<br>${d.work_time}`,
                    },
                    {
                        iconLayout: 'default#image',
                        iconImageHref: SALES_CONFIG.placemarkIcon,
                        iconImageSize: [34, 44],
                        iconImageOffset: [-17, -44],
                    }
                );
                placemarksCollection.add(pm);
            });

            ymap.geoObjects.add(placemarksCollection);

            if (selectedDealership.value) {
                ymap.setCenter(
                    [parseFloat(selectedDealership.value.coords_lat), parseFloat(selectedDealership.value.coords_lon)],
                    15,
                    { duration: 300 }
                );
            } else if (placemarksCollection.getLength() > 0) {
                const bounds = placemarksCollection.getBounds();
                if (bounds) {
                    ymap.setBounds(bounds, { checkZoomRange: true, zoomMargin: 30 });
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
            () => [salesStore.dealershipsLoaded, salesStore.dsBrand, salesStore.dsCity],
            () => {
                autoSelectSingles();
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
            mapEl,
            availableBrands,
            availableCities,
            selectedDealership,
            onBrandChange,
            onCityChange,
            openCallbackForDealership,
            formatPhone,
        };
    },
    template: `
    <div class="container">
        <div class="sales-dealerships-box">
            <h2 class="sales-block-title mb-4">Наши адреса</h2>
            <div class="row g-4">
                <div class="col-12 col-lg-5">
                    <div class="row g-2 mb-4">
                        <div class="col-12 col-sm-6">
                            <select class="form-select sales-select" v-model="store.dsBrand" @change="onBrandChange">
                                <option value="">Марка (Все)</option>
                                <option v-for="b in availableBrands" :key="b.code" :value="b.code">{{ b.name }}</option>
                            </select>
                        </div>
                        <div class="col-12 col-sm-6">
                            <select class="form-select sales-select" v-model="store.dsCity" @change="onCityChange">
                                <option value="">Город (Все)</option>
                                <option v-for="c in availableCities" :key="c" :value="c">{{ c }}</option>
                            </select>
                        </div>
                    </div>

                    <div v-if="selectedDealership" class="sales-dealership-info">
                        <div class="sales-dealership-info__name">{{ selectedDealership.name }}</div>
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
                        <div class="sales-dealership-info__row">
                            <img src="/local/templates/yugavto.sales/assets/images/sales/icon-dealerships-clock.svg" alt="" width="16" height="16">
                            <span>{{ selectedDealership.work_time }}</span>
                        </div>

                        <a
                            :href="'https://yandex.ru/maps/?rtext=~' + selectedDealership.coords_lat + ',' + selectedDealership.coords_lon"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="sales-dealership-info__route"
                        >
                            ПОСТРОИТЬ МАРШРУТ &gt;
                        </a>

                        <div>
                            <button type="button" class="btn sales-btn-yellow" @click="openCallbackForDealership(selectedDealership)">
                                ЗАКАЗАТЬ ЗВОНОК
                            </button>
                        </div>
                    </div>
                </div>

                <div class="col-12 col-lg-7">
                    <div ref="mapEl" class="sales-dealership-map"></div>
                </div>
            </div>
        </div>
    </div>
    `,
};
