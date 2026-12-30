export function formatDateTime(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function formatDate(value: number | string | null | undefined): string {
  const full = formatDateTime(value)
  return full ? full.slice(0, 10) : ''
}

export function stripHtml(content: string | null | undefined): string {
  return (content ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}
