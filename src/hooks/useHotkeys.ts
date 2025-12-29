import { useEffect, useCallback } from 'react'

interface HotkeyAction {
  key: string
  ctrl?: boolean
  shift?: boolean
  alt?: boolean
  action: () => void
  description: string
}

export function useHotkeys(hotkeys: HotkeyAction[]) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      for (const hotkey of hotkeys) {
        const ctrlMatch = hotkey.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey
        const shiftMatch = hotkey.shift ? event.shiftKey : !event.shiftKey
        const altMatch = hotkey.alt ? event.altKey : !event.altKey
        const keyMatch = event.key.toLowerCase() === hotkey.key.toLowerCase()

        if (ctrlMatch && shiftMatch && altMatch && keyMatch) {
          event.preventDefault()
          hotkey.action()
          return
        }
      }
    },
    [hotkeys]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])
}

// Predefined hotkey descriptions for help modal
export const HOTKEY_DESCRIPTIONS = [
  { keys: 'Ctrl + Enter', description: 'Send request' },
  { keys: 'Ctrl + S', description: 'Save request' },
  { keys: 'Ctrl + N', description: 'New request' },
  { keys: 'Ctrl + Shift + N', description: 'New collection' },
  { keys: 'Ctrl + ,', description: 'Toggle theme' },
]
