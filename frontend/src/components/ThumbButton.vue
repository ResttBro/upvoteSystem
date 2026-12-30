<script setup lang="ts">
import { computed } from 'vue'
import { useThumbStore } from '@/stores/thumb'
import { useUserStore } from '@/stores/user'

const props = withDefaults(
  defineProps<{
    blogId: number | string
    size?: 'sm' | 'md'
  }>(),
  {
    size: 'sm',
  },
)

const thumbStore = useThumbStore()
const userStore = useUserStore()

const state = computed(() => thumbStore.stateOf(props.blogId))
const liked = computed(() => state.value.hasThumb)
const inFlight = computed(() => thumbStore.isInFlight(props.blogId))

const title = computed(() => {
  if (!userStore.isLogin) return '登录后可点赞'
  return liked.value ? '点击取消点赞' : '点赞'
})

function onClick() {
  if (inFlight.value) return
  thumbStore.toggle(props.blogId)
}
</script>

<template>
  <button
    type="button"
    class="inline-flex select-none items-center gap-1.5 whitespace-nowrap rounded-full border font-medium tracking-tight transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
    :class="[
      size === 'md' ? 'h-9 px-3.5 text-[13px]' : 'h-7 px-2.5 text-xs',
      liked
        ? 'border-primary bg-primary text-white'
        : 'border-ink/10 bg-surface text-ink-soft hover:border-primary/40 hover:text-primary',
      inFlight ? 'cursor-wait opacity-70' : 'active:scale-[0.97]',
    ]"
    :disabled="inFlight"
    :aria-pressed="liked"
    :aria-label="`${state.count} 人觉得好，${liked ? '已赞' : title}`"
    :title="title"
    @click.stop="onClick"
  >
    <svg
      class="shrink-0"
      :class="[size === 'md' ? 'h-[15px] w-[15px]' : 'h-3.5 w-3.5', { 'animate-thumb-pop': liked }]"
      viewBox="0 0 24 24"
      :fill="liked ? 'currentColor' : 'none'"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3Zm0 0 4.2-7.2a1.6 1.6 0 0 1 2.9 1.2L13 8h5.2a1.8 1.8 0 0 1 1.8 1.9l-.9 7.6a2 2 0 0 1-2 1.8H7" />
    </svg>

    <span class="inline-block min-w-[1rem] text-center font-semibold tabular-nums">
      <Transition name="count" mode="out-in">
        <span :key="state.count" class="inline-block">{{ state.count }}</span>
      </Transition>
    </span>

    <span class="font-normal" :class="liked ? 'text-white/85' : 'text-ink-mute'">
      {{ liked ? '已赞' : '点赞' }}
    </span>
  </button>
</template>
