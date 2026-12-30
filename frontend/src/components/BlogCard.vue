<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { BlogVO } from '@/api/types'
import { useThumbStore } from '@/stores/thumb'
import { formatDate, stripHtml } from '@/utils/format'
import ThumbButton from './ThumbButton.vue'

const props = defineProps<{ blog: BlogVO }>()

const router = useRouter()
const thumbStore = useThumbStore()
const coverFailed = ref(false)

// 卡片挂载或数据替换时同步点赞基准状态
watch(
  () => props.blog,
  (blog) => {
    coverFailed.value = false
    thumbStore.syncFromBlog(blog)
  },
  { immediate: true },
)

const summary = computed(() => stripHtml(props.blog.content) || '暂无摘要')
const coverUrl = computed(() => (!coverFailed.value && props.blog.coverImg ? props.blog.coverImg : ''))
const smallCoverUrl = computed(() => {
  const url = coverUrl.value
  return url.startsWith('/photos/') ? url.replace(/\.jpg$/, '-800.jpg') : ''
})
const srcset = computed(() =>
  smallCoverUrl.value ? `${smallCoverUrl.value} 800w, ${coverUrl.value} 1600w` : undefined,
)
const coverSrc = computed(() => smallCoverUrl.value || coverUrl.value)
const sizes = '(min-width: 1024px) 300px, (min-width: 640px) 50vw, 100vw'
const initial = computed(() => (props.blog.title || '博').trim().charAt(0).toUpperCase())
const publishedAt = computed(() => formatDate(props.blog.createTime))

function openDetail() {
  void router.push({ name: 'blog-detail', params: { id: String(props.blog.id) } })
}
</script>

<template>
  <article
    class="card group flex h-full cursor-pointer flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    role="button"
    tabindex="0"
    :aria-label="`查看博客：${blog.title}`"
    :data-blog-id="blog.id"
    @click="openDetail"
    @keydown.enter="openDetail"
    @keydown.space.prevent="openDetail"
  >
    <!-- 封面固定 16:9，避免虚拟滚动行高抖动 -->
    <div class="aspect-video w-full shrink-0 overflow-hidden bg-ink/[0.05]">
      <img
        v-if="coverUrl"
        :src="coverSrc"
        :srcset="srcset"
        :sizes="sizes"
        :alt="blog.title"
        loading="lazy"
        decoding="async"
        class="h-full w-full object-cover"
        @error="coverFailed = true"
      />
      <div v-else class="flex h-full w-full items-center justify-center bg-[#EFEBE2]">
        <span class="font-serif text-3xl text-ink/20" aria-hidden="true">{{ initial }}</span>
      </div>
    </div>

    <!-- 固定信息区高度 166px，与 VirtualBlogGrid 的行高计算保持一致 -->
    <div class="flex h-[166px] shrink-0 flex-col px-4 pb-3.5 pt-3.5">
      <h3 class="line-clamp-2 h-12 font-serif text-[16px] font-semibold leading-6 tracking-tight text-ink">
        <span class="underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-200 group-hover:decoration-ink/50">
          {{ blog.title }}
        </span>
      </h3>
      <p class="mt-1.5 line-clamp-2 h-10 text-[13px] leading-5 text-ink-mute">
        {{ summary }}
      </p>
      <div class="mt-3 flex h-8 items-center justify-between gap-2">
        <ThumbButton :blog-id="blog.id" />
        <time v-if="publishedAt" class="shrink-0 whitespace-nowrap text-[11px] tabular-nums tracking-wide text-ink-mute">{{ publishedAt }}</time>
      </div>
    </div>
  </article>
</template>
