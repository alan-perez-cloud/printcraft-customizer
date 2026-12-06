<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useCustomizationStore, fetchLayout, type LayoutKey, type KeycapMode } from '../stores/customization'

const store = useCustomizationStore()
const { primaryAlphabet, secondaryAlphabet, hasSecondary, alphabetSummary, secondaryColor, keycapMode } = storeToRefs(store)

const primaryKeys = ref<LayoutKey[]>([])
const secondaryKeys = ref<LayoutKey[]>([])

// Cuando la tecla queda fuera de la zona desbloqueada, se muestra el
// carácter de OTRA tecla del mismo alfabeto (rotación sin puntos fijos)
// en vez del real. fakeOffset se re-sortea cada vez que se cargan datos.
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

/* ------------------------------------------------------------------
 * Filas del teclado
 * ------------------------------------------------------------------
 * Los layouts traen 47 teclas en orden (k0…k46): 13 + 13 + 11 + 10.
 * Si un layout trae más, las sobrantes forman una fila extra.
 * ------------------------------------------------------------------ */
const ROW_SIZES = [13, 13, 11, 10]
const ROW_INDENTS = ['0%', '5%', '7%', '10%']

interface RowSlot { index: number; col: number }

const rows = computed(() => {
  const out: { indent: string; keys: RowSlot[] }[] = []
  let start = 0
  const total = primaryKeys.value.length
  for (let r = 0; start < total; r++) {
    const size = ROW_SIZES[r] ?? total - start
    const keys: RowSlot[] = []
    for (let c = 0; c < size && start + c < total; c++) keys.push({ index: start + c, col: c })
    out.push({ indent: ROW_INDENTS[r] ?? '0%', keys })
    start += size
  }
  return out
})

/* ------------------------------------------------------------------
 * Nivel 1 de protección: datos rotados en el DOM
 * ------------------------------------------------------------------
 * Solo las teclas de una zona fija arriba a la izquierda (UNLOCK_ROWS
 * filas × UNLOCK_COLS columnas) muestran su carácter real. Las demás
 * muestran el de otra tecla (maskedKey) y llevan .locked.
 *
 * NIVEL 2 (pendiente, requiere backend): esto sigue siendo una cortina
 * — el layout completo real ya llegó al navegador en primaryKeys/
 * secondaryKeys. La protección real implica que el backend jamás mande
 * los caracteres reales de las teclas bloqueadas.
 * ------------------------------------------------------------------ */
const UNLOCK_ROWS = 2
const UNLOCK_COLS = 6

function isUnlocked(index: number): boolean {
  let start = 0
  for (let r = 0; r < ROW_SIZES.length; r++) {
    const size = ROW_SIZES[r]
    if (index < start + size) return r < UNLOCK_ROWS && index - start < UNLOCK_COLS
    start += size
  }
  return false
}

function maskedKey(list: LayoutKey[], index: number): LayoutKey | undefined {
  if (!list.length) return undefined
  if (isUnlocked(index)) return list[index]
  const fakeIndex = (index + fakeOffset.value) % list.length
  return list[fakeIndex]
}

const maskedPrimaryKeys = computed(() => primaryKeys.value.map((_, i) => maskedKey(primaryKeys.value, i)))
const maskedSecondaryKeys = computed(() => secondaryKeys.value.map((_, i) => maskedKey(secondaryKeys.value, i)))

// Shift del alfabeto principal: solo si no es la mayúscula de la base
// (en letras sería redundante; en números/símbolos sí aporta).
function mainShift(k: LayoutKey | undefined): string {
  if (!k?.shift) return ''
  return k.shift === k.base.toUpperCase() ? '' : k.shift
}

/* ------------------------------------------------------------------
 * Colores por estilo de tecla (spec §4)
 * ------------------------------------------------------------------ */
const KEY_STYLES: Record<KeycapMode, { key: string; fg: string; shadow: string; case: string; hi: string }> = {
  white: { key: '#FFFFFF', fg: '#202b1d', shadow: '#c3cbb8', case: '#e4e7de', hi: 'rgba(255,255,255,0.9)' },
  black: { key: '#2c2b26', fg: '#eef1ea', shadow: '#050504', case: '#161613', hi: 'rgba(255,255,255,0.12)' },
  gray: { key: '#77736A', fg: '#FFFFFF', shadow: '#4E4B44', case: '#5a5650', hi: 'rgba(255,255,255,0.18)' },
}

const styleVars = computed(() => {
  const s = KEY_STYLES[keycapMode.value]
  return {
    '--key-bg': s.key,
    '--key-fg': s.fg,
    '--key-shadow': s.shadow,
    '--case-bg': s.case,
    '--case-hi': s.hi,
    '--second-color': secondaryColor.value,
  }
})
</script>

<template>
  <section class="keyboard-stage" aria-label="Preview" :style="styleVars">
    <div class="stage-top">{{ alphabetSummary }}</div>

    <div class="keyboard-case">
      <div class="rows">
        <div v-for="(row, r) in rows" :key="r" class="row" :style="{ paddingLeft: row.indent }">
          <div
            v-for="slot in row.keys"
            :key="primaryKeys[slot.index]?.key_code || slot.index"
            class="key"
            :class="{ locked: !isUnlocked(slot.index) }"
          >
            <span class="second" v-if="maskedSecondaryKeys[slot.index]?.base">{{ maskedSecondaryKeys[slot.index]?.base }}</span>
            <span class="main">{{ maskedPrimaryKeys[slot.index]?.base }}</span>
            <span class="main-shift" v-if="mainShift(maskedPrimaryKeys[slot.index])">{{ mainShift(maskedPrimaryKeys[slot.index]) }}</span>
            <span class="altgr" v-if="maskedPrimaryKeys[slot.index]?.altgr">{{ maskedPrimaryKeys[slot.index]?.altgr }}</span>
            <span class="altgr-shift" v-if="maskedPrimaryKeys[slot.index]?.altgr_shift">{{ maskedPrimaryKeys[slot.index]?.altgr_shift }}</span>
          </div>
        </div>
      </div>
    </div>

    <p class="stage-note">14 mm keys in the final PDF · Scroll sideways on small screens</p>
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

.stage-top,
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
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  transition: filter 0.12s ease-out, opacity 0.12s ease-out;
}

/* Tamaños proporcionales a la tecla (referencia: tecla de ~48px). */
.main {
  font-size: calc(var(--k) * 0.39);
  font-weight: 600;
  margin-top: calc(var(--k) * 0.06);
}

/* Solo el segundo alfabeto usa el color secundario. */
.second {
  position: absolute;
  top: 3px;
  left: 5px;
  font-size: calc(var(--k) * 0.23);
  font-weight: 700;
  color: var(--second-color);
}

.main-shift {
  position: absolute;
  left: 5px;
  bottom: 3px;
  font-size: calc(var(--k) * 0.21);
  font-weight: 600;
}

.altgr {
  position: absolute;
  right: 5px;
  bottom: 3px;
  font-size: calc(var(--k) * 0.21);
  font-weight: 600;
  opacity: 0.75;
}

.altgr-shift {
  position: absolute;
  right: 5px;
  top: 4px;
  font-size: calc(var(--k) * 0.19);
  font-weight: 600;
  opacity: 0.6;
}

/* Teclas fuera de la zona desbloqueada (aspecto final: tarea 2). */
.key.locked {
  filter: blur(3.4px);
  opacity: 0.6;
  pointer-events: none;
  user-select: none;
}
</style>
