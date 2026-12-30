import axios, { AxiosError, type AxiosRequestConfig } from 'axios'
import { ref } from 'vue'
import type { BaseResponse } from './types'
import { toast } from '@/composables/toast'

export class ApiError extends Error {
  code: number

  constructor(code: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
}

/** 进行中的请求数，ApiLoader 用它显示顶部进度条 */
export const pendingRequests = ref(0)

let unauthorizedHandler: (() => void) | null = null

/** 应用启动时注册：清理用户状态并打开登录弹窗 */
export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler
}

const LOGIN_ERROR_CODES = new Set([40100, 40101])

const service = axios.create({
  // 默认走 Vite 代理（同源 /api）；如需直连后端，设置 VITE_API_BASE_URL=http://localhost:8080/api
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  withCredentials: true,
})

service.interceptors.request.use((config) => {
  pendingRequests.value += 1
  return config
})

service.interceptors.response.use(
  (response) => {
    pendingRequests.value = Math.max(0, pendingRequests.value - 1)
    const body = response.data as BaseResponse<unknown> | undefined
    if (!body || typeof body.code !== 'number') {
      const error = new ApiError(-1, '响应格式异常')
      toast.error(error.message)
      throw error
    }
    if (body.code !== 0) {
      const error = new ApiError(body.code, body.message || '操作失败')
      if (LOGIN_ERROR_CODES.has(body.code)) {
        unauthorizedHandler?.()
      } else {
        toast.error(error.message)
      }
      throw error
    }
    return body.data as never
  },
  (error: AxiosError<BaseResponse<unknown>>) => {
    pendingRequests.value = Math.max(0, pendingRequests.value - 1)
    const status = error.response?.status
    if (status === 401) {
      unauthorizedHandler?.()
      throw new ApiError(401, '未登录')
    }
    let message = error.response?.data?.message || ''
    if (!message) {
      message = error.code === 'ECONNABORTED' ? '请求超时，请稍后重试' : '网络异常，请确认后端服务已启动'
    }
    toast.error(message)
    throw new ApiError(status ?? -1, message)
  },
)

function unwrap<T>(promise: Promise<unknown>): Promise<T> {
  return promise as Promise<T>
}

export const request = {
  get<T>(url: string, params?: Record<string, unknown>, config?: AxiosRequestConfig): Promise<T> {
    return unwrap<T>(service.get(url, { params, ...config }))
  },
  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return unwrap<T>(service.post(url, data, config))
  },
}
