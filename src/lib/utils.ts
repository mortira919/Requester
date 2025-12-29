import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

export function formatMs(ms: number): string {
  if (ms < 1000) return `${ms} ms`
  return `${(ms / 1000).toFixed(2)} s`
}

export function getStatusColor(status: number): string {
  if (status >= 200 && status < 300) return 'text-green-500'
  if (status >= 300 && status < 400) return 'text-yellow-500'
  if (status >= 400 && status < 500) return 'text-orange-500'
  if (status >= 500) return 'text-red-500'
  return 'text-gray-500'
}

export function getMethodColor(method: string): string {
  const colors: Record<string, string> = {
    GET: 'text-green-500',
    POST: 'text-blue-500',
    PUT: 'text-yellow-500',
    DELETE: 'text-red-500',
    PATCH: 'text-purple-500',
    HEAD: 'text-gray-500',
    OPTIONS: 'text-cyan-500',
  }
  return colors[method] || 'text-gray-500'
}

export function tryParseJson(str: string): unknown {
  try {
    return JSON.parse(str)
  } catch {
    return null
  }
}

export function formatJson(str: string): string {
  const parsed = tryParseJson(str)
  if (parsed) {
    return JSON.stringify(parsed, null, 2)
  }
  return str
}
