import { request } from './http'
import type { User } from './types'

/** GET /api/user/login?userId=xxx */
export function login(userId: string | number) {
  return request.get<User | null>('/user/login', { userId: String(userId) })
}

/** GET /api/user/get/login，未登录时返回 data: null */
export function getLoginUser() {
  return request.get<User | null>('/user/get/login')
}
