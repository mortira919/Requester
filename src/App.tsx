import { useEffect, useState } from 'react'
import { Sidebar } from '@/components/sidebar/Sidebar'
import { RequestPanel } from '@/components/request/RequestPanel'
import { ResponsePanel } from '@/components/response/ResponsePanel'
import { HistoryPanel } from '@/components/history/HistoryPanel'
import { WebSocketPanel } from '@/components/websocket/WebSocketPanel'
import { useStore } from '@/store/useStore'
import { useHotkeys } from '@/hooks/useHotkeys'

type AppMode = 'http' | 'websocket'

function App() {
  const theme = useStore((state) => state.theme)
  const sendRequest = useStore((state) => state.sendRequest)
  const toggleTheme = useStore((state) => state.toggleTheme)
  const createCollection = useStore((state) => state.createCollection)
  const activeCollectionId = useStore((state) => state.activeCollectionId)
  const createRequest = useStore((state) => state.createRequest)
  const [showHistory, setShowHistory] = useState(false)
  const [mode, setMode] = useState<AppMode>('http')

  // Initialize theme on mount
  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light')
    } else {
      document.documentElement.classList.remove('light')
    }
  }, [theme])

  // Global hotkeys
  useHotkeys([
    {
      key: 'Enter',
      ctrl: true,
      action: () => sendRequest(),
      description: 'Send request',
    },
    {
      key: ',',
      ctrl: true,
      action: () => toggleTheme(),
      description: 'Toggle theme',
    },
    {
      key: 'n',
      ctrl: true,
      shift: true,
      action: () => {
        const name = prompt('Collection name:')
        if (name) createCollection(name)
      },
      description: 'New collection',
    },
    {
      key: 'n',
      ctrl: true,
      action: () => {
        if (activeCollectionId) {
          const name = prompt('Request name:')
          if (name) createRequest(activeCollectionId, name)
        }
      },
      description: 'New request',
    },
  ])

  return (
    <div className="h-screen flex bg-background">
      <Sidebar onShowHistory={() => setShowHistory(true)} mode={mode} onModeChange={setMode} />
      <div className="flex-1 flex">
        {mode === 'http' ? (
          <>
            <RequestPanel />
            <ResponsePanel />
          </>
        ) : (
          <WebSocketPanel />
        )}
      </div>
      {showHistory && <HistoryPanel onClose={() => setShowHistory(false)} />}
    </div>
  )
}

export default App
