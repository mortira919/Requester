import { useState, useEffect, useRef } from 'react'
import { Plug, Unplug, Send, Trash2, ArrowUp, ArrowDown, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { cn } from '@/lib/utils'
import type { WsMessage, WsLogEntry } from '@/types'

export function WebSocketPanel() {
  const [url, setUrl] = useState('wss://echo.websocket.org')
  const [isConnected, setIsConnected] = useState(false)
  const [isConnecting, setIsConnecting] = useState(false)
  const [messageToSend, setMessageToSend] = useState('')
  const [logs, setLogs] = useState<WsLogEntry[]>([])
  const [connectionId] = useState(() => Math.random().toString(36).substring(7))
  const logsEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  // Listen for WebSocket events
  useEffect(() => {
    const unlisten = listen<WsMessage>('ws-message', (event) => {
      const msg = event.payload
      if (msg.connection_id !== connectionId) return

      const logEntry: WsLogEntry = {
        id: Math.random().toString(36).substring(7),
        type: msg.message_type === 'message' ? 'received' : 'system',
        data: msg.data,
        timestamp: msg.timestamp,
      }

      setLogs((prev) => [...prev, logEntry])

      if (msg.message_type === 'connected') {
        setIsConnected(true)
        setIsConnecting(false)
      } else if (msg.message_type === 'disconnected') {
        setIsConnected(false)
        setIsConnecting(false)
      }
    })

    return () => {
      unlisten.then((fn) => fn())
    }
  }, [connectionId])

  const handleConnect = async () => {
    if (!url) return

    setIsConnecting(true)
    setLogs([])

    try {
      await invoke('ws_connect', {
        connectionId,
        url,
      })
    } catch (error) {
      setLogs((prev) => [
        ...prev,
        {
          id: Math.random().toString(36).substring(7),
          type: 'system',
          data: `Error: ${error}`,
          timestamp: Date.now(),
        },
      ])
      setIsConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    try {
      await invoke('ws_disconnect', { connectionId })
    } catch (error) {
      console.error('Disconnect error:', error)
    }
  }

  const handleSendMessage = async () => {
    if (!messageToSend.trim() || !isConnected) return

    try {
      await invoke('ws_send', {
        connectionId,
        message: messageToSend,
      })

      setLogs((prev) => [
        ...prev,
        {
          id: Math.random().toString(36).substring(7),
          type: 'sent',
          data: messageToSend,
          timestamp: Date.now(),
        },
      ])

      setMessageToSend('')
    } catch (error) {
      console.error('Send error:', error)
    }
  }

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    })
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2 mb-3">
          <Plug className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">WebSocket</h2>
          <span
            className={cn(
              'text-xs px-2 py-0.5 rounded-full',
              isConnected
                ? 'bg-green-500/20 text-green-500'
                : 'bg-muted text-muted-foreground'
            )}
          >
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>

        {/* URL Input */}
        <div className="flex gap-2">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="wss://example.com/socket"
            className="flex-1"
            disabled={isConnected || isConnecting}
            onKeyDown={(e) => e.key === 'Enter' && !isConnected && handleConnect()}
          />
          {isConnected ? (
            <Button variant="destructive" onClick={handleDisconnect}>
              <Unplug className="h-4 w-4 mr-2" />
              Disconnect
            </Button>
          ) : (
            <Button onClick={handleConnect} disabled={isConnecting || !url}>
              {isConnecting ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2" />
                  Connecting
                </>
              ) : (
                <>
                  <Plug className="h-4 w-4 mr-2" />
                  Connect
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Messages Log */}
      <div className="flex-1 overflow-y-auto p-4 bg-muted/10">
        {logs.length === 0 ? (
          <div className="text-center text-muted-foreground py-12">
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Info className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="font-medium">No Messages Yet</p>
            <p className="text-xs mt-2">
              Connect to a WebSocket server to start sending and receiving messages
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className={cn(
                  'p-3 rounded-lg font-mono text-sm',
                  log.type === 'sent' && 'bg-blue-500/10 border-l-2 border-blue-500',
                  log.type === 'received' && 'bg-green-500/10 border-l-2 border-green-500',
                  log.type === 'system' && 'bg-muted/50 border-l-2 border-muted-foreground'
                )}
              >
                <div className="flex items-center gap-2 mb-1 text-xs text-muted-foreground">
                  {log.type === 'sent' && (
                    <>
                      <ArrowUp className="h-3 w-3 text-blue-500" />
                      <span className="text-blue-500">Sent</span>
                    </>
                  )}
                  {log.type === 'received' && (
                    <>
                      <ArrowDown className="h-3 w-3 text-green-500" />
                      <span className="text-green-500">Received</span>
                    </>
                  )}
                  {log.type === 'system' && (
                    <>
                      <Info className="h-3 w-3" />
                      <span>System</span>
                    </>
                  )}
                  <span className="ml-auto">{formatTime(log.timestamp)}</span>
                </div>
                <pre className="whitespace-pre-wrap break-all">{log.data}</pre>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        )}
      </div>

      {/* Send Message */}
      <div className="p-4 border-t border-border bg-background">
        <div className="flex gap-2">
          <Input
            value={messageToSend}
            onChange={(e) => setMessageToSend(e.target.value)}
            placeholder="Enter message to send..."
            disabled={!isConnected}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            className="flex-1"
          />
          <Button onClick={handleSendMessage} disabled={!isConnected || !messageToSend.trim()}>
            <Send className="h-4 w-4 mr-2" />
            Send
          </Button>
          <Button
            variant="outline"
            onClick={() => setLogs([])}
            disabled={logs.length === 0}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
