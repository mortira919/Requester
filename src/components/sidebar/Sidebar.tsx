import { useRef } from 'react'
import { Plus, Folder, Trash2, Upload, ChevronRight, Zap, Moon, Sun, Clock, Download, Globe, Plug } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store/useStore'
import { cn } from '@/lib/utils'
import { parsePostmanCollection, isValidPostmanCollection } from '@/utils/postmanImport'
import { exportCollection } from '@/utils/collectionExport'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { AiRequestGenerator } from '@/components/ai/AiRequestGenerator'

type AppMode = 'http' | 'websocket'

interface SidebarProps {
  onShowHistory: () => void
  mode: AppMode
  onModeChange: (mode: AppMode) => void
}

export function Sidebar({ onShowHistory, mode, onModeChange }: SidebarProps) {
  const {
    collections,
    activeCollectionId,
    activeRequestId,
    createCollection,
    deleteCollection,
    createRequest,
    deleteRequest,
    setActiveCollection,
    setActiveRequest,
    theme,
    toggleTheme,
  } = useStore()

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleNewCollection = () => {
    const name = prompt('Collection name:')
    if (name) {
      createCollection(name)
    }
  }

  const handleNewRequest = (collectionId: string) => {
    const name = prompt('Request name:')
    if (name) {
      createRequest(collectionId, name)
    }
  }

  const handleImportPostman = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()

      if (!isValidPostmanCollection(text)) {
        alert('Invalid Postman collection file. Please export as Collection v2.1 from Postman.')
        return
      }

      const collection = parsePostmanCollection(text)

      // Add collection to store
      useStore.setState((state) => ({
        collections: [...state.collections, collection],
        activeCollectionId: collection.id,
        activeRequestId: collection.requests[0]?.id || null,
      }))

      alert(`Imported "${collection.name}" with ${collection.requests.length} requests!`)
    } catch (error) {
      alert('Failed to parse collection file. Make sure it\'s a valid Postman export.')
      console.error(error)
    }

    // Reset input
    e.target.value = ''
  }

  return (
    <div className="w-64 h-full bg-card border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Zap className="h-4 w-4 text-primary" />
          </div>
          <h1 className="text-lg font-bold">Requester</h1>
        </div>

        {/* Mode switcher */}
        <div className="flex gap-1 p-1 bg-muted/50 rounded-lg mb-3">
          <Button
            variant={mode === 'http' ? 'secondary' : 'ghost'}
            size="sm"
            className="flex-1 text-xs"
            onClick={() => onModeChange('http')}
          >
            <Globe className="h-3 w-3 mr-1" />
            HTTP
          </Button>
          <Button
            variant={mode === 'websocket' ? 'secondary' : 'ghost'}
            size="sm"
            className="flex-1 text-xs"
            onClick={() => onModeChange('websocket')}
          >
            <Plug className="h-3 w-3 mr-1" />
            WebSocket
          </Button>
        </div>

        {/* Action buttons - only show in HTTP mode */}
        {mode === 'http' && (
          <>
            <div className="flex gap-2 mb-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs"
                onClick={handleNewCollection}
              >
                <Plus className="h-3 w-3 mr-1" />
                New
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs"
                onClick={handleImportPostman}
              >
                <Upload className="h-3 w-3 mr-1" />
                Import
              </Button>
            </div>
            <AiRequestGenerator />
          </>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {/* Collections list - only in HTTP mode */}
      <div className="flex-1 overflow-y-auto p-2">
        {mode === 'websocket' ? (
          <div className="text-center text-muted-foreground py-12 px-4">
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Plug className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="font-medium mb-1">WebSocket Mode</p>
            <p className="text-xs text-muted-foreground/60">
              Connect to WebSocket servers and exchange messages in real-time
            </p>
          </div>
        ) : collections.length === 0 ? (
          <div className="text-center text-muted-foreground py-12 px-4">
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Folder className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <p className="font-medium mb-1">No Collections</p>
            <p className="text-xs text-muted-foreground/60 mb-4">
              Create a new collection or import from Postman
            </p>
            <div className="flex flex-col gap-2">
              <Button
                variant="default"
                size="sm"
                className="w-full"
                onClick={handleNewCollection}
              >
                <Plus className="h-3 w-3 mr-1" />
                Create Collection
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={handleImportPostman}
              >
                <Upload className="h-3 w-3 mr-1" />
                Import Postman
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {collections.map((collection) => (
              <div key={collection.id}>
                {/* Collection header */}
                <div
                  className={cn(
                    'flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors group',
                    activeCollectionId === collection.id
                      ? 'bg-accent'
                      : 'hover:bg-accent/50'
                  )}
                  onClick={() => setActiveCollection(
                    activeCollectionId === collection.id ? null : collection.id
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ChevronRight className={cn(
                      'h-3 w-3 text-muted-foreground transition-transform',
                      activeCollectionId === collection.id && 'rotate-90'
                    )} />
                    <Folder className={cn(
                      'h-4 w-4 flex-shrink-0',
                      activeCollectionId === collection.id
                        ? 'text-primary'
                        : 'text-muted-foreground'
                    )} />
                    <span className="text-sm font-medium truncate">
                      {collection.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({collection.requests.length})
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleNewRequest(collection.id)
                      }}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Download className="h-3 w-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation()
                            exportCollection(collection, 'requester')
                          }}
                        >
                          Export as Requester JSON
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation()
                            exportCollection(collection, 'postman')
                          }}
                        >
                          Export as Postman Collection
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation()
                        if (confirm(`Delete "${collection.name}"?`)) {
                          deleteCollection(collection.id)
                        }
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                {/* Requests list */}
                {activeCollectionId === collection.id && (
                  <div className="ml-3 mt-1 space-y-0.5 border-l border-border pl-3">
                    {collection.requests.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-2 px-2">
                        No requests yet
                      </p>
                    ) : (
                      collection.requests.map((request) => (
                        <div
                          key={request.id}
                          className={cn(
                            'flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors group',
                            activeRequestId === request.id
                              ? 'bg-secondary'
                              : 'hover:bg-accent/30'
                          )}
                          onClick={() => setActiveRequest(request.id)}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={cn(
                              'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded',
                              request.method === 'GET' && 'bg-green-500/20 text-green-500',
                              request.method === 'POST' && 'bg-blue-500/20 text-blue-500',
                              request.method === 'PUT' && 'bg-yellow-500/20 text-yellow-500',
                              request.method === 'DELETE' && 'bg-red-500/20 text-red-500',
                              request.method === 'PATCH' && 'bg-purple-500/20 text-purple-500',
                              !['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method) &&
                                'bg-gray-500/20 text-gray-500',
                            )}>
                              {request.method}
                            </span>
                            <span className="text-sm truncate">
                              {request.name}
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
                            onClick={(e) => {
                              e.stopPropagation()
                              if (confirm(`Delete "${request.name}"?`)) {
                                deleteRequest(collection.id, request.id)
                              }
                            }}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-border flex items-center justify-between">
        <p className="text-[10px] text-muted-foreground/50">
          v0.1.0
        </p>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={onShowHistory}
            title="View history"
          >
            <Clock className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
