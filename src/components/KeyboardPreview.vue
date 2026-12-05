<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useCustomizationStore, fetchLayout, type LayoutKey } from '../stores/customization'

const store = useCustomizationStore()
const { primaryAlphabet, secondaryAlphabet, hasSecondary, primaryLabel, secondaryLabel, secondaryColor, keycapMode } = storeToRefs(store)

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
  await nextTick()
  updateScale()
}

onMounted(loadKeys)
watch([primaryAlphabet, secondaryAlphabet, hasSecondary], loadKeys)

/* ------------------------------------------------------------------
 * Vista completa escalada
 * ------------------------------------------------------------------
 * El teclado tiene un ancho fijo (FRAME_WIDTH) y se escala para caber
 * entero en el recuadro. Si las teclas quedarían menores que
 * MIN_KEY_PX, no se reduce más: el recuadro pasa a scroll horizontal.
 * Estas constantes deben coincidir con el CSS de .keyboard-frame/.key.
 * ------------------------------------------------------------------ */
const FRAME_PADDING = 16
const KEY_GAP = 10
const KEY_SIZE = 68 // tamaño exterior real de .key (border-box)
const FRAME_WIDTH = 680
const MIN_KEY_PX = 28
const MIN_SCALE = MIN_KEY_PX / KEY_SIZE
const MAX_SCALE = 1

const viewportEl = ref<HTMLElement | null>(null)
const frameEl = ref<HTMLElement | null>(null)
const scale = ref(1)
const frameHeight = ref(0)

function updateScale() {
  const viewport = viewportEl.value
  const frame = frameEl.value
  if (!viewport || !frame) return
  scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, viewport.clientWidth / FRAME_WIDTH))
  frameHeight.value = frame.offsetHeight // offsetHeight ignora el transform
}

let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  resizeObserver = new ResizeObserver(updateScale)
  if (viewportEl.value) resizeObserver.observe(viewportEl.value)
  if (frameEl.value) resizeObserver.observe(frameEl.value)
})
onBeforeUnmount(() => resizeObserver?.disconnect())

/* ------------------------------------------------------------------
 * Nivel 1 de protección: datos rotados en el DOM
 * ------------------------------------------------------------------
 * Solo las teclas dentro de una zona fija (UNLOCK_WIDTH x UNLOCK_HEIGHT,
 * en coordenadas del frame sin escalar, desde la esquina superior
 * izquierda) muestran su carácter real. Las demás muestran el de otra
 * tecla (maskedKey) y llevan .locked. La zona no depende de lo visible,
 * porque ahora el teclado se ve entero.
 *
 * NIVEL 2 (pendiente, requiere backend): esto sigue siendo una cortina
 * — el layout completo real ya llegó al navegador en primaryKeys/
 * secondaryKeys. Alguien con devtools puede leerlo del store/Network.
 * La protección real implica que el backend jamás mande los caracteres
 * reales de las teclas bloqueadas.
 * ------------------------------------------------------------------ */
const UNLOCK_WIDTH = 460
const UNLOCK_HEIGHT = 200
const COLUMNS = Math.max(1, Math.floor((FRAME_WIDTH - FRAME_PADDING * 2 + KEY_GAP) / (KEY_SIZE + KEY_GAP)))

function isUnlocked(index: number): boolean {
  const col = index % COLUMNS
  const row = Math.floor(index / COLUMNS)
  const centerX = FRAME_PADDING + col * (KEY_SIZE + KEY_GAP) + KEY_SIZE / 2
  const centerY = FRAME_PADDING + row * (KEY_SIZE + KEY_GAP) + KEY_SIZE / 2
  return centerX <= UNLOCK_WIDTH && centerY <= UNLOCK_HEIGHT
}

function maskedKey(list: LayoutKey[], index: number): LayoutKey | undefined {
  if (!list.length) return undefined
  if (isUnlocked(index)) return list[index]
  const fakeIndex = (index + fakeOffset.value) % list.length
  return list[fakeIndex]
}

const maskedPrimaryKeys = computed(() => primaryKeys.value.map((_, i) => maskedKey(primaryKeys.value, i)))
const maskedSecondaryKeys = computed(() => secondaryKeys.value.map((_, i) => maskedKey(secondaryKeys.value, i)))
</script>

