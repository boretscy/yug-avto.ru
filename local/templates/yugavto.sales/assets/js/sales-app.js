import { createApp } from './lib/vue.esm-browser.prod.js';
import { loadDealerships, loadFilterData, loadVehicles } from './sales-store.js';
import { SalesCisApp } from './sales-cis.js?v=20261213-4';
import { SalesDealershipsApp } from './sales-dealerships.js?v=20261213-4';

async function bootstrapSalesApps() {
    const cisEl = document.getElementById('sales-cis-app');
    if (cisEl) {
        createApp(SalesCisApp).mount(cisEl);
    }

    const dsEl = document.getElementById('sales-dealerships-app');
    if (dsEl) {
        createApp(SalesDealershipsApp).mount(dsEl);
    }

    await Promise.all([
        loadFilterData(),
        loadVehicles(false),
        loadDealerships(),
    ]);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrapSalesApps);
} else {
    bootstrapSalesApps();
}
