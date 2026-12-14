import { reactive } from './lib/vue.esm-browser.prod.js';

// Пометка на будущее: для возврата к схеме 3 (mobile) / 12 (PC) достаточно
// заменить defaultPerPage на (isMobile ? 3 : 12) и perPageOptions на (isMobile ? [3,6,9,12] : [12,24,36,48]).
export const SALES_CONFIG = {
    defaultPerPage: 12,
    perPageOptions: [12, 24, 36, 48],
    ymapsApiKey: '34ddb940-0941-4b80-ab80-b0aa351b6560',
    placemarkIcon: '/local/templates/yugavto.sales/assets/images/sales/icon-placemark-map.svg',
    vitrineCities: [
        { value: '', label: 'Все города' },
        { value: 'Краснодар', label: 'Краснодар' },
        { value: 'Новороссийск', label: 'Новороссийск' },
        { value: 'Майкоп', label: 'Майкоп' },
    ],
};

function generateSeed() {
    return String(Math.floor(Math.random() * 2147483647) + 1);
}

export const salesStore = reactive({
    // Состояние витрины CiS
    type: 'new', // 'new' | 'used'
    cities: [], // [] = Все города
    brand: '',
    model: '',
    priceMinBound: 0,
    priceMaxBound: 15000000,
    priceFrom: 0,
    priceTo: 15000000,
    sort: 'random',
    seed: generateSeed(),
    perPage: SALES_CONFIG.defaultPerPage,
    page: 1,

    // Данные витрины
    loading: false,
    loadingMore: false,
    vehicles: [],
    total: 0,
    allTotal: 0,
    brands: [],
    models: [],
    baseDealershipCodes: [], // Все активные коды ДЦ для текущего type (без сужения по city/brand)
    activeDealershipCodes: [], // Актуальные коды ДЦ из /filter с учётом текущих фильтров

    // Состояние блока Dealerships (Краснодар и Яблоновский раздельно)
    dealerships: [],
    dealershipsLoaded: false,
    dsBrand: '',
    dsCities: [],
    dsSalon: '',
});

export function dsCitiesToVitrineCities(dsCities) {
    const set = new Set();
    (Array.isArray(dsCities) ? dsCities : []).forEach((c) => {
        if (!c) return;
        set.add(c === 'Яблоновский' ? 'Краснодар' : c);
    });
    return Array.from(set);
}

export function vitrineCitiesToDsCities(vitrineCities) {
    const set = new Set();
    (Array.isArray(vitrineCities) ? vitrineCities : []).forEach((c) => {
        if (!c) return;
        if (c === 'Краснодар') {
            set.add('Краснодар');
            set.add('Яблоновский');
        } else {
            set.add(c);
        }
    });
    return Array.from(set);
}

