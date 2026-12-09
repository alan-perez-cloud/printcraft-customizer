import { createApp } from 'vue'
import '@fontsource-variable/syne'
import '@fontsource-variable/sora'
import '@fontsource/fraunces/latin-600.css' // solo título h1: latin, peso 600
import './style.css'
import App from './App.vue'
import './assets/theme.css'

import { createPinia } from 'pinia'
createApp(App).use(createPinia()).mount('#app')


