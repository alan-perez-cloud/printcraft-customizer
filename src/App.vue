<script setup lang="ts">
import { onMounted } from 'vue'
import KeyboardPreview from './components/KeyboardPreview.vue'
import AlphabetControls from './components/AlphabetControls.vue'
import PurchasePanel from './components/PurchasePanel.vue'
import { useAuthStore } from './stores/auth'

const auth = useAuthStore()
const year = new Date().getFullYear()
onMounted(() => auth.autoLoginDev())
</script>

<template>
  <div class="app-shell">
    <!-- Marca de agua decorativa: glifos de varios alfabetos detrás de la parte baja. -->
    <div class="watermark notranslate" translate="no" aria-hidden="true">
      <span style="margin-left: -40px">ㅂㅈ Ёё Aa Çç 日月 Ää あア Ωω</span>
      <span style="margin-left: -80px">Ññ Éé 日月 Ωω あい Жж Aa Ää</span>
      <span>Aa Жж あい 한글 Ää Éé Ññ Жж</span>
      <span style="margin-left: -160px">Ωω 日月 Ёё SSß Çç ㅂㅈ あア</span>
      <span>Aa Жж あい 한글 Ää Éé Ññ Жж</span>
    </div>

    <div class="floating-logo"><!-- logo --></div>

    <header class="site-header">
      <div class="header-inner">
        <a href="/" class="wordmark notranslate" translate="no">LePrintCraft</a>
        <div class="trust">
          <span class="trust-item">
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h10l4 4v14H5z" /><path d="M15 3v4h4" /><rect x="8" y="10" width="3.2" height="3.2" rx=".6" /><rect x="12.8" y="10" width="3.2" height="3.2" rx=".6" /><rect x="8" y="14.8" width="3.2" height="3.2" rx=".6" /><path d="M12.8 18v-3.2H16" /></svg>
            Instant PDF
          </span>
          <span class="trust-item">
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            Secure checkout
          </span>
          <!-- AuthStatus oculto: el login no entra en el lanzamiento. -->
        </div>
      </div>
    </header>

    <main class="builder">
      <div class="page-heading">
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

    <footer class="site-footer">
      <a class="credit" href="https://alan-perez-cloud.github.io/portfolio/" target="_blank" rel="noopener">Built by <b>DrioCloud</b> <span class="arr" aria-hidden="true">↗</span></a>
      <span class="copyright">LePrintCraft © {{ year }}</span>
      <span></span>
    </footer>
  </div>
</template>

<style scoped>
.app-shell {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.watermark {
  position: absolute;
  left: -40px;
  right: -40px;
  bottom: 40px;
  height: 900px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 6px;
  pointer-events: none;
  z-index: 0;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 96px;
  line-height: 1;
  letter-spacing: 18px;
  white-space: nowrap;
  color: var(--watermark);
  user-select: none;
}

.floating-logo {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 10;
}

/* Header: barra a todo el ancho con línea inferior de borde a borde.
   Dentro, wordmark + señales de confianza alineados al ancho de la página;
   en móvil las señales pasan debajo (flex-wrap). */
.site-header {
  position: relative;
  z-index: 1;
  width: 100%;
  padding: 16px 0;
  border-bottom: 1px solid rgba(63, 74, 52, 0.18);
}

.header-inner {
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 0 var(--page-pad);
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
  align-items: center;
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
  position: relative;
  z-index: 1;
  flex: 1 0 auto;
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  /* arriba: espacio header→título (48px escritorio; tablet/celular abajo) */
  padding: 48px var(--page-pad) 64px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.page-heading {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.title {
  margin: 0;
  font-family: var(--font-title);
  font-weight: 600;
  /* 46px escritorio · 40px tablet (601–1024) · 34px celular (≤600) */
  font-size: 46px;
  letter-spacing: -0.02em;
  overflow-wrap: break-word;
  line-height: 1.05;
}

/* Tablet: título y espacio header→título */
@media (max-width: 1024px) {
  .builder { padding-top: 44px; }
  .title { font-size: 40px; }
}

/* Celular */
@media (max-width: 600px) {
  .builder { padding-top: 32px; }
  .title { font-size: 34px; }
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

/* Footer: 3 columnas en escritorio; en móvil, apilado y centrado. */
.site-footer {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: var(--page-max);
  margin: 0 auto;
  padding: 18px var(--page-pad) 22px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: center;
  font-size: 11px;
}

.credit {
  justify-self: start;
  color: var(--ink);
  opacity: 0.38;
  text-decoration: none;
  letter-spacing: 0.2px;
  padding: 6px 10px;
  margin-left: -10px;
  border-radius: var(--r-pill);
  transition: opacity 0.25s, color 0.25s, background 0.25s, letter-spacing 0.25s;
}

.credit b { font-weight: 700; }

.credit .arr {
  display: inline-block;
  opacity: 0;
  transform: translate(-3px, 2px);
  transition: opacity 0.25s, transform 0.25s;
}

.credit:hover,
.credit:focus-visible {
  opacity: 1;
  color: var(--accent);
  background: rgba(47, 74, 52, 0.07);
  letter-spacing: 0.5px;
}

.credit:hover .arr,
.credit:focus-visible .arr {
  opacity: 1;
  transform: translate(0, 0);
}

.copyright {
  justify-self: center;
  color: var(--ink);
  opacity: 0.45;
  letter-spacing: 0.2px;
}

@media (max-width: 600px) {
  .site-footer {
    display: flex;
    flex-direction: column;
    gap: 6px;
    text-align: center;
  }

  .credit,
  .copyright {
    align-self: center;
    margin-left: 0;
  }
}
</style>
