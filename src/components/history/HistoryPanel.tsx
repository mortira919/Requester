import { Clock, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'

interface HistoryPanelProps {
  onClose: () => void
}

export function HistoryPanel({ onClose }: HistoryPanelProps) {
  const { history, clearHistory } = useStore()

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - timestamp

    // Less than 1 minute
    if (diff < 60000) {
      return 'Just now'
    }
    // Less than 1 hour
    if (diff < 3600000) {
      return `${Math.floor(diff / 60000)}m ago`
    }
    // Less than 1 day
    if (diff < 86400000) {
      return `${Math.floor(diff / 3600000)}h ago`
    }
    // Same year
    if (date.getFullYear() === now.getFullYear()) {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const getStatusColor = (status: number) => {
    if (status === 0) return 'text-gray-500 bg-gray-500/20'
    if (status >= 200 && status < 300) return 'text-green-500 bg-green-500/20'
    if (status >= 300 && status < 400) return 'text-yellow-500 bg-yellow-500/20'
    if (status >= 400 && status < 500) return 'text-orange-500 bg-orange-500/20'
    return 'text-red-500 bg-red-500/20'
  }

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return 'text-green-500 bg-green-500/20'
      case 'POST': return 'text-blue-500 bg-blue-500/20'
      case 'PUT': return 'text-yellow-500 bg-yellow-500/20'
      case 'DELETE': return 'text-red-500 bg-red-500/20'
      case 'PATCH': return 'text-purple-500 bg-purple-500/20'
      default: return 'text-gray-500 bg-gray-500/20'
    }
  }

  return (
    <div className="w-80 h-full bg-card border-l border-border flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <h2 className="font-semibold">History</h2>
          <span className="text-xs text-muted-foreground">({history.length})</span>
        </div>
        <div className="flex items-center gap-1">
          {history.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 hover:text-destructive"
              onClick={clearHistory}
              title="Clear history"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* History list */}
      <div className="flex-1 overflow-y-auto">
        {history.length === 0 ? (
          <div className="text-center text-muted-foreground py-12 px-4">
            <Clock className="h-8 w-8 mx-auto mb-3 opacity-50" />
            <p className="text-sm font-medium">No History</p>
            <p className="text-xs mt-1 opacity-60">
              Your request history will appear here
            </p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={cn(
                    'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded',
                    getMethodColor(entry.method)
                  )}>
                    {entry.method}
                  </span>
                  <span className={cn(
                    'text-[10px] font-mono px-1.5 py-0.5 rounded',
                    getStatusColor(entry.status)
                  )}>
                    {entry.status || 'ERR'}
                  </span>
                  {entry.timeMs > 0 && (
                    <span className="text-[10px] text-muted-foreground ml-auto">
                      {entry.timeMs}ms
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate" title={entry.url}>
                  {entry.url}
                </p>
                <p className="text-[10px] text-muted-foreground/60 mt-1">
                  {formatTime(entry.timestamp)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
