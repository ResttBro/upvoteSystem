import { defineStore } from 'pinia'
import { reactive } from 'vue'
import { doThumb, undoThumb } from '@/api/thumb'
import type { BlogVO } from '@/api/types'
import { toast } from '@/composables/toast'
import { useBlogStore } from './blog'
import { useUserStore } from './user'

interface ThumbState {
  hasThumb: boolean
  count: number
}

/** 连续点击合并为一次请求 */
const DEBOUNCE_MS = 350

export const useThumbStore = defineStore('thumb', () => {
  /** 服务端已确认的状态 */
  const server = reactive<Record<string, ThumbState>>({})
  /** 本地期望状态（乐观更新） */
  const desired = reactive<Record<string, boolean>>({})
  const inFlight = reactive<Record<string, boolean>>({})
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  const blogStore = useBlogStore()

  function keyOf(blogId: number | string) {
    return String(blogId)
  }

  /** 列表/详情数据到达时写入基准状态；有待处理点击时不覆盖 */
  function syncFromBlog(blog: Pick<BlogVO, 'id' | 'thumbCount' | 'hasThumb'>) {
    const key = keyOf(blog.id)
    if (inFlight[key] || timers.has(key)) return
    const hasThumb = Boolean(blog.hasThumb)
    server[key] = { hasThumb, count: Math.max(0, blog.thumbCount ?? 0) }
    desired[key] = hasThumb
  }

  /** 组件展示用的实时状态：已确认状态 + 未提交的乐观变更 */
  function stateOf(blogId: number | string): ThumbState {
    const key = keyOf(blogId)
    const base = server[key]
    if (!base) return { hasThumb: false, count: 0 }
    const want = desired[key] ?? base.hasThumb
    const delta = want === base.hasThumb ? 0 : want ? 1 : -1
    return { hasThumb: want, count: Math.max(0, base.count + delta) }
  }

  function isInFlight(blogId: number | string) {
    return Boolean(inFlight[keyOf(blogId)])
  }

  function toggle(blogId: number | string) {
    const userStore = useUserStore()
    if (!userStore.requireLogin()) return

    const key = keyOf(blogId)
    if (inFlight[key]) return
    if (!server[key]) {
      server[key] = { hasThumb: false, count: 0 }
      desired[key] = false
    }

    const next = !stateOf(blogId).hasThumb
    desired[key] = next
    blogStore.updateThumb(blogId, next, stateOf(blogId).count)

    const pending = timers.get(key)
    if (pending) clearTimeout(pending)
    timers.set(
      key,
      setTimeout(() => {
        timers.delete(key)
        void flush(blogId)
      }, DEBOUNCE_MS),
    )
  }

  async function flush(blogId: number | string) {
    const key = keyOf(blogId)
    if (inFlight[key]) return
    const base = server[key]
    const want = desired[key]
    // 连续点击后回到原状态，无需请求
    if (!base || want === undefined || want === base.hasThumb) return

    inFlight[key] = true
    try {
      if (want) {
        await doThumb(blogId)
      } else {
        await undoThumb(blogId)
      }
      const count = Math.max(0, base.count + (want ? 1 : -1))
      server[key] = { hasThumb: want, count }
      blogStore.updateThumb(blogId, want, count)
    } catch {
      // 失败回滚到已确认状态，并重新校验登录态（session 可能过期）
      desired[key] = base.hasThumb
      blogStore.updateThumb(blogId, base.hasThumb, base.count)
      toast.info('点赞未生效，已恢复原状态')
      void useUserStore().fetchLoginUser()
    } finally {
      inFlight[key] = false
    }
  }

  return { syncFromBlog, stateOf, isInFlight, toggle }
})
