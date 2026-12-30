import { useEffect } from 'react'
import { editor, set } from '../stores/editor'
import { copy, loadImage, pick } from '../utilities/images'
import { zoom } from '../components/canvas/Workspace'

export function useShortcuts(exit: () => void) {
  useEffect(() => {
    const typing = (e: Event) => e.target instanceof Element && !!e.target.closest('input,textarea,select,[contenteditable=true]')
    function paste(event: ClipboardEvent) {
      if (typing(event) || editor().exportOpen) return
      const file = Array.from(event.clipboardData?.files ?? []).find(f => f.type.startsWith('image/'))
      if (file) { event.preventDefault(); void loadImage(file) }
    }
    function keydown(event: KeyboardEvent) {
      const state = editor()
      if (state.exportOpen || typing(event)) return
      if (event.key === 'Escape') {
        state.finish(true)
        set({ selected: undefined, tool: 'Select', before: false })
        exit()
      }
      if (event.key === 'Delete' || event.key === 'Backspace') state.remove()
      if (!(event.metaKey || event.ctrlKey)) return
      const key = event.key.toLowerCase()
      if (key === 'o') pick()
      else if (key === 'z') state.undo(event.shiftKey)
      else if (key === 's' && state.picture) set({ exportOpen: true })
      else if (key === 'c' && event.shiftKey) void copy()
      else if (key === '0') set({ zoom: 1 })
      else if (key === '=' || key === '+') zoom(0.1)
      else if (key === '-') zoom(-0.1)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('paste', paste)
    }
  }, [exit])
}
