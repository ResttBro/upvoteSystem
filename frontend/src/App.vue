<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
import ApiLoader from '@/components/ApiLoader.vue'
import LoginBadge from '@/components/LoginBadge.vue'
import LoginModal from '@/components/LoginModal.vue'
import ToastHost from '@/components/ToastHost.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <header class="sticky top-0 z-30 border-b border-ink/[0.06] bg-paper/85 backdrop-blur-md">
      <div class="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-5 sm:px-8">
        <RouterLink
          to="/"
          class="group flex items-center gap-2.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span
            class="flex h-9 w-9 items-center justify-center rounded-full bg-ink font-serif text-base leading-none text-paper transition-colors duration-300 group-hover:bg-primary"
            aria-hidden="true"
          >
            阅
          </span>
          <span class="font-serif text-[17px] font-semibold tracking-tight text-ink">博客网</span>
        </RouterLink>
        <LoginBadge />
      </div>
    </header>

    <main class="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 sm:py-10">
      <RouterView />
    </main>

    <footer class="border-t border-ink/[0.06] py-7">
      <div class="mx-auto w-full max-w-7xl px-5 text-center sm:px-8">
        <p class="font-serif text-xs tracking-wide text-ink-mute">© 2026 博客网</p>
      </div>
    </footer>

    <LoginModal />
    <ToastHost />
    <ApiLoader />
  </div>
</template>
