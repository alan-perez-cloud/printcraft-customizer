<script setup lang="ts">
import { onMounted } from 'vue'
import AuthStatus from './components/AuthStatus.vue'
import KeyboardPreview from './components/KeyboardPreview.vue'
import AlphabetControls from './components/AlphabetControls.vue'
import PurchasePanel from './components/PurchasePanel.vue'
import { useAuthStore } from './stores/auth'

const auth = useAuthStore()
onMounted(() => auth.autoLoginDev())
</script>

<template>
  <div class="app-shell">
    <div class="floating-logo"><!-- logo --></div>
    <div class="floating-auth"><AuthStatus /></div>

    <header class="site-header">
      <a href="/" class="wordmark">LePrintCraft</a>
      <div class="trust">
        <span class="trust-item">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5z" /><path d="M15 3v4h4" /><rect x="8" y="10" width="3.2" height="3.2" rx=".6" /><rect x="12.8" y="10" width="3.2" height="3.2" rx=".6" /><rect x="8" y="14.8" width="3.2" height="3.2" rx=".6" /><path d="M12.8 18v-3.2H16" /></svg>
          Instant PDF
        </span>
        <span class="trust-item">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          Secure checkout
        </span>
      </div>
    </header>

    <main class="builder">
      <div class="page-heading">
        <span class="kicker">Customize</span>
        <h1 class="title">Design your keyboard</h1>
      </div>

      <div class="workspace">
        <KeyboardPreview class="stage" />
        <aside class="sidebar">
          <AlphabetControls />
          <PurchasePanel />
        </aside>
      </div>
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  min-height: 100vh;
}

.floating-logo {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 10;
}

.floating-auth {
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 10;
}

/* Header: wordmark + señales de confianza en la misma fila; en móvil
   las señales pasan debajo (flex-wrap). */
.site-header {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 22px var(--page-pad);
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  align-items: center;
  justify-content: space-between;
}

.wordmark {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 20px;
  color: var(--ink);
  text-decoration: none;
}

.trust {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  font-size: 13px;
  color: var(--muted);
}

.trust-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.trust-item svg {
  color: var(--accent);
  flex-shrink: 0;
}

.builder {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 8px var(--page-pad) 64px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.page-heading {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.kicker {
  font-size: 12px;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: var(--muted);
}

.title {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 40px;
  letter-spacing: -1px;
  line-height: 1.05;
}

/* Escritorio: escenario ancho a la izquierda, opciones + pedido a la
   derecha (mín. 340px). Cuando no caben, flex-wrap los apila (móvil). */
.workspace {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  align-items: flex-start;
}

.stage {
  flex: 999 1 560px;
  min-width: 0;
}

.sidebar {
  flex: 1 1 340px;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
