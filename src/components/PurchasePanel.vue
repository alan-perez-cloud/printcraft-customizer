<script setup lang="ts">
import { ref, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { PRICES, useCustomizationStore, type ProductType } from '../stores/customization'
import { useAuthStore } from '../stores/auth'
import { trackEvent } from '../analytics'

const store = useCustomizationStore()
const { alphabetSummary, keycapLabel, hasSecondary, secondaryColor, secondaryColorName, designConfig } = storeToRefs(store)
const auth = useAuthStore()

const selectedProduct = ref<ProductType>('pdf')
const status = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
const errorMessage = ref('')

// Lanzamiento solo digital (dic-2026). Para reactivar el pedido impreso, pon esto en true.
const PRINT_ENABLED = false

const allProducts: { type: ProductType; title: string; description: string }[] = [
  { type: 'pdf', title: 'Digital PDF', description: 'Download a print-ready file and print it at home.' },
  { type: 'print', title: 'Printed stickers', description: 'We ship them printed and cut, ready to stick.' },
]

const products = allProducts.filter(p => PRINT_ENABLED || p.type !== 'print')
const selectedTitle = computed(() => allProducts.find(p => p.type === selectedProduct.value)?.title ?? '')

const price = computed(() => PRICES[selectedProduct.value])

// Precio que ve el cliente (el cobro real lo fija Lemon Squeezy: €4.99).
// PRICES se envía a la API como amount, por eso no se toca aquí.
const DISPLAY_PRICES: Record<ProductType, number> = { pdf: 4.99, print: 18 }
const eur = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })
const formatPrice = (type: ProductType) => eur.format(DISPLAY_PRICES[type])
const ctaLabel = computed(() =>
  status.value === 'loading'
    ? 'Processing…'
    : `${selectedProduct.value === 'pdf' ? 'Buy PDF' : 'Order prints'} · ${formatPrice(selectedProduct.value)}`
)

// API_BASE / el header de auth son un supuesto: ajústalo si tu cliente real
// (api.ts, el shape de tu store de auth) es distinto a esto.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

async function placeOrder() {
  status.value = 'loading'
  trackEvent('begin_checkout', {
    currency: 'EUR',
    value: DISPLAY_PRICES[selectedProduct.value],
    items: [{ item_id: selectedProduct.value, item_name: selectedTitle.value, item_variant: alphabetSummary.value, price: DISPLAY_PRICES[selectedProduct.value], quantity: 1 }],
  })
  errorMessage.value = ''
  try {
    const authHeaders: Record<string, string> = auth.token ? { Authorization: `Bearer ${auth.token}` } : {}

    const designRes = await fetch(`${API_BASE}/api/v1/designs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ config: designConfig.value }),
    })
    if (!designRes.ok) throw new Error('Could not save your design')
    const design = await designRes.json()

    const orderRes = await fetch(`${API_BASE}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        design_id: design.id,
        product: selectedProduct.value,
        amount: price.value,
        guest_token: crypto.randomUUID(),
      }),
    })
    if (!orderRes.ok) throw new Error('Could not create your order')
    const order = await orderRes.json()

    if (!order.checkout_url) throw new Error('Could not start checkout')
    window.location.href = order.checkout_url
  } catch (err) {
    status.value = 'error'
    errorMessage.value = err instanceof Error ? err.message : 'Something went wrong'
  }
}
</script>

<template>
  <div class="purchase-panel">
    <div class="product-options" v-if="products.length > 1">
      <button
        v-for="p in products"
        :key="p.type"
        type="button"
        class="product-option"
        :class="{ active: selectedProduct === p.type }"
        :aria-pressed="selectedProduct === p.type"
        @click="selectedProduct = p.type"
      >
        <span class="option-title">{{ p.title }}</span>
        <span class="option-price">{{ formatPrice(p.type) }}</span>
      </button>
    </div>

    <div class="product-row">
      <span class="product-name">{{ selectedTitle }}</span>
      <span class="product-price">{{ formatPrice(selectedProduct) }}</span>
    </div>

    <div class="summary">
      <span class="notranslate" translate="no">{{ alphabetSummary }}</span>
      <span>{{ keycapLabel }} keys</span>
      <span class="color-line" v-if="hasSecondary">
        <span class="swatch" :style="{ background: secondaryColor }" aria-hidden="true"></span>
        {{ secondaryColorName }}
      </span>
    </div>

    <button type="button" class="buy-btn" :disabled="status === 'loading'" @click="placeOrder">
      {{ ctaLabel }}
    </button>
    <span class="fine-print">Secure checkout · Download link sent by email</span>

    <p class="status-note" role="alert" v-if="status === 'error'">
      {{ errorMessage }}. Please try again.
    </p>
  </div>
</template>

<style scoped>
.purchase-panel {
  background: var(--accent);
  color: var(--accent-fg);
  border-radius: var(--r-card);
  padding: var(--card-pad);
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* Solo visible si PRINT_ENABLED = true (hay más de un producto). */
.product-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.product-option {
  border: 1px solid rgba(241, 245, 236, 0.3);
  border-radius: var(--r-input);
  padding: 10px 12px;
  background: transparent;
  color: var(--accent-fg);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  text-align: left;
}

.product-option.active {
  border: 2px solid var(--accent-fg);
  padding: 9px 11px;
}

.option-title { font-size: 13px; font-weight: 600; }
.option-price { font-size: 12px; color: var(--accent-muted); }

.product-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

.product-name {
  font-size: 15px;
  color: var(--accent-muted);
}

/* Sora, no Syne: en Syne los números se ven estirados. */
.product-price {
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 24px;
  letter-spacing: -0.3px;
}

.summary {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 14px;
  color: var(--accent-muted);
}

.color-line {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.swatch {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  box-shadow: 0 0 0 1px rgba(241, 245, 236, 0.45);
  flex-shrink: 0;
}

.buy-btn {
  white-space: nowrap;
  border: 0;
  border-radius: var(--r-pill);
  padding: 18px;
  font-size: 17px;
  font-weight: 600;
  background: var(--accent-fg);
  color: var(--accent);
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s;
}

.buy-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.18);
}

.buy-btn:disabled {
  opacity: 0.7;
  cursor: progress;
}

.fine-print {
  font-size: 12px;
  color: var(--accent-faint);
  text-align: center;
}

.status-note {
  margin: 0;
  font-size: 13px;
  color: #ffd2c4;
  text-align: center;
}

@media (max-width: 600px) {
  .buy-btn { font-size: 16px; }
}
</style>
