<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useCustomizationStore, fetchLayout, KEY_STYLES, type LayoutKey } from '../stores/customization'

const store = useCustomizationStore()
const { primaryAlphabet, secondaryAlphabet, hasSecondary, alphabetSummary, secondaryColor, keycapMode } = storeToRefs(store)

const primaryKeys = ref<LayoutKey[]>([])
const secondaryKeys = ref<LayoutKey[]>([])

// Cuando la tecla queda fuera de la zona desbloqueada, se muestra el
// carácter de OTRA tecla del mismo alfabeto (rotación sin puntos fijos)
// en vez del real. fakeOffset se re-sortea al cargar datos y, para el
// efecto "shuffling", cada SHUFFLE_MS (salvo prefers-reduced-motion).
const fakeOffset = ref(1)
function randomizeFakeOffset(length: number) {
  fakeOffset.value = length > 1 ? 1 + Math.floor(Math.random() * (length - 1)) : 0
}

async function loadKeys() {
  primaryKeys.value = primaryAlphabet.value ? await fetchLayout(primaryAlphabet.value) : []
  secondaryKeys.value = hasSecondary.value ? await fetchLayout(secondaryAlphabet.value) : []
  randomizeFakeOffset(primaryKeys.value.length)
}

onMounted(loadKeys)
watch([primaryAlphabet, secondaryAlphabet, hasSecondary], loadKeys)

const SHUFFLE_MS = 900
let shuffleTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!reduced) shuffleTimer = setInterval(() => randomizeFakeOffset(primaryKeys.value.length), SHUFFLE_MS)
})
onBeforeUnmount(() => clearInterval(shuffleTimer))

/* ------------------------------------------------------------------
 * Filas del teclado
 * ------------------------------------------------------------------
 * Los layouts traen ~47 teclas en orden (k0…): 13 + 13 + 11 + 10.
 * Si un layout trae más (p. ej. ISO con tecla extra junto a Shift),
 * las sobrantes van a la última fila (caben hasta 14).
 * ------------------------------------------------------------------ */
const ROW_SIZES = [13, 13, 11, 10]
const ROW_INDENTS = ['0%', '5%', '7%', '10%']

interface RowSlot { index: number; col: number }

const rows = computed(() => {
  const out: { indent: string; keys: RowSlot[] }[] = []
  let start = 0
  const total = primaryKeys.value.length
  for (let r = 0; r < ROW_SIZES.length && start < total; r++) {
    const size = r === ROW_SIZES.length - 1 ? total - start : ROW_SIZES[r]
    const keys: RowSlot[] = []
    for (let c = 0; c < size && start + c < total; c++) keys.push({ index: start + c, col: c })
    // Una fila larga (12+ teclas) no cabe con sangría completa.
    out.push({ indent: keys.length > 11 ? '2%' : ROW_INDENTS[r], keys })
    start += size
  }
  return out
})

/* ------------------------------------------------------------------
 * Nivel 1 de protección: datos rotados en el DOM
 * ------------------------------------------------------------------
 * Solo ~7 teclas sueltas (LOCKED_KEYS, posiciones "fila-columna" del
 * diseño) quedan bloqueadas: muestran solo el carácter principal de
 * otra tecla (maskedKey), que cambia cada SHUFFLE_MS, y llevan .locked.
 * Todas las demás muestran sus caracteres reales.
 *
 * NIVEL 2 (pendiente, requiere backend): esto sigue siendo una cortina
 * — el layout completo real ya llegó al navegador en primaryKeys/
 * secondaryKeys. La protección real implica que el backend jamás mande
 * los caracteres reales de las teclas bloqueadas.
 * ------------------------------------------------------------------ */
const LOCKED_KEYS = new Set(['0-6', '1-3', '1-9', '2-2', '2-7', '3-4', '3-8'])

// Misma geometría que rows: la última fila absorbe las teclas sobrantes.
function isUnlocked(index: number): boolean {
  let start = 0
  for (let r = 0; r < ROW_SIZES.length; r++) {
    const last = r === ROW_SIZES.length - 1
    if (last || index < start + ROW_SIZES[r]) return !LOCKED_KEYS.has(`${r}-${index - start}`)
    start += ROW_SIZES[r]
  }
  return true
}

function maskedKey(list: LayoutKey[], index: number): LayoutKey | undefined {
  if (!list.length) return undefined
  if (isUnlocked(index)) return list[index]
  const fakeIndex = (index + fakeOffset.value) % list.length
  return list[fakeIndex]
}

const maskedPrimaryKeys = computed(() => primaryKeys.value.map((_, i) => maskedKey(primaryKeys.value, i)))
const maskedSecondaryKeys = computed(() => secondaryKeys.value.map((_, i) => maskedKey(secondaryKeys.value, i)))

