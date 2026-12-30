import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getBlogDetail, getBlogList } from '@/api/blog'
import type { BlogVO } from '@/api/types'

export const useBlogStore = defineStore('blog', () => {
  const blogs = ref<BlogVO[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')
  const detailCache = ref<Record<string, BlogVO>>({})

  async function fetchList(force = false) {
    if (loading.value) return
    if (loaded.value && !force) return
    loading.value = true
    error.value = ''
    try {
      const data = await getBlogList()
      blogs.value = data ?? []
      loaded.value = true
    } catch (e) {
      error.value = e instanceof Error && e.message ? e.message : '博客列表加载失败'
    } finally {
      loading.value = false
    }
  }

  function getCachedDetail(blogId: number | string) {
    return detailCache.value[String(blogId)]
  }

  async function fetchDetail(blogId: number | string, force = false) {
    const key = String(blogId)
    const cached = detailCache.value[key]
    if (cached && !force) return cached
    const data = await getBlogDetail(blogId)
    if (data) {
      detailCache.value = { ...detailCache.value, [key]: data }
    }
    return data
  }

  /** 点赞状态变更后同步列表与详情缓存，保证多处展示一致 */
  function updateThumb(blogId: number | string, hasThumb: boolean, thumbCount: number) {
    const key = String(blogId)
    const item = blogs.value.find(blog => String(blog.id) === key)
    if (item) {
      item.hasThumb = hasThumb
      item.thumbCount = thumbCount
    }
    const cached = detailCache.value[key]
    if (cached) {
      cached.hasThumb = hasThumb
      cached.thumbCount = thumbCount
    }
  }

  return {
    blogs,
    loading,
    loaded,
    error,
    detailCache,
    fetchList,
    getCachedDetail,
    fetchDetail,
    updateThumb,
  }
})
