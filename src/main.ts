import { createApp } from 'vue'
import '@fontsource-variable/syne'
import '@fontsource-variable/sora'
import './style.css'
import App from './App.vue'
import './assets/theme.css'

import { createPinia } from 'pinia'
createApp(App).use(createPinia()).mount('#app')


