import { computed, ref } from './lib/vue.esm-browser.prod.js';
import {
    SALES_CONFIG,
    salesStore,
    loadFilterData,
    loadVehicles,
    syncVitrineToDealerships,
    formatPrice,
    pluralVehicles,
} from './sales-store.js';
import { SalesDropdown } from './sales-dropdown.js';

export const SalesCisApp = {
    components: { SalesDropdown },
    setup() {
        const showAllBrandsModal = ref(false);
        let priceTimer = null;

        const roundedTotal = computed(() => {
            const base = salesStore.allTotal || salesStore.total || 0;
            if (base >= 100) return Math.floor(base / 100) * 100;
            return base;
        });

        const visibleBrands = computed(() => salesStore.brands.slice(0, 14));
        const hasMoreBrands = computed(() => salesStore.brands.length > 14);
        const hasMoreVehicles = computed(() => salesStore.vehicles.length < salesStore.total);

        const typeOptions = [
            { value: 'new', label: 'Новые автомобили' },
            { value: 'used', label: 'Автомобили с пробегом' },
        ];

        const brandOptions = computed(() => [
            { value: '', label: 'Марка (Все)' },
            ...salesStore.brands.map((b) => ({ value: b.code, label: b.name })),
        ]);

        const modelOptions = computed(() => [
            { value: '', label: 'Модель (Все)' },
            ...salesStore.models.map((m) => ({ value: m.code, label: m.name })),
        ]);

        const sortOptions = computed(() => {
            const list = [
                { value: 'random', label: 'Случайно' },
                { value: 'price_up', label: 'По возрастанию цены' },
                { value: 'price_down', label: 'По убыванию цены' },
                { value: 'datetime_up', label: 'По дате: новые' },
                { value: 'datetime_down', label: 'По дате: старые' },
            ];
            if (salesStore.type === 'used') {
                list.push(
                    { value: 'year_down', label: 'По году: новее' },
                    { value: 'year_up', label: 'По году: старше' },
                    { value: 'mileage_up', label: 'По пробегу: меньше' },
                    { value: 'mileage_down', label: 'По пробегу: больше' }
                );
            }
            return list;
        });

        const perPageOptions = computed(() =>
            SALES_CONFIG.perPageOptions.map((n) => ({ value: n, label: `Показывать по ${n}` }))
        );

        const priceTrackStyle = computed(() => {
            const min = salesStore.priceMinBound || 0;
            const max = salesStore.priceMaxBound || 1;
            const span = Math.max(1, max - min);
            const left = Math.max(0, Math.min(100, ((salesStore.priceFrom - min) / span) * 100));
            const right = Math.max(0, Math.min(100, ((salesStore.priceTo - min) / span) * 100));
            return {
                left: `${left}%`,
                width: `${Math.max(0, right - left)}%`,
            };
        });

        async function switchType(newType) {
            if (salesStore.type === newType) return;
            salesStore.type = newType;
            salesStore.brand = '';
            salesStore.model = '';
            salesStore.priceFrom = 0;
            salesStore.priceTo = 15000000;
            salesStore.sort = 'random';
            syncVitrineToDealerships();
            await loadFilterData();
            await loadVehicles(false);
        }

        async function onCityChange() {
            salesStore.brand = '';
            salesStore.model = '';
            salesStore.priceFrom = 0;
            salesStore.priceTo = 15000000;
            syncVitrineToDealerships();
            await loadFilterData();
            await loadVehicles(false);
        }

        async function selectBrand(brandCode) {
            salesStore.brand = salesStore.brand === brandCode ? '' : brandCode;
            salesStore.model = '';
            salesStore.priceFrom = 0;
            salesStore.priceTo = 15000000;
            showAllBrandsModal.value = false;
            syncVitrineToDealerships();
            await loadFilterData();
            await loadVehicles(false);
        }

        async function onBrandSelectChange() {
            salesStore.model = '';
            salesStore.priceFrom = 0;
            salesStore.priceTo = 15000000;
            syncVitrineToDealerships();
            await loadFilterData();
            await loadVehicles(false);
        }

        async function onModelChange() {
            await loadVehicles(false);
        }

        function onPriceInput() {
            if (salesStore.priceFrom > salesStore.priceTo) {
                const tmp = salesStore.priceFrom;
                salesStore.priceFrom = salesStore.priceTo;
                salesStore.priceTo = tmp;
            }
            clearTimeout(priceTimer);
            priceTimer = setTimeout(() => {
                loadVehicles(false);
            }, 350);
        }

        async function onSortChange() {
            await loadVehicles(false);
        }

        async function onPerPageChange(val) {
            salesStore.perPage = Number(val) || SALES_CONFIG.defaultPerPage;
            await loadVehicles(false);
        }

        async function loadMore() {
            salesStore.page += 1;
            await loadVehicles(true);
        }

        async function resetFilters() {
            salesStore.city = '';
            salesStore.brand = '';
            salesStore.model = '';
            salesStore.priceFrom = 0;
            salesStore.priceTo = 15000000;
            salesStore.sort = 'random';
            syncVitrineToDealerships();
            await loadFilterData();
            await loadVehicles(false);
        }

        function getCarImage(car) {
            if (Array.isArray(car.images) && car.images.length > 0) {
                return car.images[0].preview || car.images[0].detail || '';
            }
            return car.model_image || '';
        }

        function getCarBenefit(car) {
            const price = Number(car.price) || 0;
            const minPrice = Number(car.min_price) || 0;
            return price > minPrice ? price - minPrice : 0;
        }

        function getCarSpecs(car) {
            const parts = [];
            if (car.year) parts.push(String(car.year));
            if (salesStore.type === 'used' && car.mileage) {
                parts.push(formatPrice(car.mileage) + '\u00A0км');
            }
            if (car.body && car.body.name) parts.push(car.body.name);
            else if (typeof car.body === 'string' && car.body) parts.push(car.body);

            if (car.transmission && car.transmission.name) parts.push(car.transmission.name);
            else if (typeof car.transmission === 'string' && car.transmission) parts.push(car.transmission);

            if (car.drive && car.drive.name) parts.push(car.drive.name);
            else if (typeof car.drive === 'string' && car.drive) parts.push(car.drive);

            const engParts = [];
            if (car.volume) engParts.push((Number(car.volume) / 1000).toFixed(1).replace('.', ',') + '\u00A0л');
            if (car.power) engParts.push(car.power + '\u00A0л.с.');
            if (engParts.length) parts.push(engParts.join(' / '));

            return parts;
        }

        function openCarModal(modalId, car) {
            if (window.SalesForms && typeof window.SalesForms.openCarModal === 'function') {
                window.SalesForms.openCarModal(modalId, {
                    id: car.id || '',
                    name: car.name || '',
                    vin: car.vin || '',
                    price: formatPrice(car.min_price || car.price || 0) + ' ₽',
                    dealership: (car.dealership && car.dealership.name) ? car.dealership.name : '',
                });
            }
        }

        return {
            store: salesStore,
            config: SALES_CONFIG,
            showAllBrandsModal,
            roundedTotal,
            visibleBrands,
            hasMoreBrands,
            hasMoreVehicles,
            typeOptions,
            brandOptions,
            modelOptions,
            sortOptions,
            perPageOptions,
            priceTrackStyle,
            switchType,
            onCityChange,
            selectBrand,
            onBrandSelectChange,
            onModelChange,
            onPriceInput,
            onSortChange,
            onPerPageChange,
            loadMore,
            resetFilters,
            getCarImage,
            getCarBenefit,
            getCarSpecs,
            openCarModal,
            formatPrice,
            pluralVehicles,
        };
    },
    template: `
    <div class="container">
        <!-- Title + New/Used switch -->
        <div class="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-4">
            <h2 class="sales-cis-title">Распродажа более {{ roundedTotal }} автомобилей</h2>
            <div class="sales-type-switch">
                <button type="button" class="sales-type-switch__btn sales-type-switch__btn--left" :class="{ 'is-active': store.type === 'new' }" @click="switchType('new')">НОВЫЕ</button>
                <button type="button" class="sales-type-switch__btn sales-type-switch__btn--right" :class="{ 'is-active': store.type === 'used' }" @click="switchType('used')">С ПРОБЕГОМ</button>
            </div>
        </div>

        <!-- Brands -->
        <div class="sales-brands-box mb-4" v-if="store.brands.length">
            <div class="sales-brands-grid">
                <a href="#" v-for="b in visibleBrands" :key="b.code" class="sales-brand-item" :class="{ 'is-active': store.brand === b.code }" @click.prevent="selectBrand(b.code)">
                    <span>{{ b.name }}</span>
                    <span class="sales-brand-count">{{ b.vehicles || b.count || 0 }}</span>
                </a>
                <a href="#" v-if="hasMoreBrands" class="sales-brand-item fw-semibold" @click.prevent="showAllBrandsModal = true">
                    <span>Все марки</span>
                    <span>▾</span>
                </a>
            </div>
        </div>

        <!-- Catalog Box -->
        <div class="sales-catalog-box">
            <h3 class="sales-catalog-title mb-3">Выберите автомобиль по акции</h3>

            <!-- Filters -->
            <div class="sales-filter-grid mb-3">
                <SalesDropdown
                    v-model="store.city"
                    :options="config.vitrineCities"
                    placeholder="Все города"
                    title="Город"
                    @change="onCityChange"
                />

                <SalesDropdown
                    :model-value="store.type"
                    :options="typeOptions"
                    placeholder="Новые автомобили"
                    title="Тип автомобиля"
                    @change="switchType"
                />

                <SalesDropdown
                    v-model="store.brand"
                    :options="brandOptions"
                    placeholder="Марка (Все)"
                    title="Марка"
                    @change="onBrandSelectChange"
                />

                <SalesDropdown
                    v-model="store.model"
                    :options="modelOptions"
                    placeholder="Модель (Все)"
                    title="Модель"
                    :disabled="!store.models.length"
                    @change="onModelChange"
                />

                <div class="sales-price-range">
                    <div class="sales-price-range__labels">
                        <span>Цена от</span>
                        <span>до ₽</span>
                    </div>
                    <div class="sales-price-range__values">
                        <span>{{ formatPrice(store.priceFrom) }}</span>
                        <span>{{ formatPrice(store.priceTo) }}</span>
                    </div>
                    <div class="sales-price-range__track-wrap">
                        <div class="sales-price-range__track"></div>
                        <div class="sales-price-range__track-active" :style="priceTrackStyle"></div>
                        <input type="range" :min="store.priceMinBound" :max="store.priceMaxBound" step="10000" v-model.number="store.priceFrom" @input="onPriceInput">
                        <input type="range" :min="store.priceMinBound" :max="store.priceMaxBound" step="10000" v-model.number="store.priceTo" @input="onPriceInput">
                    </div>
                </div>
            </div>

            <!-- Sort Row -->
            <div class="sales-sort-row mb-3">
                <div class="sales-sort-count">{{ pluralVehicles(store.total) }}</div>
                <div class="d-flex align-items-center gap-3 flex-wrap">
                    <SalesDropdown
                        v-model="store.sort"
                        :options="sortOptions"
                        variant="sort"
                        icon="/local/templates/yugavto.sales/assets/images/sales/icon-cis-sort.svg"
                        @change="onSortChange"
                    />
                    <SalesDropdown
                        :model-value="store.perPage"
                        :options="perPageOptions"
                        variant="sort"
                        icon="/local/templates/yugavto.sales/assets/images/sales/icon-cis-perpage.svg"
                        @change="onPerPageChange"
                    />
                </div>
            </div>

            <!-- Loading -->
            <div v-if="store.loading" class="text-center py-5 text-muted">Подбираем автомобили…</div>

            <!-- Empty State -->
            <div v-else-if="!store.vehicles.length" class="text-center py-5">
                <div class="h5 fw-bold mb-2">По выбранным параметрам автомобили не найдены</div>
                <p class="text-muted mb-3">Попробуйте изменить условия поиска или сбросить фильтры.</p>
                <button type="button" class="btn sales-btn-yellow" @click="resetFilters">СБРОСИТЬ ФИЛЬТРЫ</button>
            </div>

            <!-- Cards Grid -->
            <div v-else class="row g-3">
                <div class="col-12 col-sm-6 col-lg-4 col-xl-3" v-for="car in store.vehicles" :key="car.id">
                    <div class="sales-car-card">
                        <div class="sales-car-card__img-wrap">
                            <img :src="getCarImage(car)" :alt="car.name" class="sales-car-card__img" loading="lazy">
                            <div class="sales-car-card__badge" v-if="getCarBenefit(car) > 0">
                                <div class="sales-car-card__badge-label">ВЫГОДА ДО</div>
                                <div class="sales-car-card__badge-val">{{ formatPrice(getCarBenefit(car)) }} ₽</div>
                            </div>
                        </div>

                        <div class="sales-car-card__title">{{ car.name }}</div>

                        <div class="sales-car-card__specs">
                            <template v-for="(sp, idx) in getCarSpecs(car)" :key="idx">
                                <span v-if="idx > 0" class="sales-car-card__spec-dot">•</span>
                                <span class="sales-car-card__spec-item">{{ sp }}</span>
                            </template>
                        </div>

                        <div class="sales-car-card__prices">
                            <div class="sales-car-card__old-price" v-if="getCarBenefit(car) > 0">
                                {{ formatPrice(car.price) }} ₽
                            </div>
                            <div class="sales-car-card__price">
                                <span>от </span>{{ formatPrice(car.min_price || car.price) }} ₽*
                            </div>
                        </div>

                        <div class="sales-car-card__actions">
                            <button type="button" class="btn sales-btn-credit w-100" @click="openCarModal('credit-car', car)">РАССЧИТАТЬ КРЕДИТ</button>
                            <button type="button" class="btn sales-btn-yellow w-100" @click="openCarModal('fix-car', car)">ЗАФИКСИРОВАТЬ УСЛОВИЯ</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Show More -->
            <div class="text-center mt-4" v-if="hasMoreVehicles && !store.loading">
                <button type="button" class="btn sales-btn-more" :disabled="store.loadingMore" @click="loadMore">
                    {{ store.loadingMore ? 'Загрузка…' : 'Показать ещё' }}
                </button>
            </div>
        </div>

        <!-- All Brands Modal -->
        <div v-if="showAllBrandsModal" class="sales-brands-overlay" @click.self="showAllBrandsModal = false">
            <div class="sales-brands-modal">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h4 class="fw-bold m-0">Все марки ({{ store.type === 'new' ? 'Новые' : 'С пробегом' }})</h4>
                    <button type="button" class="sales-modal-x" aria-label="Закрыть" @click="showAllBrandsModal = false">×</button>
                </div>
                <div class="sales-brands-grid">
                    <a href="#" v-for="b in store.brands" :key="b.code" class="sales-brand-item" :class="{ 'is-active': store.brand === b.code }" @click.prevent="selectBrand(b.code)">
                        <span>{{ b.name }}</span>
                        <span class="sales-brand-count">{{ b.vehicles || b.count || 0 }}</span>
                    </a>
                </div>
            </div>
        </div>
    </div>
    `,
};