/* ------------------------------------------------------------------
 * Líneas de seguridad tipo billete: 16 ondas senoidales (spec §4).
 * ------------------------------------------------------------------ */
const WAVES = Array.from({ length: 16 }, (_, w) => {
  const y = 6 + w * 10
  const a = 5 + (w % 3) * 3
  const ph = w * 0.7
  let d = ''
  for (let x = 0; x <= 400; x += 10) d += `${x ? ' L' : 'M'}${x} ${(y + Math.sin(x / 26 + ph) * a).toFixed(1)}`
  return { d, odd: w % 2 === 1 }
})

const isLight = computed(() => keycapMode.value === 'white')

// Colores por estilo de tecla: KEY_STYLES en el store (spec §4).
const styleVars = computed(() => {
  const s = KEY_STYLES[keycapMode.value]
  const light = isLight.value
  return {
    '--key-bg': s.key,
    '--key-fg': s.fg,
    '--key-shadow': s.shadow,
    '--case-bg': s.case,
    '--case-hi': s.hi,
    '--second-color': secondaryColor.value,
    '--locked-fg': light ? '#2f4a34' : '#b8f5c9',
    '--locked-border': light ? 'rgba(47,74,52,0.45)' : 'rgba(184,245,201,0.45)',
    '--wave-a': light ? 'rgba(47,74,52,0.18)' : 'rgba(184,245,201,0.2)',
    '--wave-b': light ? 'rgba(196,22,108,0.16)' : 'rgba(255,122,180,0.22)',
    '--seal-bg': light ? 'rgba(246,248,243,0.94)' : 'rgba(22,22,19,0.85)',
    '--seal-fg': light ? '#2f4a34' : '#b8f5c9',
  }
})
</script>

<template>
  <section class="keyboard-stage" aria-label="Preview" :style="styleVars">
    <div class="stage-top">
      <span class="notranslate" translate="no">{{ alphabetSummary }}</span>
      <span class="badge">
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /></svg>
        <span class="badge-long">Reference image · protected preview</span><span class="badge-short">Protected preview</span>
      </span>
    </div>

    <div class="keyboard-case notranslate" translate="no">
      <div class="rows">
        <div v-for="(row, r) in rows" :key="r" class="row" :style="{ paddingLeft: row.indent }">
          <template v-for="slot in row.keys" :key="primaryKeys[slot.index]?.key_code || slot.index">
            <div v-if="isUnlocked(slot.index)" class="key">
              <!-- Posiciones como en main: centro = base principal; arriba izq. = shift principal
                   y a su derecha shift secundario; arriba der. = base secundario; abajo der. =
                   AltGr secundario y a su izquierda AltGr principal. -->
              <span class="corner shift" v-if="maskedPrimaryKeys[slot.index]?.shift">{{ maskedPrimaryKeys[slot.index]?.shift }}</span>
              <span class="corner secondary-shift second-color" v-if="maskedSecondaryKeys[slot.index]?.shift">{{ maskedSecondaryKeys[slot.index]?.shift }}</span>
              <span class="corner secondary second-color" v-if="maskedSecondaryKeys[slot.index]?.base">{{ maskedSecondaryKeys[slot.index]?.base }}</span>
              <span class="main">{{ maskedPrimaryKeys[slot.index]?.base }}</span>
              <span class="corner altgr" v-if="maskedPrimaryKeys[slot.index]?.altgr">{{ maskedPrimaryKeys[slot.index]?.altgr }}</span>
              <span class="corner secondary-altgr second-color" v-if="maskedSecondaryKeys[slot.index]?.altgr">{{ maskedSecondaryKeys[slot.index]?.altgr }}</span>
            </div>
            <!-- Bloqueada: solo el carácter principal rotado, sin segundo alfabeto ni AltGr. -->
            <div v-else class="key locked" aria-hidden="true">
              <span class="main">{{ maskedPrimaryKeys[slot.index]?.base }}</span>
            </div>
          </template>
        </div>

        <svg class="security-lines" aria-hidden="true" viewBox="0 0 400 160" preserveAspectRatio="none">
          <path v-for="(w, i) in WAVES" :key="i" :d="w.d" fill="none" :stroke="w.odd ? 'var(--wave-b)' : 'var(--wave-a)'" stroke-width="0.55" />
        </svg>
        <span class="seal" translate="yes" aria-hidden="true">SECURE PREVIEW</span>
      </div>
    </div>

    <p class="stage-note">Shuffling keys and security lines are only in this preview · Your PDF is clean and complete · 14 mm keys in the final PDF · Scroll sideways on small screens</p>
  </section>
</template>

