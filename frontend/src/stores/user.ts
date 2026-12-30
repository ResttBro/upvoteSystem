import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getLoginUser, login as loginApi } from '@/api/user'
import type { User } from '@/api/types'
import { toast } from '@/composables/toast'

export const useUserStore = defineStore('user', () => {
  const user = ref<User | null>(null)
  const initialized = ref(false)
  const loading = ref(false)
  const loginModalOpen = ref(false)
  const isLogin = computed(() => Boolean(user.value))

  let fetching: Promise<void> | null = null

  async function fetchLoginUser() {
    if (fetching) return fetching
    loading.value = true
    fetching = getLoginUser()
      .then((data) => {
        user.value = data ?? null
      })
      .catch(() => {
        user.value = null
      })
      .finally(() => {
        loading.value = false
        initialized.value = true
        fetching = null
      })
    return fetching
  }

  async function login(userId: string) {
    const id = userId.trim()
    if (!/^\d+$/.test(id)) {
      toast.error('请输入数字用户 ID')
      return false
    }
    loading.value = true
    try {
      const data = await loginApi(id)
      if (!data) {
        toast.error('用户不存在，请检查用户 ID')
        return false
      }
      user.value = data
      initialized.value = true
      loginModalOpen.value = false
      toast.success(`欢迎回来，${data.username}`)
      return true
    } catch {
      return false
    } finally {
      loading.value = false
    }
  }

  function openLoginModal() {
    loginModalOpen.value = true
  }

  function closeLoginModal() {
    loginModalOpen.value = false
  }

  function clearUser() {
    user.value = null
  }

  /** 需要登录的操作调用：已登录返回 true，否则弹出登录框 */
  function requireLogin() {
    if (isLogin.value) return true
    loginModalOpen.value = true
    toast.info('请先登录')
    return false
  }

  return {
    user,
    initialized,
    loading,
    loginModalOpen,
    isLogin,
    fetchLoginUser,
    login,
    openLoginModal,
    closeLoginModal,
    clearUser,
    requireLogin,
  }
})
