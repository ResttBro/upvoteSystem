import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import { setUnauthorizedHandler } from '@/api/http'
import { useUserStore } from '@/stores/user'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

const userStore = useUserStore(pinia)
setUnauthorizedHandler(() => {
  userStore.clearUser()
  userStore.openLoginModal()
})
void userStore.fetchLoginUser()

app.mount('#app')
