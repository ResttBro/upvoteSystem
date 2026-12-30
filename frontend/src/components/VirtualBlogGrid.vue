<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { BlogVO } from '@/api/types'
import BlogCard from './BlogCard.vue'

const props = defineProps<{ blogs: BlogVO[] }>()

const GAP = 24
/** 与 BlogCard 底部信息区高度一致 */
const CARD_INFO_HEIGHT = 166
/** 视口上下各多渲染的行数，减少滚动白屏 */
const OVERSCAN = 2

const containerRef = ref<HTMLElement | null>(null)
const containerWidth = ref(0)
const containerTop = ref(0)
const scrollY = ref(0)
const viewportHeight = ref(0)
let resizeObserver: ResizeObserver | null = null

const columns = computed(() => {
  if (containerWidth.value >= 1024) return 4
  if (containerWidth.value >= 640) return 2
  return 1
})

const cardWidth = computed(() =>
  Math.max(0, (containerWidth.value - GAP * (columns.value - 1)) / columns.value),
)

/** 封面 16:9 + 信息区固定高度 + 行间距 */
const cardHeight = computed(() =>
  cardWidth.value > 0 ? (cardWidth.value * 9) / 16 + CARD_INFO_HEIGHT : 0,
)
const rowHeight = computed(() => cardHeight.value + GAP)

const rows = computed(() => {
  const result: BlogVO[][] = []
  const step = columns.value
  for (let i = 0; i < props.blogs.length; i += step) {
    result.push(props.blogs.slice(i, i + step))
  }
  return result
})

const totalHeight = computed(() =>
  rows.value.length ? rows.value.length * rowHeight.value - GAP : 0,
)

const startRow = computed(() => {
  if (!rowHeight.value) return 0
  const relative = scrollY.value - containerTop.value
  return Math.max(0, Math.floor(relative / rowHeight.value) - OVERSCAN)
})

const endRow = computed(() => {
  if (!rowHeight.value) return 0
  const relative = scrollY.value + viewportHeight.value - containerTop.value
  return Math.min(rows.value.length, Math.ceil(relative / rowHeight.value) + OVERSCAN)
})

const offsetTop = computed(() => Math.max(0, startRow.value) * rowHeight.value)

const visibleRows = computed(() => {
  const start = Math.max(0, startRow.value)
  const end = Math.max(start, endRow.value)
  return rows.value.slice(start, end).map((row, index) => ({ row, key: start + index }))
})

function updateLayout() {
  const el = containerRef.value
  if (!el) return
  containerWidth.value = el.clientWidth
  containerTop.value = el.getBoundingClientRect().top + window.scrollY
  viewportHeight.value = window.innerHeight
  scrollY.value = window.scrollY
}

function onScroll() {
  scrollY.value = window.scrollY
  // 列表上方内容（如“最近浏览”）高度变化时，滚动时同步修正容器偏移
  const el = containerRef.value
  if (el) containerTop.value = el.getBoundingClientRect().top + window.scrollY
}

function onResize() {
  updateLayout()
}

onMounted(() => {
  updateLayout()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  if (containerRef.value && 'ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(updateLayout)
    resizeObserver.observe(containerRef.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  resizeObserver?.disconnect()
  resizeObserver = null
})

watch(
  () => props.blogs,
  async () => {
    await nextTick()
    updateLayout()
  },
)
</script>

<template>
  <div ref="containerRef" class="relative" :style="{ height: `${totalHeight}px` }">
    <div
      v-if="visibleRows.length"
      class="absolute inset-x-0 top-0"
      :style="{ transform: `translateY(${offsetTop}px)` }"
    >
      <div
        v-for="item in visibleRows"
        :key="item.key"
        :style="{ height: `${rowHeight - GAP}px`, marginBottom: `${GAP}px` }"
      >
        <div
          class="grid h-full"
          :style="{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: `${GAP}px` }"
        >
          <BlogCard
            v-for="blog in item.row"
            :key="blog.id"
            :blog="blog"
          />
        </div>
      </div>
    </div>
  </div>
</template>
