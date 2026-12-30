import { ref } from 'vue'
import type { BlogVO } from '@/api/types'

export interface VisitRecord {
  id: string
  title: string
  visitedAt: number
}

const STORAGE_KEY = 'upvote:blog-visits'
const MAX_RECORDS = 8

function readRecords(): VisitRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item): item is { id: string | number; title: string; visitedAt: number } =>
          !!item &&
          (typeof item.id === 'string' || typeof item.id === 'number') &&
          typeof item.title === 'string' &&
          typeof item.visitedAt === 'number',
      )
      .map(item => ({ id: String(item.id), title: item.title, visitedAt: item.visitedAt }))
      .slice(0, MAX_RECORDS)
  } catch {
    return []
  }
}

const visits = ref<VisitRecord[]>(readRecords())

export function useVisitHistory() {
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(visits.value))
    } catch {
      // 隐私模式或空间不足时忽略
    }
  }

  function recordVisit(blog: Pick<BlogVO, 'id' | 'title'>) {
    const id = String(blog.id)
    const next = visits.value.filter(item => item.id !== id)
    next.unshift({ id, title: blog.title, visitedAt: Date.now() })
    visits.value = next.slice(0, MAX_RECORDS)
    persist()
  }

  function clearVisits() {
    visits.value = []
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  /** 列表加载后清理已被删除博客的浏览记录 */
  function pruneVisits(validIds: Set<string>) {
    const next = visits.value.filter(item => validIds.has(item.id))
    if (next.length !== visits.value.length) {
      visits.value = next
      persist()
    }
  }

  return { visits, recordVisit, clearVisits, pruneVisits }
}
