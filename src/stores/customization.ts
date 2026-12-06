import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'

export type KeycapMode = 'white' | 'black' | 'gray'
export type ProductType = 'pdf' | 'print'

export interface AlphabetOption {
  value: string
  label: string // en el select: "Russian · ЙЦУКЕН"
  short: string // en resúmenes: "Russian", "English (QWERTY)"
}

// Nombres en inglés de los alfabetos que devuelve la API.
const ALPHABET_NAMES: Record<string, { label: string; short: string }> = {
  russian: { label: 'Russian · ЙЦУКЕН', short: 'Russian' },
  hangul: { label: 'Korean · Hangul', short: 'Korean' },
  hiragana: { label: 'Japanese · Hiragana', short: 'Japanese' },
  cangjie: { label: 'Chinese · Cangjie', short: 'Chinese' },
  qwertz_de: { label: 'German · QWERTZ', short: 'German (QWERTZ)' },
  azerty_fr: { label: 'French · AZERTY', short: 'French (AZERTY)' },
  qwerty_us: { label: 'English · QWERTY US', short: 'English (QWERTY)' },
}

function formatLabel(name: string): string {
  return name
    .split('_')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function toOption(name: string): AlphabetOption {
  const known = ALPHABET_NAMES[name]
  return known ? { value: name, ...known } : { value: name, label: formatLabel(name), short: formatLabel(name) }
}

const KEYCAP_LABELS: Record<KeycapMode, string> = {
  white: 'Light',
  black: 'Dark',
  gray: 'Gray',
}

// Colores de tecla por estilo (design-spec §4). fg = color del alfabeto principal.
export const KEY_STYLES: Record<KeycapMode, { key: string; fg: string; shadow: string; case: string; hi: string }> = {
  white: { key: '#FFFFFF', fg: '#202b1d', shadow: '#c3cbb8', case: '#e4e7de', hi: 'rgba(255,255,255,0.9)' },
  black: { key: '#2c2b26', fg: '#eef1ea', shadow: '#050504', case: '#161613', hi: 'rgba(255,255,255,0.12)' },
  gray: { key: '#77736A', fg: '#FFFFFF', shadow: '#4E4B44', case: '#5a5650', hi: 'rgba(255,255,255,0.18)' },
}

// Paleta del segundo alfabeto por estilo (design-spec §5). Se guarda el índice
// elegido, así al cambiar de estilo se mantiene el color equivalente.
const SECONDARY_PALETTES: Record<KeycapMode, { hex: string; name: string }[]> = {
  white: [
    { hex: '#C4166C', name: 'Magenta' },
    { hex: '#0077A8', name: 'Blue' },
    { hex: '#B45309', name: 'Amber' },
    { hex: '#2F7D4F', name: 'Green' },
    { hex: '#6D28D9', name: 'Violet' },
  ],
  black: [
    { hex: '#FF7AB4', name: 'Pink' },
    { hex: '#5CC8F0', name: 'Sky' },
    { hex: '#FFD45C', name: 'Yellow' },
    { hex: '#6FD19A', name: 'Mint' },
    { hex: '#B9A2FF', name: 'Lilac' },
  ],
  gray: [
    { hex: '#FFE066', name: 'Yellow' },
    { hex: '#9FE8FF', name: 'Sky' },
    { hex: '#FFB3D1', name: 'Pink' },
    { hex: '#B8F5C9', name: 'Mint' },
    { hex: '#FFC38A', name: 'Peach' },
  ],
}

export type SecondaryColorChoice = 'same' | number
export interface SecondaryColorOption { id: SecondaryColorChoice; hex: string; name: string }

export const PRICES: Record<ProductType, number> = {
  pdf: 5,
  print: 18,
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080'

export const useCustomizationStore = defineStore('customization', () => {
  const alphabets = ref<AlphabetOption[]>([])

  async function fetchAlphabets() {
    const res = await fetch(`${API_BASE}/api/v1/alphabets`)
    if (!res.ok) return
    const names: string[] = await res.json()
    alphabets.value = names.map(toOption)
    if (!primaryAlphabet.value && alphabets.value.length > 0) {
      primaryAlphabet.value = alphabets.value[0].value
    }
  }

  const dualAlphabet = ref(false)
  const primaryAlphabet = ref('')
  const secondaryAlphabet = ref('')

  const keycapMode = ref<KeycapMode>('white')

  // 'same' = mismo color que el alfabeto principal; número = índice en la paleta.
  const secondaryColorChoice = ref<SecondaryColorChoice>(0)
  const secondaryColorOptions = computed<SecondaryColorOption[]>(() => [
    { id: 'same', hex: KEY_STYLES[keycapMode.value].fg, name: 'Same as main' },
    ...SECONDARY_PALETTES[keycapMode.value].map((c, i) => ({ id: i, ...c })),
  ])
  const selectedSecondaryColor = computed(
    () => secondaryColorOptions.value.find(c => c.id === secondaryColorChoice.value) ?? secondaryColorOptions.value[1]
  )
  // El hex resuelto sigue yendo a designConfig.secondary_color (el PDF coincide).
  const secondaryColor = computed(() => selectedSecondaryColor.value.hex)
  const secondaryColorName = computed(() => selectedSecondaryColor.value.name)

  const secondaryOptions = computed(() =>
    alphabets.value.filter(a => a.value !== primaryAlphabet.value)
  )

  watch(primaryAlphabet, () => {
  if (secondaryAlphabet.value === primaryAlphabet.value) {
    secondaryAlphabet.value = secondaryOptions.value[0]?.value || ''
  }
})

  watch(dualAlphabet, (enabled) => {
    if (enabled && !secondaryAlphabet.value && secondaryOptions.value.length > 0) {
      secondaryAlphabet.value = secondaryOptions.value[0].value
    }
  })

  watch(secondaryOptions, (opts) => {
    if (dualAlphabet.value && !secondaryAlphabet.value && opts.length > 0) {
      secondaryAlphabet.value = opts[0].value
    }
  })

  const primaryLabel = computed(
    () => alphabets.value.find(a => a.value === primaryAlphabet.value)?.short ?? primaryAlphabet.value
  )
  const secondaryLabel = computed(
    () => alphabets.value.find(a => a.value === secondaryAlphabet.value)?.short ?? ''
  )
  const keycapLabel = computed(() => KEYCAP_LABELS[keycapMode.value])

  const hasSecondary = computed(() => dualAlphabet.value && !!secondaryAlphabet.value)

  const alphabetSummary = computed(() =>
    hasSecondary.value ? `${primaryLabel.value} + ${secondaryLabel.value}` : primaryLabel.value
  )

  const designConfig = computed(() => ({
    primary_alphabet: primaryAlphabet.value,
    secondary_alphabet: hasSecondary.value ? secondaryAlphabet.value : null,
    secondary_color: hasSecondary.value ? secondaryColor.value : null,
    keycap_mode: keycapMode.value,
  }))

  return {
    alphabets,
    fetchAlphabets,
    dualAlphabet,
    primaryAlphabet,
    secondaryAlphabet,
    secondaryColorChoice,
    secondaryColorOptions,
    secondaryColor,
    secondaryColorName,
    keycapMode,
    secondaryOptions,
    primaryLabel,
    secondaryLabel,
    keycapLabel,
    hasSecondary,
    alphabetSummary,
    designConfig,
  }
})

export interface LayoutKey {
  key_code: string
  base: string
  shift?: string | null
  altgr?: string | null
  altgr_shift?: string | null
}

export async function fetchLayout(alphabetName: string): Promise<LayoutKey[]> {
  const res = await fetch(`${API_BASE}/api/v1/keyboard-layouts/${alphabetName}`)
  if (!res.ok) return []
  return res.json()
}