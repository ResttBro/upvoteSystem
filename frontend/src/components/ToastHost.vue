<script setup lang="ts">
import { toasts } from '@/composables/toast'
</script>

<template>
  <Teleport to="body">
    <div class="pointer-events-none fixed inset-x-0 top-5 z-[90] flex flex-col items-center gap-2 px-4 sm:left-auto sm:right-6 sm:items-end">
      <TransitionGroup name="toast">
        <div
          v-for="item in toasts"
          :key="item.id"
          class="pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl bg-ink/90 px-4 py-3 text-sm text-paper shadow-lift ring-1 ring-white/10"
          role="status"
        >
          <span
            class="h-1.5 w-1.5 shrink-0 rounded-full"
            :class="item.type === 'error' ? 'bg-red-400' : item.type === 'success' ? 'bg-emerald-400' : 'bg-primary-100'"
            aria-hidden="true"
          />
          <span class="leading-5">{{ item.message }}</span>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
