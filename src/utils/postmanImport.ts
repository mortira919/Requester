import type { Collection, HttpRequest, HttpMethod, KeyValue } from '@/types'

// Postman collection v2.1 types
interface PostmanCollection {
  info: {
    name: string
    schema: string
  }
  item: PostmanItem[]
  variable?: PostmanVariable[]
}

interface PostmanItem {
  name: string
  request?: PostmanRequest
  item?: PostmanItem[] // Folders
}

interface PostmanRequest {
  method: string
  header?: PostmanHeader[]
  body?: PostmanBody
  url: PostmanUrl | string
}

interface PostmanHeader {
  key: string
  value: string
  disabled?: boolean
}

interface PostmanBody {
  mode: 'raw' | 'formdata' | 'urlencoded' | 'none'
  raw?: string
  options?: {
    raw?: {
      language?: string
    }
  }
}

interface PostmanUrl {
  raw: string
  host?: string[]
  path?: string[]
  query?: PostmanQuery[]
}

interface PostmanQuery {
  key: string
  value: string
  disabled?: boolean
}

interface PostmanVariable {
  key: string
  value: string
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15)
}

function parsePostmanUrl(url: PostmanUrl | string): { url: string; params: KeyValue[] } {
  if (typeof url === 'string') {
    return { url, params: [] }
  }

  const params: KeyValue[] = (url.query || []).map(q => ({
    id: generateId(),
    key: q.key,
    value: q.value,
    enabled: !q.disabled,
  }))

  return { url: url.raw, params }
}

function parsePostmanHeaders(headers?: PostmanHeader[]): KeyValue[] {
  if (!headers) return []
  return headers.map(h => ({
    id: generateId(),
    key: h.key,
    value: h.value,
    enabled: !h.disabled,
  }))
}

function parsePostmanBody(body?: PostmanBody): { body: string; bodyType: HttpRequest['bodyType'] } {
  if (!body || body.mode === 'none') {
    return { body: '', bodyType: 'none' }
  }

  if (body.mode === 'raw') {
    const isJson = body.options?.raw?.language === 'json'
    return {
      body: body.raw || '',
      bodyType: isJson ? 'json' : 'text',
    }
  }

  return { body: '', bodyType: 'none' }
}

function flattenItems(items: PostmanItem[], prefix: string = ''): PostmanItem[] {
  const result: PostmanItem[] = []

  for (const item of items) {
    if (item.request) {
      result.push({
        ...item,
        name: prefix ? `${prefix}/${item.name}` : item.name,
      })
    }
    if (item.item) {
      result.push(...flattenItems(item.item, prefix ? `${prefix}/${item.name}` : item.name))
    }
  }

  return result
}

export function parsePostmanCollection(json: string): Collection {
  const data: PostmanCollection = JSON.parse(json)

  // Flatten nested folders into a single list
  const flatItems = flattenItems(data.item)

  const requests: HttpRequest[] = flatItems
    .filter(item => item.request)
    .map(item => {
      const req = item.request!
      const { url, params } = parsePostmanUrl(req.url)
      const headers = parsePostmanHeaders(req.header)
      const { body, bodyType } = parsePostmanBody(req.body)

      return {
        id: generateId(),
        name: item.name,
        method: (req.method || 'GET').toUpperCase() as HttpMethod,
        url,
        headers,
        params,
        body,
        bodyType,
      }
    })

  return {
    id: generateId(),
    name: data.info.name || 'Imported Collection',
    requests,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

export function isValidPostmanCollection(json: string): boolean {
  try {
    const data = JSON.parse(json)
    return (
      data.info &&
      data.info.schema &&
      data.info.schema.includes('schema.getpostman.com') &&
      Array.isArray(data.item)
    )
  } catch {
    return false
  }
}
