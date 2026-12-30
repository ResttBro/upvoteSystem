<script setup lang="ts">
import { computed } from 'vue'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const initial = computed(() => userStore.user?.username?.trim().charAt(0).toUpperCase() || 'U')
</script>

<template>
  <div class="flex items-center gap-2">
    <template v-if="userStore.user">
      <span class="inline-flex items-center gap-2.5 rounded-full border border-ink/[0.08] bg-surface py-1.5 pl-1.5 pr-4">
        <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-xs font-semibold leading-none text-paper">
          {{ initial }}
        </span>
        <span class="max-w-[8rem] truncate text-sm font-medium tracking-tight text-ink">{{ userStore.user.username }}</span>
      </span>
    </template>

    <button
      v-else-if="userStore.initialized"
      type="button"
      class="btn-primary px-6"
      @click="userStore.openLoginModal()"
    >
      登录
    </button>

    <span v-else class="h-9 w-20 animate-pulse rounded-full bg-ink/10" aria-label="正在加载用户信息" />
  </div>
</template>