<template>
  <div class="keyboard-preview">
    <div class="alphabet-label">
      {{ hasSecondary ? `${primaryLabel} · ${secondaryLabel}` : primaryLabel }}
    </div>

    <div class="keyboard-viewport" ref="viewportEl">
      <div
        class="keyboard-sizer"
        :style="{ width: `${FRAME_WIDTH * scale}px`, height: `${frameHeight * scale}px` }"
      >
        <div
          class="keyboard-frame"
          ref="frameEl"
          :style="{ width: `${FRAME_WIDTH}px`, transform: `scale(${scale})` }"
        >
          <div
            class="key"
            :class="[keycapMode, { locked: !isUnlocked(i) }]"
            v-for="(k, i) in primaryKeys"
            :key="k.key_code || i"
          >
            <span class="corner shift" v-if="maskedPrimaryKeys[i]?.shift">{{ maskedPrimaryKeys[i]?.shift }}</span>
            <span class="corner secondary-shift" v-if="maskedSecondaryKeys[i]?.shift" :style="{ color: secondaryColor }">{{ maskedSecondaryKeys[i]?.shift }}</span>
            <span class="corner secondary" v-if="maskedSecondaryKeys[i]?.base" :style="{ color: secondaryColor }">{{ maskedSecondaryKeys[i]?.base }}</span>
            <span class="center">{{ maskedPrimaryKeys[i]?.base }}</span>
            <span class="corner altgr" v-if="maskedPrimaryKeys[i]?.altgr">{{ maskedPrimaryKeys[i]?.altgr }}</span>
            <span class="corner secondary-altgr" v-if="maskedSecondaryKeys[i]?.altgr" :style="{ color: secondaryColor }">{{ maskedSecondaryKeys[i]?.altgr }}</span>
          </div>
        </div>
      </div>
    </div>

    <p class="reference-note">Vista de referencia · no es el archivo final</p>
  </div>
</template>

<style scoped>
.keyboard-preview {
  background: var(--panel);
  border: var(--border-component);
  box-shadow: var(--preview-shadow);
  border-radius: var(--r-xl);
  width: var(--preview-width);
  padding: 24px;
  box-sizing: border-box;
}

.alphabet-label {
  font-size: 0.75em;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  margin-bottom: 16px;
  font-weight: 600;
  text-align: center;
}

/* Recuadro del teclado: muestra el teclado entero escalado. Si no cabe
   con teclas de al menos MIN_KEY_PX, hace scroll horizontal. */
.keyboard-viewport {
  overflow-x: auto;
  overflow-y: hidden;
  border-radius: var(--r-lg);
  background: var(--stage);
  -webkit-overflow-scrolling: touch;
}

/* Ocupa el tamaño ya escalado del frame (transform no cambia el layout). */
.keyboard-sizer {
  position: relative;
  margin: 0 auto;
}

.keyboard-frame {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 10px;
  padding: 16px;
  box-sizing: border-box;
  transform-origin: top left;
}

.key {
  width: 68px;
  height: 68px;
  padding: 5px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-family: var(--font-body);
  font-size: var(--preview-key-font-size);
  box-shadow: 0 6px 14px rgba(0,0,0,0.14), 0 1px 2px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.7);
  border: 1px solid #eae6da;
  position: relative;
  flex-shrink: 0;
  box-sizing: border-box;
  transition: filter 0.12s ease-out, opacity 0.12s ease-out;
}

/* Teclas fuera de la zona desbloqueada: además de mostrar un dato
   rotado (ver maskedKey() en el script), se difuminan visualmente.
   (El aspecto final se decide en la tarea 2.) */
.key.locked {
  filter: blur(3.4px);
  opacity: 0.6;
  pointer-events: none;
  user-select: none;
}

.key.white {
  background: #fdfcf9;
  color: var(--text-dark);
}

.key.black {
  background: #1f1f1f;
  color: #f0f0f0;
  border-color: #000;
  box-shadow: 0 6px 14px rgba(0,0,0,0.35), 0 1px 2px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.06);
}

.key.gray {
  background: #d6d6d8;
  color: #2a2a2a;
  border-color: #b8b8ba;
}

.key.black .corner { color: #999; }
.key.gray .corner { color: #6b6b6b; }

.center {
  font-size: 1.2em;
}

.corner {
  position: absolute;
  font-size: 0.6em;
  font-weight: 400;
  font-family: system-ui, sans-serif;
  color: #999;
}

.corner.shift { top: 5px; left: 7px; }
.corner.secondary-shift { top: 5px; left: 16px; }
.corner.secondary { top: 5px; right: 7px; }
.corner.altgr { bottom: 5px; right: 16px; padding: 2px 4px; background-color: rgba(0, 255, 255, 0); }
.corner.secondary-altgr { bottom: 5px; right: 7px; }

.corner.secondary {
  top: 5px;
  right: 7px;
  font-size: 0.85em;
  font-weight: 700;
  font-family: var(--font-body);
}

.reference-note {
  text-align: center;
  font-size: 0.7em;
  color: var(--text-muted);
  margin-top: 16px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
</style>
