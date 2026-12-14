import { computed, ref } from './lib/vue.esm-browser.prod.js';
import {
    SALES_CONFIG,
    salesStore,
    loadFilterData,
    loadVehicles,
    syncVitrineToDealerships,
    syncVitrineBrandSelection,
    resetAllFilters,
    formatPrice,
    pluralVehicles,
} from './sales-store.js?v=20261214-7';
import { SalesDropdown } from './sales-dropdown.js?v=20261214-5';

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
            salesStore.cities = [];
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
            salesStore.model = '';
            salesStore.priceFrom = 0;
            salesStore.priceTo = 15000000;
            await loadFilterData();
            if (salesStore.brand && !salesStore.brands.some((b) => b.code === salesStore.brand)) {
                salesStore.brand = '';
                await loadFilterData();
            }
            if (salesStore.brand) {
                syncVitrineBrandSelection(salesStore.cities.length > 0);
            } else {
                syncVitrineToDealerships();
            }
            await loadVehicles(false);
        }

        async function selectBrand(brandCode) {
            const hadCitiesBefore = salesStore.cities.length > 0;
            salesStore.brand = salesStore.brand === brandCode ? '' : brandCode;
            salesStore.model = '';
            salesStore.priceFrom = 0;
            salesStore.priceTo = 15000000;
            showAllBrandsModal.value = false;
            await loadFilterData();
            syncVitrineBrandSelection(hadCitiesBefore);
            await loadVehicles(false);
        }

        async function onBrandSelectChange() {
            const hadCitiesBefore = salesStore.cities.length > 0;
            salesStore.model = '';
            salesStore.priceFrom = 0;
            salesStore.priceTo = 15000000;
            await loadFilterData();
            syncVitrineBrandSelection(hadCitiesBefore);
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
            await resetAllFilters();
        }

        function getCarImage(car) {
            if (Array.isArray(car.images) && car.images.length > 0) {
                return car.images[0].preview || car.images[0].detail || '';
            }
            return car.model_image || '';
        }

        const USED_BADGE_DISCLAIMER = 'Данная выгода действительна в случае приобретения автомобиля клиентом при условии использования специальных программ автосалона, а именно:';
        const USED_PRICE_DISCLAIMER = 'Данная цена действительна в случае приобретения автомобиля клиентом при условии использования специальных программ автосалона, а именно:';
        const USED_DISCOUNT_LABELS = [
            'Трейд-ин',
            'Кредит (Оценивайте свои финансовые возможности и риски)',
        ];

        function isUsedCar(car) {
            return salesStore.type === 'used' || (car && car.entity === 'used');
        }

        function getCarBenefit(car) {
            const price = Number(car.price) || 0;
            const minPrice = Number(car.min_price) || 0;
            if (price > minPrice && minPrice > 0) {
                return price - minPrice;
            }
            if (isUsedCar(car) && price > 0) {
                return Math.round((price * 0.1) / 100) * 100;
            }
            return 0;
        }

        function getCarMinPrice(car) {
            const price = Number(car.price) || 0;
            const benefit = getCarBenefit(car);
            if (benefit > 0 && price > benefit) {
                return price - benefit;
            }
            return Number(car.min_price) || price;
        }

        function getCarDiscountLabels(car) {
            if (isUsedCar(car)) {
                return USED_DISCOUNT_LABELS;
            }
            if (Array.isArray(car.discounts) && car.discounts.length) {
                return car.discounts.map((d) => {
                    const name = String(d && d.name ? d.name : '').trim();
                    if (/кредит/i.test(name) && !/финансовые возможности/i.test(name)) {
                        return name + ' (Оценивайте свои финансовые возможности и риски)';
                    }
                    return name;
                }).filter(Boolean);
            }
            return [
                'Кредит (Оценивайте свои финансовые возможности и риски)',
                'Трейд-ин',
            ];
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
                    price: formatPrice(getCarMinPrice(car)) + ' ₽',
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
            isUsedCar,
            getCarBenefit,
            getCarMinPrice,
            getCarDiscountLabels,
            usedBadgeDisclaimer: USED_BADGE_DISCLAIMER,
            usedPriceDisclaimer: USED_PRICE_DISCLAIMER,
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
                <a href="#" v-if="store.brand" class="sales-brand-item sales-brand-item--reset" @click.prevent="resetFilters">
                    <span>Сбросить выбор</span>
                    <span class="sales-brand-reset-icon" aria-hidden="true">×</span>
                </a>
                <a href="#" v-if="hasMoreBrands" class="sales-brand-item fw-bold" @click.prevent="showAllBrandsModal = true">
                    <span>Все марки</span>
                    <span class="sales-dd__arrow"></span>
                </a>
            </div>
        </div>

        <!-- Catalog Box -->
        <div class="sales-catalog-box">
            <h3 class="sales-catalog-title mb-3">Выберите автомобиль по акции</h3>

            <!-- Filters -->
            <div class="sales-filter-grid mb-3">
                <SalesDropdown
                    v-model="store.cities"
                    :options="config.vitrineCities"
                    :multiple="true"
                    placeholder="Все города"
                    title="Город"
                    @change="onCityChange"
                />

                <SalesDropdown
                    :model-value="store.type"
                    :options="typeOptions"
                    :allow-deselect="false"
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
                        icon="/local/templates/yugavto.sales/assets/images/sales/icon-cis-sort.svg?v=2"
                        @change="onSortChange"
                    />
                    <SalesDropdown
                        :model-value="store.perPage"
                        :options="perPageOptions"
                        variant="sort"
                        icon="/local/templates/yugavto.sales/assets/images/sales/icon-cis-perpage.svg?v=2"
                        @change="onPerPageChange"
                    />
                </div>
            </div>

            <!-- Loading -->
            <div v-if="store.loading && !store.vehicles.length" class="text-center py-5 text-muted">Подбираем автомобили…</div>

            <!-- Empty State -->
            <div v-else-if="!store.vehicles.length" class="text-center py-5">
                <div class="h5 fw-bold mb-2">По выбранным параметрам автомобили не найдены</div>
                <p class="text-muted mb-3">Попробуйте изменить условия поиска или сбросить фильтры.</p>
                <button type="button" class="btn sales-btn-yellow" @click="resetFilters">СБРОСИТЬ ФИЛЬТРЫ</button>
            </div>

            <!-- Cards Grid -->
            <div v-else class="row g-3 sales-cards-grid" :class="{ 'is-loading': store.loading }">
                <div class="col-12 col-sm-6 col-lg-4 col-xl-3" v-for="car in store.vehicles" :key="car.id">
                    <div class="sales-car-card">
                        <div class="sales-car-card__img-wrap">
                            <img :src="getCarImage(car)" :alt="car.name" class="sales-car-card__img" loading="lazy">
                            <div class="sales-car-card__badge" v-if="getCarBenefit(car) > 0">
                                <div class="sales-car-card__badge-label">ВЫГОДА ДО</div>
                                <div class="sales-car-card__badge-val">
                                    {{ formatPrice(getCarBenefit(car)) }} ₽
                                    <span class="sales-badge-hint" tabindex="0" aria-label="Условия выгоды">
                                        <svg width="13" height="13" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" class="sales-badge-hint__icon">
                                            <path d="M6 0C4.81331 0 3.65328 0.351894 2.66658 1.01118C1.67989 1.67047 0.910851 2.60754 0.456726 3.7039C0.00259972 4.80026 -0.11622 6.00666 0.115291 7.17054C0.346802 8.33443 0.918247 9.40353 1.75736 10.2426C2.59648 11.0818 3.66558 11.6532 4.82946 11.8847C5.99335 12.1162 7.19975 11.9974 8.2961 11.5433C9.39246 11.0892 10.3295 10.3201 10.9888 9.33342C11.6481 8.34673 12 7.18669 12 6C11.9983 4.40923 11.3656 2.88411 10.2407 1.75926C9.1159 0.634414 7.59077 0.00172054 6 0V0ZM6 10C5.90111 10 5.80444 9.97068 5.72222 9.91574C5.63999 9.8608 5.57591 9.78271 5.53806 9.69134C5.50022 9.59998 5.49032 9.49945 5.50961 9.40246C5.5289 9.30546 5.57652 9.21637 5.64645 9.14645C5.71638 9.07652 5.80547 9.0289 5.90246 9.00961C5.99945 8.99032 6.09998 9.00022 6.19134 9.03806C6.28271 9.0759 6.3608 9.13999 6.41574 9.22222C6.47068 9.30444 6.5 9.40111 6.5 9.5C6.5 9.63261 6.44732 9.75979 6.35356 9.85355C6.25979 9.94732 6.13261 10 6 10ZM6.965 6.253C6.81745 6.34526 6.69679 6.47474 6.61516 6.62843C6.53354 6.78212 6.49382 6.95459 6.5 7.1285V7.5C6.5 7.63261 6.44732 7.75979 6.35356 7.85355C6.25979 7.94732 6.13261 8 6 8C5.86739 8 5.74022 7.94732 5.64645 7.85355C5.55268 7.75979 5.5 7.63261 5.5 7.5V7.1285C5.49262 6.77571 5.57979 6.42738 5.75247 6.11965C5.92515 5.81192 6.17704 5.55602 6.482 5.3785C6.66674 5.27675 6.81458 5.1192 6.90438 4.92837C6.99418 4.73754 7.02135 4.5232 6.982 4.316C6.94304 4.1186 6.84612 3.9373 6.70363 3.79524C6.56113 3.65319 6.37952 3.55684 6.182 3.5185C6.03786 3.49182 5.88962 3.49716 5.74777 3.53413C5.60592 3.57111 5.47394 3.63881 5.36116 3.73246C5.24839 3.8261 5.15758 3.9434 5.09517 4.07604C5.03275 4.20868 5.00027 4.35341 5 4.5C5 4.63261 4.94732 4.75979 4.85356 4.85355C4.75979 4.94732 4.63261 5 4.5 5C4.36739 5 4.24022 4.94732 4.14645 4.85355C4.05268 4.75979 4 4.63261 4 4.5C4.00013 4.14725 4.09355 3.80081 4.27078 3.49583C4.44801 3.19084 4.70276 2.93815 5.00918 2.76339C5.31559 2.58864 5.66278 2.49803 6.01551 2.50077C6.36825 2.5035 6.71399 2.59948 7.01766 2.77897C7.32133 2.95846 7.57212 3.21507 7.7446 3.52277C7.91709 3.83047 8.00512 4.17832 7.99977 4.53102C7.99443 4.88373 7.89589 5.22875 7.71416 5.53108C7.53243 5.83341 7.27397 6.0823 6.965 6.2525V6.253Z" fill="#FFFFFF"/>
                                        </svg>
                                        <span class="sales-badge-hint__popup">
                                            {{ isUsedCar(car) ? usedBadgeDisclaimer : 'Данная выгода действительна в случае приобретения автомобиля клиентом при условии использования специальных программ Производителя и/или ДЦ, а именно:' }}
                                            <ul class="sales-price-hint__list">
                                                <li v-for="(label, dIdx) in getCarDiscountLabels(car)" :key="dIdx">{{ label }}</li>
                                            </ul>
                                        </span>
                                    </span>
                                </div>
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
                                <span>от </span>{{ formatPrice(getCarMinPrice(car)) }} ₽
                                <span v-if="getCarBenefit(car) > 0" class="sales-price-hint" tabindex="0" aria-label="Условия выгоды">
                                    <svg width="14" height="14" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" class="sales-price-hint__icon">
                                        <path d="M6 0C4.81331 0 3.65328 0.351894 2.66658 1.01118C1.67989 1.67047 0.910851 2.60754 0.456726 3.7039C0.00259972 4.80026 -0.11622 6.00666 0.115291 7.17054C0.346802 8.33443 0.918247 9.40353 1.75736 10.2426C2.59648 11.0818 3.66558 11.6532 4.82946 11.8847C5.99335 12.1162 7.19975 11.9974 8.2961 11.5433C9.39246 11.0892 10.3295 10.3201 10.9888 9.33342C11.6481 8.34673 12 7.18669 12 6C11.9983 4.40923 11.3656 2.88411 10.2407 1.75926C9.1159 0.634414 7.59077 0.00172054 6 0V0ZM6 10C5.90111 10 5.80444 9.97068 5.72222 9.91574C5.63999 9.8608 5.57591 9.78271 5.53806 9.69134C5.50022 9.59998 5.49032 9.49945 5.50961 9.40246C5.5289 9.30546 5.57652 9.21637 5.64645 9.14645C5.71638 9.07652 5.80547 9.0289 5.90246 9.00961C5.99945 8.99032 6.09998 9.00022 6.19134 9.03806C6.28271 9.0759 6.3608 9.13999 6.41574 9.22222C6.47068 9.30444 6.5 9.40111 6.5 9.5C6.5 9.63261 6.44732 9.75979 6.35356 9.85355C6.25979 9.94732 6.13261 10 6 10ZM6.965 6.253C6.81745 6.34526 6.69679 6.47474 6.61516 6.62843C6.53354 6.78212 6.49382 6.95459 6.5 7.1285V7.5C6.5 7.63261 6.44732 7.75979 6.35356 7.85355C6.25979 7.94732 6.13261 8 6 8C5.86739 8 5.74022 7.94732 5.64645 7.85355C5.55268 7.75979 5.5 7.63261 5.5 7.5V7.1285C5.49262 6.77571 5.57979 6.42738 5.75247 6.11965C5.92515 5.81192 6.17704 5.55602 6.482 5.3785C6.66674 5.27675 6.81458 5.1192 6.90438 4.92837C6.99418 4.73754 7.02135 4.5232 6.982 4.316C6.94304 4.1186 6.84612 3.9373 6.70363 3.79524C6.56113 3.65319 6.37952 3.55684 6.182 3.5185C6.03786 3.49182 5.88962 3.49716 5.74777 3.53413C5.60592 3.57111 5.47394 3.63881 5.36116 3.73246C5.24839 3.8261 5.15758 3.9434 5.09517 4.07604C5.03275 4.20868 5.00027 4.35341 5 4.5C5 4.63261 4.94732 4.75979 4.85356 4.85355C4.75979 4.94732 4.63261 5 4.5 5C4.36739 5 4.24022 4.94732 4.14645 4.85355C4.05268 4.75979 4 4.63261 4 4.5C4.00013 4.14725 4.09355 3.80081 4.27078 3.49583C4.44801 3.19084 4.70276 2.93815 5.00918 2.76339C5.31559 2.58864 5.66278 2.49803 6.01551 2.50077C6.36825 2.5035 6.71399 2.59948 7.01766 2.77897C7.32133 2.95846 7.57212 3.21507 7.7446 3.52277C7.91709 3.83047 8.00512 4.17832 7.99977 4.53102C7.99443 4.88373 7.89589 5.22875 7.71416 5.53108C7.53243 5.83341 7.27397 6.0823 6.965 6.2525V6.253Z" fill="#535F6C"/>
                                    </svg>
                                    <span class="sales-price-hint__popup">
                                        {{ isUsedCar(car) ? usedPriceDisclaimer : 'Данная цена действительна в случае приобретения автомобиля клиентом при условии использования специальных программ Производителя и/или ДЦ, а именно:' }}
                                        <ul class="sales-price-hint__list">
                                            <li v-for="(label, dIdx) in getCarDiscountLabels(car)" :key="dIdx">{{ label }}</li>
                                        </ul>
                                    </span>
                                </span>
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
