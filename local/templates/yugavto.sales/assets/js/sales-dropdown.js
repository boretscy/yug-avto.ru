import { computed, onBeforeUnmount, onMounted, ref } from './lib/vue.esm-browser.prod.js';

export const SalesDropdown = {
    props: {
        modelValue: { type: [String, Number], default: '' },
        options: { type: Array, default: () => [] },
        placeholder: { type: String, default: '' },
        title: { type: String, default: '' },
        disabled: { type: Boolean, default: false },
        variant: { type: String, default: 'filter' }, // 'filter' | 'sort'
        icon: { type: String, default: '' },
    },
    emits: ['update:modelValue', 'change'],
    setup(props, { emit }) {
        const isOpen = ref(false);
        const rootEl = ref(null);

        const currentLabel = computed(() => {
            const found = props.options.find((o) => String(o.value) === String(props.modelValue));
            return found ? found.label : props.placeholder;
        });

        function toggle() {
            if (props.disabled) return;
            isOpen.value = !isOpen.value;
        }

        function close() {
            isOpen.value = false;
        }

        function selectOption(val) {
            emit('update:modelValue', val);
            emit('change', val);
            isOpen.value = false;
        }

        function onDocClick(e) {
            if (rootEl.value && !rootEl.value.contains(e.target)) {
                isOpen.value = false;
            }
        }

        onMounted(() => document.addEventListener('click', onDocClick));
        onBeforeUnmount(() => document.removeEventListener('click', onDocClick));

        return { isOpen, rootEl, currentLabel, toggle, close, selectOption };
    },
    template: `
    <div ref="rootEl" class="sales-dd" :class="[variant === 'sort' ? 'sales-dd--sort' : 'sales-dd--filter', { 'is-open': isOpen, 'is-disabled': disabled }]">
        <button type="button" class="sales-dd__trigger" :disabled="disabled" @click="toggle">
            <span v-if="icon" class="sales-dd__icon-wrap">
                <img :src="icon" alt="" width="16" height="16">
            </span>
            <span class="sales-dd__label">{{ currentLabel }}</span>
            <span v-if="variant !== 'sort'" class="sales-dd__arrow">▾</span>
        </button>

        <div v-if="isOpen" class="sales-dd__menu">
            <div v-if="variant !== 'sort'" class="sales-dd__header">
                <span class="sales-dd__title">{{ title || placeholder }}</span>
                <button type="button" class="sales-dd__close" aria-label="Закрыть" @click.stop="close">×</button>
            </div>
            <div class="sales-dd__list">
                <button
                    type="button"
                    v-for="opt in options"
                    :key="String(opt.value)"
                    class="sales-dd__item"
                    :class="{ 'is-selected': String(opt.value) === String(modelValue) }"
                    @click="selectOption(opt.value)"
                >
                    <span v-if="variant !== 'sort'" class="sales-dd__check"></span>
                    <span class="sales-dd__item-text">{{ opt.label }}</span>
                </button>
            </div>
        </div>
    </div>
    `,
};
