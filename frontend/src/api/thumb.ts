import { request } from './http'
import type { DoThumbRequest, EntityId } from './types'

/** POST /api/thumb/do */
export function doThumb(blogId: EntityId) {
  const body: DoThumbRequest = { blogId }
  return request.post<boolean>('/thumb/do', body)
}

/** POST /api/thumb/undo */
export function undoThumb(blogId: EntityId) {
  const body: DoThumbRequest = { blogId }
  return request.post<boolean>('/thumb/undo', body)
}
