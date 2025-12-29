import type { Collection, HttpRequest } from '@/types'

// Export to native Requester format
export function exportToRequesterFormat(collection: Collection): string {
  return JSON.stringify(collection, null, 2)
}

// Export to Postman Collection v2.1 format
export function exportToPostmanFormat(collection: Collection): string {
  const postmanCollection = {
    info: {
      _postman_id: collection.id,
      name: collection.name,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    item: collection.requests.map((request) => convertRequestToPostman(request)),
  }

  return JSON.stringify(postmanCollection, null, 2)
}

function convertRequestToPostman(request: HttpRequest) {
  const url = parseUrl(request.url)

  return {
    name: request.name,
    request: {
      method: request.method,
      header: request.headers
        .filter((h) => h.enabled && h.key)
        .map((h) => ({
          key: h.key,
          value: h.value,
          type: 'text',
        })),
      url: {
        raw: request.url,
        protocol: url.protocol,
        host: url.host.split('.'),
        path: url.path.split('/').filter(Boolean),
        query: request.params
          .filter((p) => p.enabled && p.key)
          .map((p) => ({
            key: p.key,
            value: p.value,
          })),
      },
      body:
        request.bodyType !== 'none' && request.body
          ? {
              mode: request.bodyType === 'json' ? 'raw' : request.bodyType,
              raw: request.body,
              options:
                request.bodyType === 'json'
                  ? {
                      raw: {
                        language: 'json',
                      },
                    }
                  : undefined,
            }
          : undefined,
    },
    response: [],
  }
}

function parseUrl(urlString: string): { protocol: string; host: string; path: string } {
  try {
    const url = new URL(urlString)
    return {
      protocol: url.protocol.replace(':', ''),
      host: url.host,
      path: url.pathname,
    }
  } catch {
    return {
      protocol: 'https',
      host: urlString,
      path: '',
    }
  }
}

// Download file helper
export function downloadFile(content: string, filename: string, type = 'application/json') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export type ExportFormat = 'requester' | 'postman'

export function exportCollection(collection: Collection, format: ExportFormat) {
  const timestamp = new Date().toISOString().split('T')[0]

  if (format === 'postman') {
    const content = exportToPostmanFormat(collection)
    downloadFile(content, `${collection.name}_postman_${timestamp}.json`)
  } else {
    const content = exportToRequesterFormat(collection)
    downloadFile(content, `${collection.name}_${timestamp}.json`)
  }
}
