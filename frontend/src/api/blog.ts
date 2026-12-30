import { request } from './http'
import type { BlogVO } from './types'

/** GET /api/blog/list */
export function getBlogList() {
  return request.get<BlogVO[]>('/blog/list')
}

/** GET /api/blog/get?blogId=xxx */
export function getBlogDetail(blogId: number | string) {
  return request.get<BlogVO>('/blog/get', { blogId: String(blogId) })
}
