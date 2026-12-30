<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import { useBlogStore } from '@/stores/blog'
import { useUserStore } from '@/stores/user'
import { useVisitHistory } from '@/composables/useVisitHistory'
import { toast } from '@/composables/toast'
import { formatDate } from '@/utils/format'
import VirtualBlogGrid from '@/components/VirtualBlogGrid.vue'

const blogStore = useBlogStore()
const userStore = useUserStore()
const router = useRouter()
const { visits, clearVisits, pruneVisits } = useVisitHistory()

onMounted(() => {
  void blogStore.fetchList()
  if (!userStore.initialized) void userStore.fetchLoginUser()
})

// 列表刷新后清掉已删除博客的本地浏览记录
watch(
  () => blogStore.blogs,
  (list) => {
    if (blogStore.loaded) pruneVisits(new Set(list.map(blog => String(blog.id))))
  },
  { immediate: true },
)

async function refresh() {
  await blogStore.fetchList(true)
  if (!blogStore.error) toast.success('列表已刷新')
}

function openBlog(id: number | string) {
  void router.push({ name: 'blog-detail', params: { id: String(id) } })
}
</script>

<template>
  <section class="space-y-7">
    <!-- 页头 -->
    <header class="animate-rise max-w-2xl">
      <h1 class="font-serif text-[28px] font-semibold leading-[1.25] tracking-tight text-ink sm:text-[38px]">
        文章是治愈心灵的窗口
      </h1>
    </header>

    <!-- 本地浏览记录 -->
    <div v-if="visits.length" class="animate-rise flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px]">
      <span class="mr-1 text-ink-mute">最近浏览</span>
      <template v-for="(visit, index) in visits" :key="visit.id">
        <button
          type="button"
          class="max-w-[12rem] truncate rounded text-ink-soft underline decoration-ink/20 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          @click="openBlog(visit.id)"
        >
          {{ visit.title }}
        </button>
        <span v-if="index < visits.length - 1" class="text-ink-faint" aria-hidden="true">·</span>
      </template>
      <button
        type="button"
        class="ml-1 rounded text-xs text-ink-mute transition-colors hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        @click="clearVisits"
      >
        清空
      </button>
    </div>

    <!-- 列表标题栏 -->
    <div class="flex items-end justify-between gap-4 border-b border-ink/10 pb-3">
      <div class="flex items-baseline gap-2.5">
        <h2 class="font-serif text-lg font-semibold tracking-tight text-ink">全部文章</h2>
        <span class="text-xs tabular-nums text-ink-mute">{{ blogStore.blogs.length }} 篇</span>
      </div>
      <button
        type="button"
        class="btn-ghost -mr-2 h-8 px-3 text-xs text-ink-mute"
        :disabled="blogStore.loading"
        @click="refresh"
      >
        <svg
          class="h-3.5 w-3.5"
          :class="{ 'animate-spin': blogStore.loading }"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />
        </svg>
        刷新
      </button>
    </div>

    <!-- 首次加载骨架屏 -->
    <div
      v-if="blogStore.loading && !blogStore.blogs.length"
      class="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
      aria-label="正在加载文章"
    >
      <div v-for="n in 8" :key="n" class="card overflow-hidden">
        <div class="aspect-video w-full animate-pulse bg-ink/[0.05]" />
        <div class="h-[166px] px-4 pb-3.5 pt-3.5">
          <div class="h-4 w-4/5 animate-pulse rounded bg-ink/[0.07]" />
          <div class="mt-2.5 h-3 w-full animate-pulse rounded bg-ink/[0.05]" />
          <div class="mt-2 h-3 w-2/3 animate-pulse rounded bg-ink/[0.05]" />
          <div class="mt-5 flex items-center justify-between">
            <div class="h-7 w-20 animate-pulse rounded-full bg-ink/[0.06]" />
            <div class="h-3 w-16 animate-pulse rounded bg-ink/[0.04]" />
          </div>
        </div>
      </div>
    </div>

    <!-- 加载失败 -->
    <div
      v-else-if="blogStore.error && !blogStore.blogs.length"
      class="card flex flex-col items-center gap-2.5 px-6 py-14 text-center"
    >
      <p class="font-serif text-lg font-semibold text-ink">内容暂时走丢了</p>
      <p class="max-w-sm text-sm leading-6 text-ink-mute">{{ blogStore.error }}</p>
      <button type="button" class="btn-primary mt-2" :disabled="blogStore.loading" @click="blogStore.fetchList(true)">
        重新加载
      </button>
    </div>

    <!-- 虚拟滚动网格：桌面端 4 列 -->
    <VirtualBlogGrid v-else-if="blogStore.blogs.length" :blogs="blogStore.blogs" />

    <!-- 空状态 -->
    <div v-else class="card flex flex-col items-center gap-2 px-6 py-16 text-center">
      <p class="font-serif text-lg font-semibold text-ink">还没有文章</p>
      <p class="text-sm text-ink-mute">等第一篇文章出现，这里就会热闹起来</p>
    </div>

    <!-- 嵌套路由：详情弹窗覆盖在当前列表之上，关闭后保留滚动位置 -->
    <RouterView />
  </section>
</template>
