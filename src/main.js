import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAuthStore } from '@/stores/auth'
import './assets/styles/global.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)

// Kick off auth init before the router so the first navigation guard
// already sees the restored session. The guard will await this if needed.
const auth = useAuthStore(pinia)
const authReady = auth.init()

app.use(router)

// Wait for auth to hydrate from localStorage before mounting, so the
// very first route guard sees the restored user. If init takes longer
// than 3s (network issue while refreshing an expired token), mount anyway
// so the user is not stuck on a blank screen.
await Promise.race([authReady, new Promise((r) => setTimeout(r, 3000))])

app.mount('#app')
