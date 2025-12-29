import { useState } from 'react'
import { Sparkles, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useStore } from '@/store/useStore'
import type { HttpMethod } from '@/types'

// Simple AI-like request parser (local, no API needed)
function parseRequestDescription(description: string): {
  method: HttpMethod
  url: string
  headers: { key: string; value: string }[]
  body: string
  bodyType: 'none' | 'json' | 'text'
} | null {
  const desc = description.toLowerCase()

  // Detect HTTP method
  let method: HttpMethod = 'GET'
  if (desc.includes('create') || desc.includes('post') || desc.includes('add') || desc.includes('submit')) {
    method = 'POST'
  } else if (desc.includes('update') || desc.includes('put') || desc.includes('edit') || desc.includes('modify')) {
    method = 'PUT'
  } else if (desc.includes('delete') || desc.includes('remove')) {
    method = 'DELETE'
  } else if (desc.includes('patch')) {
    method = 'PATCH'
  }

  // Extract URL patterns
  let url = ''
  const urlPatterns = [
    // Direct URL
    /(https?:\/\/[^\s]+)/i,
    // API endpoints
    /(?:to|from|at|endpoint)\s+([\/\w\-\.]+)/i,
    // Domain patterns
    /(\w+\.(?:com|io|org|net|dev|api)[\/\w\-]*)/i,
  ]

  for (const pattern of urlPatterns) {
    const match = description.match(pattern)
    if (match) {
      url = match[1]
      if (!url.startsWith('http')) {
        url = 'https://' + url
      }
      break
    }
  }

  // Build default URL if not found
  if (!url) {
    // Extract resource name
    const resourcePatterns = [
      /(?:get|fetch|create|update|delete|list|show)\s+(?:all\s+)?(\w+)/i,
      /(\w+)\s+(?:list|data|info|details)/i,
    ]

    for (const pattern of resourcePatterns) {
      const match = description.match(pattern)
      if (match) {
        const resource = match[1].toLowerCase()
        url = `https://api.example.com/${resource}`
        break
      }
    }
  }

  if (!url) {
    url = 'https://api.example.com/endpoint'
  }

  // Default headers
  const headers: { key: string; value: string }[] = []

  if (method !== 'GET') {
    headers.push({ key: 'Content-Type', value: 'application/json' })
  }

  // Check for auth mentions
  if (desc.includes('auth') || desc.includes('token') || desc.includes('bearer')) {
    headers.push({ key: 'Authorization', value: 'Bearer {{token}}' })
  }

  // Generate sample body for POST/PUT/PATCH
  let body = ''
  let bodyType: 'none' | 'json' | 'text' = 'none'

  if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
    bodyType = 'json'

    // Try to infer fields from description
    const fields: Record<string, string> = {}

    // Common field patterns
    if (desc.includes('user')) {
      fields.name = 'John Doe'
      fields.email = 'john@example.com'
    }
    if (desc.includes('email')) {
      fields.email = 'user@example.com'
    }
    if (desc.includes('password')) {
      fields.password = 'your-password'
    }
    if (desc.includes('name')) {
      fields.name = 'Example Name'
    }
    if (desc.includes('title')) {
      fields.title = 'Example Title'
    }
    if (desc.includes('message') || desc.includes('text') || desc.includes('content')) {
      fields.content = 'Example content'
    }

    if (Object.keys(fields).length === 0) {
      fields.key = 'value'
    }

    body = JSON.stringify(fields, null, 2)
  }

  return { method, url, headers, body, bodyType }
}

interface AiRequestGeneratorProps {
  onGenerate?: () => void
}

export function AiRequestGenerator({ onGenerate }: AiRequestGeneratorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [description, setDescription] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')

  const { activeCollectionId, createRequest, collections, updateRequest } = useStore()

  const handleGenerate = async () => {
    if (!description.trim() || !activeCollectionId) return

    setIsGenerating(true)
    setError('')

    // Simulate AI processing delay
    await new Promise((resolve) => setTimeout(resolve, 500))

    try {
      const result = parseRequestDescription(description)

      if (!result) {
        throw new Error('Could not parse request description')
      }

      // Create new request
      createRequest(activeCollectionId, description.slice(0, 30) + (description.length > 30 ? '...' : ''))

      // Get the newly created request
      const collection = collections.find((c) => c.id === activeCollectionId)
      const newRequest = collection?.requests[collection.requests.length - 1]

      if (newRequest) {
        // Update with generated data
        updateRequest(activeCollectionId, newRequest.id, {
          method: result.method,
          url: result.url,
          headers: result.headers.map((h, i) => ({
            id: String(i),
            key: h.key,
            value: h.value,
            enabled: true,
          })),
          body: result.body,
          bodyType: result.bodyType,
        })
      }

      setDescription('')
      setIsOpen(false)
      onGenerate?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate request')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Sparkles className="h-4 w-4" />
          AI Generate
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Request Generator
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">
              Describe your request in plain English:
            </label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., GET users from api.example.com with auth token"
              onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
            <p className="font-medium mb-2">Examples:</p>
            <ul className="space-y-1">
              <li>"Get all users from api.example.com"</li>
              <li>"Create a new user with name and email"</li>
              <li>"Delete post with authorization"</li>
              <li>"Update user profile at /users/123"</li>
            </ul>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={!description.trim() || !activeCollectionId || isGenerating}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate Request
                </>
              )}
            </Button>
          </div>

          {!activeCollectionId && (
            <p className="text-xs text-muted-foreground text-center">
              Please select or create a collection first
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
