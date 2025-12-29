import type { KeyValue } from '@/types'

export interface ScriptContext {
  // Request context
  request: {
    url: string
    method: string
    headers: Record<string, string>
    body: string | null
  }
  // Environment variables
  environment: {
    get: (key: string) => string | undefined
    set: (key: string, value: string) => void
  }
  // Global variables (persist across requests)
  globals: {
    get: (key: string) => string | undefined
    set: (key: string, value: string) => void
  }
  // Console for logging
  console: {
    log: (...args: unknown[]) => void
    error: (...args: unknown[]) => void
  }
  // Utility functions
  utils: {
    uuid: () => string
    timestamp: () => number
    randomInt: (min: number, max: number) => number
    base64Encode: (str: string) => string
    base64Decode: (str: string) => string
  }
}

export interface ScriptResult {
  success: boolean
  logs: string[]
  error?: string
  updatedVariables: KeyValue[]
  modifiedRequest?: {
    url?: string
    headers?: Record<string, string>
    body?: string
  }
}

// Global storage for variables that persist across requests
const globalVariables = new Map<string, string>()

export function runPreRequestScript(
  script: string,
  request: { url: string; method: string; headers: KeyValue[]; body: string | null },
  envVariables: KeyValue[]
): ScriptResult {
  const logs: string[] = []
  const updatedVariables = [...envVariables]
  let modifiedRequest: ScriptResult['modifiedRequest'] = {}

  // Build headers object
  const headersObj: Record<string, string> = {}
  request.headers.filter(h => h.enabled).forEach(h => {
    headersObj[h.key] = h.value
  })

  const context: ScriptContext = {
    request: {
      url: request.url,
      method: request.method,
      headers: headersObj,
      body: request.body,
    },
    environment: {
      get: (key: string) => {
        const v = updatedVariables.find(v => v.key === key && v.enabled)
        return v?.value
      },
      set: (key: string, value: string) => {
        const existing = updatedVariables.find(v => v.key === key)
        if (existing) {
          existing.value = value
        } else {
          updatedVariables.push({
            id: Math.random().toString(36).substring(7),
            key,
            value,
            enabled: true,
          })
        }
      },
    },
    globals: {
      get: (key: string) => globalVariables.get(key),
      set: (key: string, value: string) => globalVariables.set(key, value),
    },
    console: {
      log: (...args: unknown[]) => {
        logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '))
      },
      error: (...args: unknown[]) => {
        logs.push('[ERROR] ' + args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '))
      },
    },
    utils: {
      uuid: () => crypto.randomUUID(),
      timestamp: () => Date.now(),
      randomInt: (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min,
      base64Encode: (str: string) => btoa(str),
      base64Decode: (str: string) => atob(str),
    },
  }

  try {
    // Create a sandboxed function with the context
    const fn = new Function(
      'pm',
      'console',
      'utils',
      script
    )

    // Create pm object (Postman-like API)
    const pm = {
      environment: context.environment,
      globals: context.globals,
      request: context.request,
      // Allow modifying request
      setRequestUrl: (url: string) => { modifiedRequest.url = url },
      setRequestHeader: (key: string, value: string) => {
        if (!modifiedRequest.headers) modifiedRequest.headers = { ...headersObj }
        modifiedRequest.headers[key] = value
      },
      setRequestBody: (body: string) => { modifiedRequest.body = body },
    }

    fn(pm, context.console, context.utils)

    return {
      success: true,
      logs,
      updatedVariables,
      modifiedRequest: Object.keys(modifiedRequest).length > 0 ? modifiedRequest : undefined,
    }
  } catch (error) {
    return {
      success: false,
      logs,
      error: error instanceof Error ? error.message : String(error),
      updatedVariables,
    }
  }
}

// Example pre-request scripts for documentation
export const EXAMPLE_SCRIPTS = {
  timestamp: `// Add timestamp to request
pm.environment.set('timestamp', utils.timestamp().toString());
console.log('Timestamp set:', pm.environment.get('timestamp'));`,

  uuid: `// Generate unique request ID
const requestId = utils.uuid();
pm.setRequestHeader('X-Request-ID', requestId);
console.log('Request ID:', requestId);`,

  auth: `// Generate auth token
const token = utils.base64Encode('user:password');
pm.setRequestHeader('Authorization', 'Basic ' + token);`,

  dynamicBody: `// Modify request body
const body = JSON.parse(pm.request.body || '{}');
body.timestamp = utils.timestamp();
body.id = utils.uuid();
pm.setRequestBody(JSON.stringify(body, null, 2));`,
}
