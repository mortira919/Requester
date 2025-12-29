import type { KeyValue } from '@/types'

// Replace {{variable}} with actual values from environment
export function replaceVariables(text: string, variables: KeyValue[]): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
    const variable = variables.find(
      (v) => v.enabled && v.key.toLowerCase() === varName.toLowerCase()
    )
    return variable ? variable.value : match
  })
}

// Get all variable names used in text
export function extractVariables(text: string): string[] {
  const matches = text.match(/\{\{(\w+)\}\}/g) || []
  return [...new Set(matches.map((m) => m.slice(2, -2)))]
}

// Check if text contains any variables
export function hasVariables(text: string): boolean {
  return /\{\{(\w+)\}\}/.test(text)
}
