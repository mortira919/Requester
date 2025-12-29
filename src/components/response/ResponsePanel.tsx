import { useState } from 'react'
import { Clock, Database, Zap } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useStore } from '@/store/useStore'
import { cn, formatBytes, formatMs } from '@/lib/utils'
import { TestGeneratorDialog } from './TestGeneratorDialog'
import { JsonViewer } from '@/components/ui/JsonViewer'

export function ResponsePanel() {
  const { currentResponse, isLoading, getActiveRequest } = useStore()
  const [activeTab, setActiveTab] = useState('body')

  const activeRequest = getActiveRequest()

  if (isLoading) {
    return (
      <div className="w-1/2 border-l border-border flex items-center justify-center bg-muted/20">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin h-12 w-12 border-3 border-primary/30 border-t-primary rounded-full mx-auto mb-4" />
            <Zap className="h-5 w-5 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-muted-foreground font-medium">Sending request...</p>
          <p className="text-xs text-muted-foreground/60 mt-1">Waiting for response</p>
        </div>
      </div>
    )
  }

  if (!currentResponse) {
    return (
      <div className="w-1/2 border-l border-border flex items-center justify-center bg-muted/10">
        <div className="text-center max-w-xs">
          <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
            <Zap className="h-8 w-8 text-muted-foreground/50" />
          </div>
          <p className="text-muted-foreground font-medium">No Response Yet</p>
          <p className="text-xs text-muted-foreground/60 mt-2">
            Enter a URL and click Send to see the response here
          </p>
        </div>
      </div>
    )
  }

  const isJson = currentResponse.headers.some(
    ([key, value]) => key.toLowerCase() === 'content-type' && value.includes('json')
  ) || (() => { try { JSON.parse(currentResponse.body); return true } catch { return false } })()

  const isSuccess = currentResponse.status >= 200 && currentResponse.status < 300
  const isRedirect = currentResponse.status >= 300 && currentResponse.status < 400
  const isClientError = currentResponse.status >= 400 && currentResponse.status < 500
  const isServerError = currentResponse.status >= 500

  return (
    <div className="w-1/2 border-l border-border flex flex-col overflow-hidden">
      {/* Status Bar */}
      <div className="p-4 border-b border-border bg-muted/20">
        {/* Status badge */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={cn(
              'px-3 py-1.5 rounded-full font-bold text-sm flex items-center gap-2',
              isSuccess && 'bg-green-500/20 text-green-500',
              isRedirect && 'bg-yellow-500/20 text-yellow-500',
              isClientError && 'bg-orange-500/20 text-orange-500',
              isServerError && 'bg-red-500/20 text-red-500',
            )}>
              <span className={cn(
                'w-2 h-2 rounded-full',
                isSuccess && 'bg-green-500',
                isRedirect && 'bg-yellow-500',
                isClientError && 'bg-orange-500',
                isServerError && 'bg-red-500',
              )} />
              {currentResponse.status} {currentResponse.statusText}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeRequest && (
              <TestGeneratorDialog request={activeRequest} response={currentResponse} />
            )}
          </div>
        </div>

        {/* Metrics */}
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span className={cn(
              currentResponse.timeMs < 200 && 'text-green-500',
              currentResponse.timeMs >= 200 && currentResponse.timeMs < 1000 && 'text-yellow-500',
              currentResponse.timeMs >= 1000 && 'text-orange-500',
            )}>
              {formatMs(currentResponse.timeMs)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Database className="h-3.5 w-3.5" />
            <span>{formatBytes(currentResponse.sizeBytes)}</span>
          </div>
        </div>
      </div>

      {/* Response Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 border-b border-border bg-background">
          <TabsList className="h-10 bg-transparent p-0 gap-4">
            <TabsTrigger
              value="body"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3"
            >
              Body
              {isJson && (
                <span className="ml-1.5 text-[10px] bg-blue-500/20 text-blue-500 px-1.5 py-0.5 rounded">
                  JSON
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="headers"
              className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3"
            >
              Headers
              <span className="ml-1.5 text-xs text-muted-foreground">
                ({currentResponse.headers.length})
              </span>
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-y-auto bg-muted/10">
          <TabsContent value="body" className="mt-0 h-full m-0 p-4">
            {isJson ? (
              <JsonViewer data={currentResponse.body} />
            ) : (
              <pre className="font-mono text-sm whitespace-pre-wrap break-all leading-relaxed bg-muted/30 rounded-lg p-4">
                {currentResponse.body}
              </pre>
            )}
          </TabsContent>

          <TabsContent value="headers" className="mt-0 m-0">
            <div className="p-4">
              <table className="w-full">
                <tbody>
                  {currentResponse.headers.map(([key, value], index) => (
                    <tr key={index} className="border-b border-border/30 last:border-0">
                      <td className="py-2 pr-4 text-sm font-medium text-primary align-top w-1/3">
                        {key}
                      </td>
                      <td className="py-2 text-sm text-muted-foreground break-all">
                        {value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