export function getBrandActiveDsCities(brandCode) {
    const activeCodes = new Set(salesStore.activeDealershipCodes || []);
    const set = new Set();
    salesStore.dealerships.forEach((d) => {
        if (!d.coords_lat || !d.coords_lon || !d.city) return;
        if (activeCodes.size > 0 && !activeCodes.has(Number(d.code))) return;
        if (salesStore.type === 'new' && brandCode && d.brand_code !== brandCode) return;
        set.add(d.city);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ru'));
}

export async function loadCombinedTotal() {
    if (salesStore.allTotal > 0) return;
    try {
        const [resNew, resUsed] = await Promise.all([
            fetch('/api/v1/cis/vehicles?type=new&limit=1&no_cta=1'),
            fetch('/api/v1/cis/vehicles?type=used&limit=1&no_cta=1'),
        ]);
        const [dataNew, dataUsed] = await Promise.all([resNew.json(), resUsed.json()]);
        const countNew = Number(dataNew.totalCount ?? dataNew.total ?? 0);
        const countUsed = Number(dataUsed.totalCount ?? dataUsed.total ?? 0);
        const sum = countNew + countUsed;
        if (sum > 0) {
            salesStore.allTotal = sum;
        }
    } catch (e) {
        console.error('loadCombinedTotal error:', e);
    }
}

export async function loadDealerships() {
    if (salesStore.dealershipsLoaded) return;
    try {
        const res = await fetch('/api/v1/cis/dealerships');
        const data = await res.json();
        if (data && Array.isArray(data.items)) {
            salesStore.dealerships = data.items;
            salesStore.dealershipsLoaded = true;
        }
    } catch (e) {
        console.error('loadDealerships error:', e);
    }
}

export async function loadFilterData() {
    const isBaseQuery = salesStore.cities.length === 0 && !salesStore.brand;
    const params = new URLSearchParams();
    params.set('type', salesStore.type);
    if (salesStore.cities.length > 0) params.set('city', salesStore.cities.join(','));
    if (salesStore.brand) params.set('brand', salesStore.brand);

    try {
        const res = await fetch('/api/v1/cis/filter?' + params.toString());
        const data = await res.json();
        const dropLists = (data && data.dropLists) ? data.dropLists : data;

        if (dropLists && Array.isArray(dropLists.brands)) {
            salesStore.brands = [...dropLists.brands].sort((a, b) =>
                (a.name || '').localeCompare(b.name || '', 'ru')
            );
        } else if (Array.isArray(data.brands)) {
            salesStore.brands = [...data.brands].sort((a, b) =>
                (a.name || '').localeCompare(b.name || '', 'ru')
            );
        }

        if (dropLists && Array.isArray(dropLists.models)) {
            salesStore.models = dropLists.models;
        } else {
            salesStore.models = [];
        }

        if (dropLists && Array.isArray(dropLists.dealerships)) {
            const activeCodes = dropLists.dealerships
                .filter((d) => Number(d.vehicles || 0) > 0)
                .map((d) => Number(d.code));
            salesStore.activeDealershipCodes = activeCodes;
            if (isBaseQuery) {
                salesStore.baseDealershipCodes = activeCodes;
            }
        }

        const priceRange = (data && data.ranges && data.ranges.price) || (data && data.price) || (dropLists && dropLists.price);
        if (priceRange && priceRange.min !== undefined && priceRange.max !== undefined) {
            const isUsed = salesStore.type === 'used';
            const rawMin = Math.floor(Number(priceRange.min) || 0);
            const rawMax = Math.ceil(Number(priceRange.max) || 0);
            const minVal = isUsed ? Math.max(0, rawMin - Math.round((rawMin * 0.1) / 100) * 100) : rawMin;
            const maxVal = isUsed ? Math.max(0, rawMax - Math.round((rawMax * 0.1) / 100) * 100) : rawMax;
            if (maxVal > 0) {
                salesStore.priceMinBound = minVal;
                salesStore.priceMaxBound = maxVal;
                if (salesStore.priceFrom < minVal || salesStore.priceFrom > maxVal || salesStore.priceFrom === 0) {
                    salesStore.priceFrom = minVal;
                }
                if (salesStore.priceTo > maxVal || salesStore.priceTo < minVal || salesStore.priceTo === 15000000) {
                    salesStore.priceTo = maxVal;
                }
            }
        }
    } catch (e) {
        console.error('loadFilterData error:', e);
    }
}

export async function loadVehicles(append = false) {
    if (append) {
        salesStore.loadingMore = true;
    } else {
        salesStore.loading = true;
        salesStore.page = 1;
        if (salesStore.sort === 'random') {
            salesStore.seed = generateSeed();
        }
    }

    const params = new URLSearchParams();
    params.set('type', salesStore.type);
    params.set('perpage', String(salesStore.perPage));
    params.set('page', String(salesStore.page));
    params.set('no_cta', '1');
    params.set('sort', salesStore.sort || 'random');
    if ((salesStore.sort || 'random') === 'random') {
        params.set('seed', salesStore.seed);
    }
    if (salesStore.cities.length > 0) params.set('city', salesStore.cities.join(','));
    if (salesStore.brand) params.set('brand', salesStore.brand);
    if (salesStore.model) params.set('model', salesStore.model);
    if (salesStore.priceFrom > salesStore.priceMinBound) {
        const apiPriceFrom = salesStore.type === 'used'
            ? Math.floor(salesStore.priceFrom / 0.9)
            : salesStore.priceFrom;
        params.set('price_from', String(apiPriceFrom));
    }
    if (salesStore.priceTo > 0 && salesStore.priceTo < salesStore.priceMaxBound) {
        const apiPriceTo = salesStore.type === 'used'
            ? Math.ceil(salesStore.priceTo / 0.9)
            : salesStore.priceTo;
        params.set('price_to', String(apiPriceTo));
    }

    try {
        const res = await fetch('/api/v1/cis/vehicles?' + params.toString());
        const data = await res.json();
        const items = Array.isArray(data.items)
            ? data.items.filter((i) => !i.type || i.type === 'vehicle')
            : [];

        if (append) {
            salesStore.vehicles = [...salesStore.vehicles, ...items];
        } else {
            salesStore.vehicles = items;
        }
        const totalNum = Number(data.totalCount ?? data.total ?? (data.meta && data.meta.count) ?? 0);
        salesStore.total = totalNum;
    } catch (e) {
        console.error('loadVehicles error:', e);
    } finally {
        salesStore.loading = false;
        salesStore.loadingMore = false;
    }
}

// Синхронизация: Витрина -> Dealerships
export function syncVitrineToDealerships() {
    salesStore.dsBrand = salesStore.brand || '';
    salesStore.dsSalon = '';
    salesStore.dsCities = vitrineCitiesToDsCities(salesStore.cities);
}

// Синхронизация после выбора бренда в витрине (вызывается после loadFilterData)
export function syncVitrineBrandSelection(hadCitiesBefore) {
    salesStore.dsSalon = '';
    if (!salesStore.brand) {
        salesStore.dsBrand = '';
        salesStore.dsCities = vitrineCitiesToDsCities(salesStore.cities);
        return;
    }

    const brandDsCities = getBrandActiveDsCities(salesStore.brand);
    salesStore.dsBrand = salesStore.brand;

    if (!hadCitiesBefore) {
        // Город заранее не был выбран — отмечаем все города бренда
        salesStore.cities = dsCitiesToVitrineCities(brandDsCities);
        salesStore.dsCities = brandDsCities;
    } else {
        // Город уже был выбран — оставляем выбранные города витрины, а в ДЦ точные города активных ДЦ бренда
        salesStore.dsCities = brandDsCities.length
            ? brandDsCities
            : vitrineCitiesToDsCities(salesStore.cities);
    }
}

// Полный сброс витрины и блока ДЦ (с сохранением типа авто Новые / С пробегом)
export async function resetAllFilters() {
    salesStore.cities = [];
    salesStore.brand = '';
    salesStore.model = '';
    salesStore.priceFrom = 0;
    salesStore.priceTo = 15000000;
    salesStore.sort = 'random';
    salesStore.dsCities = [];
    salesStore.dsBrand = '';
    salesStore.dsSalon = '';
    await loadFilterData();
    await loadVehicles(false);
}

// Смена типа авто (Новые / С пробегом) из блока Dealerships
export async function switchTypeFromDealerships(newType) {
    if (salesStore.type === newType) return;
    salesStore.type = newType;
    salesStore.cities = [];
    salesStore.brand = '';
    salesStore.model = '';
    salesStore.dsCities = [];
    salesStore.dsBrand = '';
    salesStore.dsSalon = '';
    salesStore.priceFrom = 0;
    salesStore.priceTo = 15000000;
    salesStore.sort = 'random';
    await loadFilterData();
    await loadVehicles(false);
}

// Синхронизация: Dealerships -> Витрина (сброс остальных фильтров)
export async function applyDealershipFilterToVitrine(brandCode, dsCities) {
    salesStore.brand = brandCode || '';
    salesStore.cities = dsCitiesToVitrineCities(dsCities);
    salesStore.model = '';
    salesStore.priceFrom = 0;
    salesStore.priceTo = 15000000;
    await loadFilterData();
    await loadVehicles(false);
}

export function formatPrice(val) {
    const num = Math.round(Number(val) || 0);
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function pluralVehicles(n) {
    const abs = Math.abs(n) % 100;
    const n1 = abs % 10;
    if (abs > 10 && abs < 20) return `${n} автомобилей`;
    if (n1 > 1 && n1 < 5) return `${n} автомобиля`;
    if (n1 === 1) return `${n} автомобиль`;
    return `${n} автомобилей`;
}
