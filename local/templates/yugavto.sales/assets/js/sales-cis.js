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

export const SalesCisApp = {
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

        async function onPerPageChange() {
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
                parts.push(formatPrice(car.mileage) + ' км');
            }
            if (car.body && car.body.name) parts.push(car.body.name);
            else if (typeof car.body === 'string' && car.body) parts.push(car.body);

            if (car.transmission && car.transmission.name) parts.push(car.transmission.name);
            else if (typeof car.transmission === 'string' && car.transmission) parts.push(car.transmission);

            if (car.drive && car.drive.name) parts.push(car.drive.name);
            else if (typeof car.drive === 'string' && car.drive) parts.push(car.drive);

            const engParts = [];
            if (car.volume) engParts.push((Number(car.volume) / 1000).toFixed(1).replace('.', ',') + ' л');
            if (car.power) engParts.push(car.power + ' л.с.');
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
            sortOptions,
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
        <div class="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 mb-3">
            <h2 class="sales-block-title">Распродажа более {{ roundedTotal }} автомобилей</h2>
            <div class="sales-type-switch">
                <button type="button" class="sales-type-switch__btn" :class="{ 'is-active': store.type === 'new' }" @click="switchType('new')">НОВЫЕ</button>
                <button type="button" class="sales-type-switch__btn" :class="{ 'is-active': store.type === 'used' }" @click="switchType('used')">С ПРОБЕГОМ</button>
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
            <h3 class="h4 fw-bold mb-3">Выберите автомобиль по акции</h3>

            <!-- Filters -->
            <div class="sales-filter-grid mb-3">
                <select class="form-select sales-select" v-model="store.city" @change="onCityChange">
                    <option v-for="c in config.vitrineCities" :key="c.value" :value="c.value">{{ c.label }}</option>
                </select>

                <select class="form-select sales-select" :value="store.type" @change="switchType($event.target.value)">
                    <option value="new">Новые автомобили</option>
                    <option value="used">Автомобили с пробегом</option>
                </select>

                <select class="form-select sales-select" v-model="store.brand" @change="onBrandSelectChange">
                    <option value="">Марка (Все)</option>
                    <option v-for="b in store.brands" :key="b.code" :value="b.code">{{ b.name }}</option>
                </select>

                <select class="form-select sales-select" v-model="store.model" @change="onModelChange" :disabled="!store.models.length">
                    <option value="">Модель (Все)</option>
                    <option v-for="m in store.models" :key="m.code" :value="m.code">{{ m.name }}</option>
                </select>

                <div class="sales-price-range">
                    <div class="sales-price-range__labels">
                        <span>Цена от</span>
                        <span>до ₽</span>
                    </div>
                    <div class="sales-price-range__values">
                        <span>{{ formatPrice(store.priceFrom) }}</span>
                        <span>{{ formatPrice(store.priceTo) }}</span>
                    </div>
                    <div class="sales-price-range__sliders">
                        <input type="range" :min="store.priceMinBound" :max="store.priceMaxBound" step="10000" v-model.number="store.priceFrom" @input="onPriceInput">
                        <input type="range" :min="store.priceMinBound" :max="store.priceMaxBound" step="10000" v-model.number="store.priceTo" @input="onPriceInput">
                    </div>
                </div>
            </div>

            <!-- Sort Row -->
            <div class="sales-sort-row mb-3">
                <div>{{ pluralVehicles(store.total) }}</div>
                <div class="d-flex align-items-center gap-3 flex-wrap">
                    <label class="d-inline-flex align-items-center gap-1 mb-0">
                        <span>⇅</span>
                        <select class="sales-sort-select" v-model="store.sort" @change="onSortChange">
                            <option v-for="opt in sortOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                        </select>
                    </label>
                    <label class="d-inline-flex align-items-center gap-1 mb-0">
                        <span>⊞</span>
                        <select class="sales-sort-select" v-model.number="store.perPage" @change="onPerPageChange">
                            <option v-for="n in config.perPageOptions" :key="n" :value="n">Показывать по {{ n }}</option>
                        </select>
                    </label>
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
                                <span>{{ sp }}</span>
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

        <!-- All Brands Modal (Vue overlay) -->
        <div v-if="showAllBrandsModal" class="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3" style="background: rgba(0,0,0,0.55); z-index: 1050;" @click.self="showAllBrandsModal = false">
            <div class="bg-white rounded-4 p-4 w-100" style="max-width: 820px; max-height: 85vh; overflow-y: auto;">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h4 class="fw-bold m-0">Все марки ({{ store.type === 'new' ? 'Новые' : 'С пробегом' }})</h4>
                    <button type="button" class="btn-close" aria-label="Закрыть" @click="showAllBrandsModal = false"></button>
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
