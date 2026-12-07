<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useCustomizationStore, KEY_STYLES, type KeycapMode } from '../stores/customization'

const store = useCustomizationStore()
const {
  dualAlphabet,
  primaryAlphabet,
  secondaryAlphabet,
  secondaryColorChoice,
  secondaryColorOptions,
  secondaryColorName,
  keycapMode,
  secondaryOptions,
  alphabets,
} = storeToRefs(store)

onMounted(() => {
  store.fetchAlphabets()
})

const modes = [
  { value: false, label: 'One' },
  { value: true, label: 'Two' },
]

const keyStyles: { id: KeycapMode; label: string }[] = [
  { id: 'white', label: 'Light' },
  { id: 'black', label: 'Dark' },
  { id: 'gray', label: 'Gray' },
]
</script>

<template>
  <div class="controls-panel">
    <div class="group">
      <span class="group-label" id="alphabet-count">How many alphabets?</span>
      <div class="segmented" role="group" aria-labelledby="alphabet-count">
        <button
          v-for="m in modes"
          :key="m.label"
          type="button"
          class="segment"
          :class="{ active: dualAlphabet === m.value }"
          :aria-pressed="dualAlphabet === m.value"
          @click="dualAlphabet = m.value"
        >{{ m.label }}</button>
      </div>
    </div>

    <div class="group group-tight">
      <label for="main-alphabet" class="group-label">Main alphabet</label>
      <select id="main-alphabet" v-model="primaryAlphabet" class="select-field notranslate" translate="no">
        <option v-for="a in alphabets" :key="a.value" :value="a.value">{{ a.label }}</option>
      </select>
    </div>

    <div class="group group-tight" v-if="dualAlphabet">
      <label for="second-alphabet" class="group-label">Second alphabet</label>
      <select id="second-alphabet" v-model="secondaryAlphabet" class="select-field notranslate" translate="no">
        <option v-for="a in secondaryOptions" :key="a.value" :value="a.value">{{ a.label }}</option>
      </select>

      <span class="color-label">Second alphabet color <span class="color-name">· {{ secondaryColorName }}</span></span>
      <div class="swatches">
        <button
          v-for="c in secondaryColorOptions"
          :key="String(c.id)"
          type="button"
          class="swatch notranslate"
          translate="no"
          :class="{ active: secondaryColorChoice === c.id }"
          :style="{ background: KEY_STYLES[keycapMode].key, color: c.hex }"
          :aria-label="c.name"
          :aria-pressed="secondaryColorChoice === c.id"
          :title="c.name"
          @click="secondaryColorChoice = c.id"
        >{{ c.id === 'same' ? '=' : 'Q' }}</button>
      </div>
    </div>

    <div class="group">
      <span class="group-label" id="key-style">Key style</span>
      <div class="styles" role="group" aria-labelledby="key-style">
        <button
          v-for="s in keyStyles"
          :key="s.id"
          type="button"
          class="style-card"
          :class="{ active: keycapMode === s.id }"
          :aria-pressed="keycapMode === s.id"
          @click="keycapMode = s.id"
        >
          <span
            class="style-sample notranslate"
            translate="no"
            :style="{ background: KEY_STYLES[s.id].key, color: KEY_STYLES[s.id].fg, boxShadow: `0 2px 0 ${KEY_STYLES[s.id].shadow}` }"
          >Ж</span>
          <span class="style-label">{{ s.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.controls-panel {
  background: var(--panel);
  border: 1px solid var(--border-soft);
  border-radius: var(--r-card);
  padding: var(--card-pad);
  display: flex;
  flex-direction: column;
  gap: 22px;
  box-shadow: var(--shadow-card);
}

.group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.group-tight {
  gap: 8px;
}

.group-label {
  font-size: 14px;
  font-weight: 600;
}

/* Selector One / Two */
.segmented {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  background: var(--segment-bg);
  padding: 4px;
  border-radius: var(--r-pill);
}

.segment {
  border: 0;
  border-radius: var(--r-pill);
  padding: 12px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  background: transparent;
  color: var(--ink);
  transition: background 0.15s, color 0.15s;
}

.segment.active {
  background: var(--accent);
  color: var(--accent-fg);
}

.select-field {
  font-size: 16px;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-input);
  background: var(--field-bg);
  color: var(--ink);
  width: 100%;
}

.color-label {
  font-size: 13px;
  color: var(--muted);
  margin-top: 4px;
}

.color-name {
  color: var(--ink);
  font-weight: 600;
}

/* Muestras = mini teclas con una "Q" del color */
/* Una fila: cada muestra mide hasta 44px y se encoge si el panel es estrecho. */
.swatches {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 44px));
  gap: 10px;
}

.swatch {
  width: 100%;
  aspect-ratio: 1;
  border-radius: var(--r-input);
  border: 1px solid var(--border);
  box-shadow: 0 0 0 2px transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 700;
  padding: 0;
  transition: box-shadow 0.15s;
}

.swatch.active {
  box-shadow: 0 0 0 2px var(--ink);
}

/* Estilo de tecla */
.styles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.style-card {
  border: 1px solid var(--border);
  border-radius: var(--r-input);
  padding: 10px;
  background: var(--field-bg);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.style-card.active {
  border: 2px solid var(--ink);
  padding: 9px;
}

.style-sample {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
}

.style-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
}
</style>