<style scoped>
.keyboard-stage {
  background: var(--stage);
  border-radius: var(--r-stage);
  padding: var(--stage-pad);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stage-top {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: var(--muted);
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(47, 74, 52, 0.08);
  border: 1px solid rgba(47, 74, 52, 0.2);
  border-radius: var(--r-pill);
  padding: 5px 11px;
  font-size: 11px;
  font-weight: 600;
  color: var(--accent);
  white-space: nowrap;
  max-width: 100%;
}

.badge-short { display: none; }

/* Bajo 400px la etiqueta se acorta a "Protected preview". */
@media (max-width: 399px) {
  .badge-long { display: none; }
  .badge-short { display: inline; }
}

.stage-note {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
}

/* Carcasa: el plástico del teclado; su color sigue al estilo de tecla.
   Si las teclas quedarían < 28px, hace scroll horizontal. */
.keyboard-case {
  overflow-x: auto;
  background: var(--case-bg);
  border-radius: 18px;
  padding: 14px 14px 12px;
  box-shadow: inset 0 1px 0 var(--case-hi), inset 0 -3px 6px rgba(0, 0, 0, 0.12), 0 6px 16px rgba(32, 43, 29, 0.14);
  scrollbar-width: thin;
  scrollbar-color: #d4dcc9 transparent;
}

.keyboard-case:hover { scrollbar-color: #c3ceb7 transparent; }
.keyboard-case::-webkit-scrollbar { height: 8px; }
.keyboard-case::-webkit-scrollbar-track { background: transparent; }
.keyboard-case::-webkit-scrollbar-thumb { background: #d4dcc9; border-radius: 999px; border: 2px solid #dfe6d6; }
.keyboard-case:hover::-webkit-scrollbar-thumb { background: #c3ceb7; box-shadow: inset 0 0 0 1px rgba(32, 43, 29, 0.08); }
.keyboard-case::-webkit-scrollbar-thumb:active { background: #b4c0a7; }

/* 14 huecos de tecla por fila + 13 gaps de 6px (= 78px).
   min-width = 14 × 28px + 78px: por debajo, scroll horizontal. */
.rows {
  position: relative;
  container-type: inline-size;
  min-width: 470px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.row {
  display: flex;
  gap: 6px;
}

.key {
  --k: calc((100cqw - 78px) / 14);
  flex: 0 0 var(--k);
  aspect-ratio: 1;
  background: var(--key-bg);
  color: var(--key-fg);
  border-radius: 8px;
  box-shadow: 0 3px 0 var(--key-shadow), 0 4px 6px rgba(0, 0, 0, 0.18), inset 0 1px 0 var(--case-hi);
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

/* Tamaños proporcionales a la tecla. Posiciones = las de main (tecla de
   56px: 5px arriba/abajo, 7px y 16px a los lados), escaladas con --k. */
.main {
  font-size: calc(var(--k) * 0.39);
  font-weight: 600;
}

.corner {
  position: absolute;
  font-size: calc(var(--k) * 0.21);
  font-weight: 600;
}

/* Solo el segundo alfabeto usa el color secundario. */
.second-color { color: var(--second-color); }

.corner.shift { top: calc(var(--k) * 0.09); left: calc(var(--k) * 0.125); }
.corner.secondary-shift { top: calc(var(--k) * 0.09); left: calc(var(--k) * 0.285); }
.corner.secondary {
  top: calc(var(--k) * 0.09);
  right: calc(var(--k) * 0.125);
  font-size: calc(var(--k) * 0.23);
  font-weight: 700;
}
.corner.altgr {
  bottom: calc(var(--k) * 0.09);
  right: calc(var(--k) * 0.285);
  padding: calc(var(--k) * 0.036) calc(var(--k) * 0.07);
  opacity: 0.75;
}
.corner.secondary-altgr { bottom: calc(var(--k) * 0.09); right: calc(var(--k) * 0.125); opacity: 0.75; }

/* Tecla bloqueada: carácter principal que va cambiando, en acento, con
   borde fino. Sin difuminado. */
.key.locked {
  color: var(--locked-fg);
  border: 1px solid var(--locked-border);
  user-select: none;
}

/* Ondas encima de las teclas; se desplazan con ellas al hacer scroll. */
.security-lines {
  position: absolute;
  inset: -4px;
  width: calc(100% + 8px);
  height: calc(100% + 8px);
  pointer-events: none;
  z-index: 2;
}

.seal {
  position: absolute;
  right: 2px;
  bottom: -2px;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  background: var(--seal-bg);
  border: 1px solid rgba(47, 74, 52, 0.3);
  border-radius: var(--r-pill);
  padding: 3px 9px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1.5px;
  color: var(--seal-fg);
  pointer-events: none;
}
</style>
