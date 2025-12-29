import { useState, useMemo, type ReactNode } from 'react'
import { Copy, Check, ChevronDown, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface JsonViewerProps {
  data: string
  className?: string
}

// Syntax highlighting for JSON
function highlightJson(json: string): ReactNode[] {
  const elements: ReactNode[] = []
  let key = 0

  // Regex patterns for different JSON tokens
  const patterns = [
    { regex: /"([^"\\]|\\.)*"(?=\s*:)/g, className: 'text-purple-400' }, // keys
    { regex: /"([^"\\]|\\.)*"(?!\s*:)/g, className: 'text-green-400' }, // string values
    { regex: /\b(true|false)\b/g, className: 'text-yellow-400' }, // booleans
    { regex: /\bnull\b/g, className: 'text-red-400' }, // null
    { regex: /-?\d+\.?\d*(?:[eE][+-]?\d+)?/g, className: 'text-blue-400' }, // numbers
    { regex: /[{}\[\]]/g, className: 'text-gray-400' }, // brackets
    { regex: /[,:]/g, className: 'text-gray-500' }, // punctuation
  ]

  // Simple tokenizer - split and highlight
  let lastIndex = 0
  const tokens: { start: number; end: number; className: string }[] = []

  patterns.forEach(({ regex, className }) => {
    let match
    const re = new RegExp(regex.source, 'g')
    while ((match = re.exec(json)) !== null) {
      tokens.push({
        start: match.index,
        end: match.index + match[0].length,
        className,
      })
    }
  })

  // Sort tokens by position
  tokens.sort((a, b) => a.start - b.start)

  // Build elements
  tokens.forEach((token) => {
    if (token.start > lastIndex) {
      elements.push(
        <span key={key++}>{json.slice(lastIndex, token.start)}</span>
      )
    }
    if (token.start >= lastIndex) {
      elements.push(
        <span key={key++} className={token.className}>
          {json.slice(token.start, token.end)}
        </span>
      )
      lastIndex = token.end
    }
  })

  if (lastIndex < json.length) {
    elements.push(<span key={key++}>{json.slice(lastIndex)}</span>)
  }

  return elements
}

export function JsonViewer({ data, className }: JsonViewerProps) {
  const [copied, setCopied] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const { formatted, isValid } = useMemo(() => {
    try {
      const parsed = JSON.parse(data)
      return {
        formatted: JSON.stringify(parsed, null, 2),
        isValid: true,
      }
    } catch {
      return {
        formatted: data,
        isValid: false,
      }
    }
  }, [data])

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(formatted)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const lineCount = formatted.split('\n').length

  return (
    <div className={cn('relative', className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {isValid && lineCount > 10 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? (
                <ChevronRight className="h-3 w-3 mr-1" />
              ) : (
                <ChevronDown className="h-3 w-3 mr-1" />
              )}
              {collapsed ? 'Expand' : 'Collapse'}
            </Button>
          )}
          <span className="text-xs text-muted-foreground">
            {lineCount} lines
          </span>
        </div>
        <Button variant="ghost" size="sm" className="h-6" onClick={copyToClipboard}>
          {copied ? (
            <Check className="h-3 w-3 mr-1" />
          ) : (
            <Copy className="h-3 w-3 mr-1" />
          )}
          {copied ? 'Copied!' : 'Copy'}
        </Button>
      </div>

      {/* JSON content */}
      <div
        className={cn(
          'bg-muted/30 rounded-lg p-4 overflow-auto font-mono text-sm',
          collapsed && 'max-h-32'
        )}
      >
        {isValid ? (
          <pre className="whitespace-pre-wrap break-words">
            {highlightJson(formatted)}
          </pre>
        ) : (
          <pre className="whitespace-pre-wrap break-words text-foreground">
            {formatted}
          </pre>
        )}
      </div>
    </div>
  )
}
