import { reactive } from 'vue'

export interface ToastItem {
  id: number
  type: 'error' | 'success' | 'info'
  message: string
}

export const toasts = reactive<ToastItem[]>([])
let toastSeq = 0

function pushToast(type: ToastItem['type'], message: string) {
  const id = ++toastSeq
  toasts.push({ id, type, message: message || '操作失败' })
  window.setTimeout(() => {
    const index = toasts.findIndex(item => item.id === id)
    if (index > -1) toasts.splice(index, 1)
  }, 3000)
}

export const toast = {
  error: (message: string) => pushToast('error', message),
  success: (message: string) => pushToast('success', message),
  info: (message: string) => pushToast('info', message),
}
