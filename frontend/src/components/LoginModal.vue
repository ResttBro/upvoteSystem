<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useBlogStore } from '@/stores/blog'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const blogStore = useBlogStore()

const userId = ref('')
const inputRef = ref<HTMLInputElement | null>(null)

watch(
  () => userStore.loginModalOpen,
  async (open) => {
    if (!open) return
    userId.value = ''
    await nextTick()
    inputRef.value?.focus()
  },
)

async function submit() {
  if (userStore.loading || !userId.value.trim()) return
  const ok = await userStore.login(userId.value)
  if (ok) {
    // 登录后重新拉取列表，同步该用户的 hasThumb 状态
    await blogStore.fetchList(true)
  }
}

function close() {
  if (!userStore.loading) userStore.closeLoginModal()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && userStore.loginModalOpen) close()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="userStore.loginModalOpen" class="modal-mask z-50" @click.self="close">
        <div
          class="modal-panel relative max-w-sm p-7"
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-title"
        >
          <button type="button" class="icon-btn absolute right-4 top-4" aria-label="关闭登录弹窗" @click="close">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          <h2 id="login-title" class="font-serif text-2xl font-semibold tracking-tight text-ink">登录</h2>
          <p class="mt-2 text-sm leading-6 text-ink-mute">输入用户 ID 即可登录并同步你的点赞记录</p>

          <form class="mt-6 space-y-4" @submit.prevent="submit">
            <div>
              <label for="login-user-id" class="mb-2 block text-xs font-medium tracking-wide text-ink-soft">用户 ID</label>
              <input
                id="login-user-id"
                ref="inputRef"
                v-model="userId"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                class="input"
                placeholder="例如：1"
              />
            </div>
            <button type="submit" class="btn-primary w-full py-2.5" :disabled="userStore.loading || !userId.trim()">
              {{ userStore.loading ? '登录中…' : '进入阅读' }}
            </button>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
