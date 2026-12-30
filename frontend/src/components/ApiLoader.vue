<script setup lang="ts">
import { computed } from 'vue'
import { pendingRequests } from '@/api/http'

const props = withDefaults(
  defineProps<{
    loading?: boolean
    text?: string
    inline?: boolean
  }>(),
  {
    text: '加载中…',
    inline: false,
  },
)

// inline 模式优先使用传入的 loading；全局模式跟随请求计数
const active = computed(() => props.loading ?? pendingRequests.value > 0)
</script>

<template>
  <!-- 行内加载态 -->
  <div v-if="inline" v-show="active" class="flex flex-col items-center justify-center gap-3 py-14 text-ink-mute">
    <span class="relative flex h-8 w-8 items-center justify-center">
      <span class="absolute inset-0 animate-spin rounded-full border border-ink/10 border-t-primary" aria-hidden="true" />
    </span>
    <span class="text-sm tracking-wide">{{ text }}</span>
  </div>

  <!-- 全局顶部进度条 -->
  <Teleport v-else to="body">
    <Transition name="fade">
      <div
        v-if="active"
        class="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] overflow-hidden bg-primary/10"
        role="progressbar"
        aria-label="页面加载中"
      >
        <div class="loader-bar h-full w-1/3 rounded-full bg-primary" />
      </div>
    </Transition>
  </Teleport>
</template>
