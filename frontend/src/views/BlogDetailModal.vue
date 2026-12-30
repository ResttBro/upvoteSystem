<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useBlogStore } from '@/stores/blog'
import { useThumbStore } from '@/stores/thumb'
import { ApiError } from '@/api/http'
import { useVisitHistory } from '@/composables/useVisitHistory'
import { formatDateTime } from '@/utils/format'
import type { BlogVO } from '@/api/types'
import ApiLoader from '@/components/ApiLoader.vue'
import ThumbButton from '@/components/ThumbButton.vue'

const props = defineProps<{ id: string }>()

const router = useRouter()
const blogStore = useBlogStore()
const thumbStore = useThumbStore()
const { recordVisit } = useVisitHistory()

const cached = blogStore.getCachedDetail(props.id)
const blog = ref<BlogVO | null>(cached ?? null)
const loading = ref(false)
const error = ref('')
const coverFailed = ref(false)
let requestSeq = 0

async function loadBlog(id: string) {
  const seq = ++requestSeq
  const cachedBlog = blogStore.getCachedDetail(id)
  blog.value = cachedBlog ?? null
  error.value = ''
  loading.value = true
  try {
    const data = await blogStore.fetchDetail(id, true)
    if (seq !== requestSeq) return
    if (!data) {
      error.value = '文章不存在或已被删除'
      blog.value = null
      return
    }
    blog.value = data
    recordVisit(data)
  } catch (e) {
    if (seq !== requestSeq) return
    if (!cachedBlog) {
      error.value = e instanceof ApiError ? e.message : '加载失败，请稍后重试'
      blog.value = null
    }
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

watch(
  () => props.id,
  (id) => {
    if (id) void loadBlog(id)
  },
  { immediate: true },
)

watch(
  blog,
  (value) => {
    coverFailed.value = false
    if (value) thumbStore.syncFromBlog(value)
  },
  { immediate: true },
)

const coverUrl = computed(() => (!coverFailed.value && blog.value?.coverImg ? blog.value.coverImg : ''))
const publishedAt = computed(() => formatDateTime(blog.value?.createTime))
const initial = computed(() => (blog.value?.title || '博').trim().charAt(0).toUpperCase())

interface Block {
  type: 'text' | 'image'
  text?: string
  src?: string
  alt?: string
}

const IMAGE_RE = /^!\[([^\]]*)\]\((\S+?)\)$/

/** 将正文按空行拆成段落与图片；与封面重复的图片不再重复展示 */
const blocks = computed<Block[]>(() => {
  const raw = (blog.value?.content ?? '').replace(/<[^>]+>/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  if (!raw) return [{ type: 'text', text: '暂无内容' }]
  const result: Block[] = []
  for (const part of raw.split(/\n{2,}/)) {
    const matched = part.trim().match(IMAGE_RE)
    if (matched) {
      const src = matched[2]
      if (src === blog.value?.coverImg) continue
      result.push({ type: 'image', src, alt: matched[1] || blog.value?.title || '' })
    } else {
      result.push({ type: 'text', text: part.replace(/!\[([^\]]*)\]\((\S+?)\)/g, '$1').trim() })
    }
  }
  return result
})

function close() {
  void router.push({ name: 'home' })
}

function retry() {
  void loadBlog(props.id)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') close()
}

onMounted(() => {
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown)
  requestSeq += 1
})
</script>

<template>
  <Teleport to="body">
    <div
      class="modal-mask z-40 items-start overflow-y-auto sm:items-center"
      @click.self="close"
    >
      <div
        class="modal-panel animate-rise my-6 w-full max-w-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
      >
        <div class="flex items-center justify-end px-5 pt-4 sm:px-8">
          <button type="button" class="icon-btn -mr-2" aria-label="关闭详情" @click="close">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div class="max-h-[calc(100vh-7rem)] overflow-y-auto px-6 pb-10 pt-2 sm:px-10">
          <ApiLoader v-if="loading && !blog" inline text="正在展开文章…" />

          <div v-else-if="error && !blog" class="py-14 text-center">
            <p class="font-serif text-lg font-semibold text-ink">内容暂时走丢了</p>
            <p class="mt-2 text-sm text-ink-mute">{{ error }}</p>
            <button type="button" class="btn-primary mt-5" @click="retry">重新加载</button>
          </div>

          <article v-else-if="blog" class="space-y-6">
            <header class="space-y-4">
              <h2
                id="detail-title"
                class="font-serif text-2xl font-semibold leading-[1.35] tracking-tight text-ink sm:text-[30px]"
              >
                {{ blog.title }}
              </h2>
              <div class="flex flex-wrap items-center justify-between gap-3">
                <span v-if="publishedAt" class="text-xs tracking-wide text-ink-mute">发布于 {{ publishedAt }}</span>
                <ThumbButton :blog-id="blog.id" size="md" class="ml-auto" />
              </div>
            </header>

            <div class="h-44 w-full overflow-hidden rounded-xl bg-ink/[0.05] sm:h-64">
              <img
                v-if="coverUrl"
                :src="coverUrl"
                :alt="blog.title"
                class="h-full w-full object-cover"
                @error="coverFailed = true"
              />
              <div v-else class="flex h-full w-full items-center justify-center bg-[#EFEBE2]">
                <span class="font-serif text-5xl text-ink/20" aria-hidden="true">{{ initial }}</span>
              </div>
            </div>

            <div class="space-y-5">
              <template v-for="(block, index) in blocks" :key="index">
                <p
                  v-if="block.type === 'text'"
                  class="whitespace-pre-wrap break-words font-serif text-[16px] leading-[1.95] text-ink-soft"
                >
                  {{ block.text }}
                </p>
                <figure v-else class="overflow-hidden rounded-xl bg-ink/[0.04]">
                  <img :src="block.src" :alt="block.alt" loading="lazy" class="h-auto w-full object-cover" />
                </figure>
              </template>
            </div>

            <div class="flex items-center justify-center gap-3 pt-1 text-ink-faint" aria-hidden="true">
              <span class="h-px w-8 bg-ink/10" />
              <span class="font-serif text-xs tracking-[0.3em]">完</span>
              <span class="h-px w-8 bg-ink/10" />
            </div>

            <div v-if="loading" class="flex items-center justify-center gap-2 text-xs text-ink-mute">
              <span class="h-3 w-3 animate-spin rounded-full border border-ink/10 border-t-primary" aria-hidden="true" />
              正在同步最新内容…
            </div>
          </article>
        </div>
      </div>
    </div>
  </Teleport>
</template>
