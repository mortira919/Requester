import { useState } from 'react'
import { Send, Plus, Trash2, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useStore } from '@/store/useStore'
import type { HttpMethod, KeyValue } from '@/types'
import { cn } from '@/lib/utils'
import { EnvironmentSelector } from '@/components/environment/EnvironmentSelector'
import { CodeSnippetDialog } from '@/components/response/CodeSnippetDialog'

const METHODS: { value: HttpMethod; color: string }[] = [
  { value: 'GET', color: 'text-green-500' },
  { value: 'POST', color: 'text-blue-500' },
  { value: 'PUT', color: 'text-yellow-500' },
  { value: 'DELETE', color: 'text-red-500' },
  { value: 'PATCH', color: 'text-purple-500' },
  { value: 'HEAD', color: 'text-gray-500' },
  { value: 'OPTIONS', color: 'text-cyan-500' },
]

function KeyValueEditor({
  items,
  onChange,
  placeholder = { key: 'Key', value: 'Value' },
}: {
  items: KeyValue[]
  onChange: (items: KeyValue[]) => void
  placeholder?: { key: string; value: string }
}) {
  const addItem = () => {
    onChange([
      ...items,
      { id: Math.random().toString(36).substring(7), key: '', value: '', enabled: true },
    ])
  }

  const updateItem = (id: string, field: 'key' | 'value' | 'enabled', val: string | boolean) => {
    onChange(items.map((item) => (item.id === id ? { ...item, [field]: val } : item)))
  }

  const removeItem = (id: string) => {
    onChange(items.filter((item) => item.id !== id))
  }

  return (
    <div className="space-y-2">
      {items.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm mb-2">No items yet</p>
          <Button variant="outline" size="sm" onClick={addItem}>
            <Plus className="h-3 w-3 mr-1" /> Add {placeholder.key}
          </Button>
        </div>
      ) : (
        <>
          {/* Header row */}
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground px-1">
            <div className="w-6" />
            <div className="flex-1">{placeholder.key}</div>
            <div className="flex-1">{placeholder.value}</div>
            <div className="w-8" />
          </div>

          {items.map((item) => (
            <div
              key={item.id}
              className={cn(
                'flex items-center gap-2 p-2 rounded-lg transition-colors',
                !item.enabled && 'opacity-50',
                'hover:bg-muted/50'
              )}
            >
              <input
                type="checkbox"
                checked={item.enabled}
                onChange={(e) => updateItem(item.id, 'enabled', e.target.checked)}
                className="rounded border-muted-foreground/30 w-4 h-4"
              />
              <Input
                placeholder={placeholder.key}
                value={item.key}
                onChange={(e) => updateItem(item.id, 'key', e.target.value)}
                className="flex-1 h-9 text-sm bg-muted/30 border-transparent focus:border-primary"
              />
              <Input
                placeholder={placeholder.value}
                value={item.value}
                onChange={(e) => updateItem(item.id, 'value', e.target.value)}
                className="flex-1 h-9 text-sm bg-muted/30 border-transparent focus:border-primary"
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 hover:text-destructive"
                onClick={() => removeItem(item.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addItem} className="w-full">
            <Plus className="h-3 w-3 mr-1" /> Add
          </Button>
        </>
      )}
    </div>
  )
}

export function RequestPanel() {
  const { activeCollectionId, activeRequestId, collections, updateRequest, isLoading, sendRequest } =
    useStore()
  const [activeTab, setActiveTab] = useState('params')

  const collection = collections.find((c) => c.id === activeCollectionId)
  const request = collection?.requests.find((r) => r.id === activeRequestId)

  if (!request || !collection) {
    return (
      <div className="flex-1 flex items-center justify-center bg-muted/10">
        <div className="text-center max-w-xs">
          <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
            <Globe className="h-8 w-8 text-muted-foreground/50" />
          </div>
          <p className="text-muted-foreground font-medium">No Request Selected</p>
          <p className="text-xs text-muted-foreground/60 mt-2">
            Select a request from the sidebar or create a new one
          </p>
        </div>
      </div>
    )
  }

  const handleUpdate = (updates: Partial<typeof request>) => {
    updateRequest(collection.id, request.id, updates)
  }

  const methodColor = METHODS.find(m => m.value === request.method)?.color || 'text-gray-500'

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Request name + Environment */}
      <div className="px-4 pt-4 pb-2 flex items-center justify-between">
        <Input
          value={request.name}
          onChange={(e) => handleUpdate({ name: e.target.value })}
          className="text-lg font-semibold border-transparent bg-transparent px-0 h-auto focus-visible:ring-0 focus-visible:border-primary max-w-md"
          placeholder="Request name..."
        />
        <div className="flex items-center gap-2">
          <CodeSnippetDialog request={request} />
          <EnvironmentSelector />
        </div>
      </div>

      {/* URL Bar */}
      <div className="px-4 pb-4">
        <div className="flex gap-2 p-2 bg-muted/30 rounded-xl">
          <Select value={request.method} onValueChange={(v) => handleUpdate({ method: v as HttpMethod })}>
            <SelectTrigger className={cn('w-28 font-mono font-bold border-0 bg-transparent', methodColor)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {METHODS.map((method) => (
                <SelectItem key={method.value} value={method.value} className={cn('font-mono font-bold', method.color)}>
                  {method.value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Input
            placeholder="https://api.example.com/endpoint"
            value={request.url}
            onChange={(e) => handleUpdate({ url: e.target.value })}
            className="flex-1 border-0 bg-transparent focus-visible:ring-0"
            onKeyDown={(e) => e.key === 'Enter' && sendRequest()}
          />

          <Button
            onClick={() => sendRequest()}
            disabled={isLoading || !request.url}
            className="px-6 rounded-lg"
          >
            {isLoading ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2" />
                Sending
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Request Config Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden border-t border-border">
        <div className="px-4 bg-background">
          <TabsList className="h-11 bg-transparent p-0 gap-6">
            <TabsTrigger
              value="params"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3"
            >
              Params
              {request.params.filter((p) => p.enabled && p.key).length > 0 && (
                <span className="ml-1.5 text-[10px] bg-blue-500/20 text-blue-500 px-1.5 py-0.5 rounded-full">
                  {request.params.filter((p) => p.enabled && p.key).length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="headers"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3"
            >
              Headers
              {request.headers.filter((h) => h.enabled && h.key).length > 0 && (
                <span className="ml-1.5 text-[10px] bg-purple-500/20 text-purple-500 px-1.5 py-0.5 rounded-full">
                  {request.headers.filter((h) => h.enabled && h.key).length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="body"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3"
            >
              Body
              {request.bodyType !== 'none' && request.body && (
                <span className="ml-1.5 text-[10px] bg-orange-500/20 text-orange-500 px-1.5 py-0.5 rounded">
                  {request.bodyType.toUpperCase()}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="scripts"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3"
            >
              Scripts
              {request.preRequestScript && (
                <span className="ml-1.5 text-[10px] bg-cyan-500/20 text-cyan-500 px-1.5 py-0.5 rounded">
                  PRE
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-muted/10">
          <TabsContent value="params" className="mt-0 m-0">
            <KeyValueEditor
              items={request.params}
              onChange={(params) => handleUpdate({ params })}
              placeholder={{ key: 'Parameter', value: 'Value' }}
            />
          </TabsContent>

          <TabsContent value="headers" className="mt-0 m-0">
            <KeyValueEditor
              items={request.headers}
              onChange={(headers) => handleUpdate({ headers })}
              placeholder={{ key: 'Header', value: 'Value' }}
            />
          </TabsContent>

          <TabsContent value="body" className="mt-0 m-0">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Content Type:</span>
                <Select
                  value={request.bodyType}
                  onValueChange={(v) => handleUpdate({ bodyType: v as typeof request.bodyType })}
                >
                  <SelectTrigger className="w-36 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="json">JSON</SelectItem>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="form-data">Form Data</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {request.bodyType !== 'none' && (
                <textarea
                  value={request.body}
                  onChange={(e) => handleUpdate({ body: e.target.value })}
                  placeholder={
                    request.bodyType === 'json'
                      ? '{\n  "key": "value"\n}'
                      : 'Enter body content...'
                  }
                  className="w-full h-64 p-4 bg-muted/30 rounded-xl font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 border border-transparent focus:border-primary/50 transition-colors"
                />
              )}

              {request.bodyType === 'none' && (
                <div className="text-center py-12 text-muted-foreground">
                  <p className="text-sm">This request does not have a body</p>
                  <p className="text-xs mt-1">Select JSON or Text to add a request body</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="scripts" className="mt-0 m-0">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Pre-request Script</label>
                  <span className="text-xs text-muted-foreground">Runs before the request is sent</span>
                </div>
                <textarea
                  value={request.preRequestScript || ''}
                  onChange={(e) => handleUpdate({ preRequestScript: e.target.value })}
                  placeholder={`// Available APIs:
// pm.environment.get('key') - get environment variable
// pm.environment.set('key', 'value') - set environment variable
// pm.setRequestHeader('key', 'value') - modify headers
// utils.uuid() - generate UUID
// utils.timestamp() - current timestamp
// console.log(...) - debug logging

// Example:
pm.environment.set('timestamp', utils.timestamp().toString());`}
                  className="w-full h-48 p-4 bg-muted/30 rounded-xl font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 border border-transparent focus:border-primary/50 transition-colors"
                />
              </div>

              <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-3">
                <p className="font-medium mb-2">Available APIs:</p>
                <ul className="space-y-1 ml-2">
                  <li><code className="bg-muted px-1 rounded">pm.environment.get/set</code> - access environment variables</li>
                  <li><code className="bg-muted px-1 rounded">pm.globals.get/set</code> - access global variables</li>
                  <li><code className="bg-muted px-1 rounded">pm.setRequestHeader(key, value)</code> - modify request headers</li>
                  <li><code className="bg-muted px-1 rounded">pm.setRequestBody(body)</code> - modify request body</li>
                  <li><code className="bg-muted px-1 rounded">utils.uuid()</code> - generate UUID</li>
                  <li><code className="bg-muted px-1 rounded">utils.timestamp()</code> - current Unix timestamp</li>
                  <li><code className="bg-muted px-1 rounded">utils.base64Encode/Decode(str)</code> - Base64 encoding</li>
                </ul>
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
