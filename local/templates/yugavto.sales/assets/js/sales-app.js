import { createApp } from './lib/vue.esm-browser.prod.js';
import { loadCombinedTotal, loadDealerships, loadFilterData, loadVehicles } from './sales-store.js?v=20261214-5';
import { SalesCisApp } from './sales-cis.js?v=20261214-5';
import { SalesDealershipsApp } from './sales-dealerships.js?v=20261214-5';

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
        loadCombinedTotal(),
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
