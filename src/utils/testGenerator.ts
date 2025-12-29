import type { HttpRequest, HttpResponse } from '@/types'

export type TestFramework = 'jest' | 'pytest' | 'curl'

interface GenerateTestOptions {
  request: HttpRequest
  response: HttpResponse
  framework: TestFramework
  baseUrl?: string
}

function escapeString(str: string, quote: string = "'"): string {
  return str.replace(new RegExp(quote, 'g'), '\\' + quote)
}

function generateAssertions(response: HttpResponse, framework: 'jest' | 'pytest'): string[] {
  const assertions: string[] = []

  // Status assertion
  if (framework === 'jest') {
    assertions.push(`expect(response.status).toBe(${response.status});`)
  } else {
    assertions.push(`assert response.status_code == ${response.status}`)
  }

  // Try to parse JSON body for smart assertions
  try {
    const body = JSON.parse(response.body)
    if (typeof body === 'object' && body !== null) {
      if (framework === 'jest') {
        assertions.push(`const data = await response.json();`)
        // Add property checks for top-level keys
        Object.keys(body).slice(0, 5).forEach(key => {
          assertions.push(`expect(data).toHaveProperty('${key}');`)
        })
        // Add value check for simple values
        Object.entries(body).slice(0, 3).forEach(([key, value]) => {
          if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            const val = typeof value === 'string' ? `'${escapeString(value)}'` : value
            assertions.push(`expect(data.${key}).toBe(${val});`)
          }
        })
      } else {
        assertions.push(`data = response.json()`)
        Object.keys(body).slice(0, 5).forEach(key => {
          assertions.push(`assert '${key}' in data`)
        })
        Object.entries(body).slice(0, 3).forEach(([key, value]) => {
          if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            const val = typeof value === 'string' ? `'${escapeString(value)}'` : value
            assertions.push(`assert data['${key}'] == ${val}`)
          }
        })
      }
    }
  } catch {
    // Not JSON, just check status
  }

  return assertions
}

function buildUrl(request: HttpRequest): string {
  let url = request.url
  const enabledParams = request.params.filter(p => p.enabled && p.key)
  if (enabledParams.length > 0) {
    const searchParams = new URLSearchParams()
    enabledParams.forEach(p => searchParams.append(p.key, p.value))
    url += (url.includes('?') ? '&' : '?') + searchParams.toString()
  }
  return url
}

export function generateJestTest(options: GenerateTestOptions): string {
  const { request, response } = options
  const url = buildUrl(request)
  const headers = request.headers.filter(h => h.enabled && h.key)
  const testName = `${request.method} ${request.name || new URL(url).pathname}`

  let code = `describe('API Tests', () => {\n`
  code += `  test('${escapeString(testName)}', async () => {\n`

  // Build fetch options
  code += `    const response = await fetch('${url}', {\n`
  code += `      method: '${request.method}',\n`

  if (headers.length > 0) {
    code += `      headers: {\n`
    headers.forEach((h, i) => {
      code += `        '${h.key}': '${escapeString(h.value)}'${i < headers.length - 1 ? ',' : ''}\n`
    })
    code += `      },\n`
  }

  if (request.body && request.bodyType !== 'none') {
    if (request.bodyType === 'json') {
      code += `      body: JSON.stringify(${request.body}),\n`
    } else {
      code += `      body: '${escapeString(request.body)}',\n`
    }
  }

  code += `    });\n\n`

  // Assertions
  const assertions = generateAssertions(response, 'jest')
  assertions.forEach(a => {
    code += `    ${a}\n`
  })

  code += `  });\n`
  code += `});\n`

  return code
}

export function generatePytestTest(options: GenerateTestOptions): string {
  const { request, response } = options
  const url = buildUrl(request)
  const headers = request.headers.filter(h => h.enabled && h.key)
  const testName = `test_${request.method.toLowerCase()}_${(request.name || 'request').replace(/[^a-zA-Z0-9]/g, '_')}`

  let code = `import requests\nimport pytest\n\n`
  code += `def ${testName}():\n`
  code += `    """Test ${request.method} ${request.name || url}"""\n`
  code += `    url = '${url}'\n`

  if (headers.length > 0) {
    code += `    headers = {\n`
    headers.forEach(h => {
      code += `        '${h.key}': '${escapeString(h.value)}',\n`
    })
    code += `    }\n`
  }

  if (request.body && request.bodyType !== 'none') {
    if (request.bodyType === 'json') {
      code += `    payload = ${request.body}\n`
    } else {
      code += `    payload = '${escapeString(request.body)}'\n`
    }
  }

  // Make request
  const method = request.method.toLowerCase()
  let requestCall = `    response = requests.${method}(url`
  if (headers.length > 0) requestCall += `, headers=headers`
  if (request.body && request.bodyType !== 'none') {
    requestCall += request.bodyType === 'json' ? `, json=payload` : `, data=payload`
  }
  requestCall += `)\n\n`
  code += requestCall

  // Assertions
  const assertions = generateAssertions(response, 'pytest')
  assertions.forEach(a => {
    code += `    ${a}\n`
  })

  return code
}

export function generateCurl(options: GenerateTestOptions): string {
  const { request } = options
  const url = buildUrl(request)
  const headers = request.headers.filter(h => h.enabled && h.key)

  let cmd = `curl -X ${request.method}`

  headers.forEach(h => {
    cmd += ` \\\n  -H '${h.key}: ${escapeString(h.value)}'`
  })

  if (request.body && request.bodyType !== 'none') {
    const body = request.body.replace(/'/g, "'\\''")
    cmd += ` \\\n  -d '${body}'`
  }

  cmd += ` \\\n  '${url}'`

  return cmd
}

export function generateTest(options: GenerateTestOptions): string {
  switch (options.framework) {
    case 'jest':
      return generateJestTest(options)
    case 'pytest':
      return generatePytestTest(options)
    case 'curl':
      return generateCurl(options)
    default:
      return ''
  }
}
