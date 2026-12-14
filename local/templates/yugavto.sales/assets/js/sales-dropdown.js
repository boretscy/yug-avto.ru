import { computed, onBeforeUnmount, onMounted, ref } from './lib/vue.esm-browser.prod.js';

export const SalesDropdown = {
    props: {
        modelValue: { type: [String, Number, Array], default: '' },
        options: { type: Array, default: () => [] },
        placeholder: { type: String, default: '' },
        title: { type: String, default: '' },
        disabled: { type: Boolean, default: false },
        variant: { type: String, default: 'filter' }, // 'filter' | 'sort'
        icon: { type: String, default: '' },
        multiple: { type: Boolean, default: false },
        allowDeselect: { type: Boolean, default: true },
    },
    emits: ['update:modelValue', 'change'],
    setup(props, { emit }) {
        const isOpen = ref(false);
        const rootEl = ref(null);

        function isSelected(optVal) {
            if (props.multiple) {
                const arr = Array.isArray(props.modelValue) ? props.modelValue : [];
                if (optVal === '') return arr.length === 0;
                return arr.map(String).includes(String(optVal));
            }
            return String(optVal) === String(props.modelValue);
        }

        const currentLabel = computed(() => {
            if (props.multiple) {
                const arr = Array.isArray(props.modelValue) ? props.modelValue.map(String) : [];
                if (arr.length === 0) {
                    const emptyOpt = props.options.find((o) => o.value === '');
                    return emptyOpt ? emptyOpt.label : props.placeholder;
                }
                const labels = props.options
                    .filter((o) => o.value !== '' && arr.includes(String(o.value)))
                    .map((o) => o.label);
                return labels.length ? labels.join(', ') : props.placeholder;
            }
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
            if (props.multiple) {
                if (val === '') {
                    emit('update:modelValue', []);
                    emit('change', []);
                    isOpen.value = false;
                    return;
                }
                const current = Array.isArray(props.modelValue) ? [...props.modelValue] : [];
                const idx = current.findIndex((item) => String(item) === String(val));
                if (idx >= 0) {
                    current.splice(idx, 1);
                } else {
                    current.push(val);
                }
                emit('update:modelValue', current);
                emit('change', current);
                return;
            }

            if (
                props.allowDeselect &&
                props.variant !== 'sort' &&
                val !== '' &&
                String(val) === String(props.modelValue)
            ) {
                emit('update:modelValue', '');
                emit('change', '');
                isOpen.value = false;
                return;
            }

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

        return { isOpen, rootEl, currentLabel, isSelected, toggle, close, selectOption };
    },
    template: `
    <div ref="rootEl" class="sales-dd" :class="[variant === 'sort' ? 'sales-dd--sort' : 'sales-dd--filter', { 'is-open': isOpen, 'is-disabled': disabled }]">
        <button type="button" class="sales-dd__trigger" :disabled="disabled" @click="toggle">
            <span v-if="icon" class="sales-dd__icon-wrap">
                <img :src="icon" alt="" width="16" height="16">
            </span>
            <span class="sales-dd__label">{{ currentLabel }}</span>
            <span v-if="variant !== 'sort'" class="sales-dd__arrow"></span>
        </button>

        <div v-if="isOpen" class="sales-dd__menu">
            <div class="sales-dd__list">
                <button
                    type="button"
                    v-for="opt in options"
                    :key="String(opt.value)"
                    class="sales-dd__item"
                    :class="{ 'is-selected': isSelected(opt.value) }"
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
