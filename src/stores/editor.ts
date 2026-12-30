import { create } from 'zustand'
import { defaults } from '../presets'
import type { Annotation, Design, Document, Picture, Preset, Section, Tool } from '../types'

type Preferences = { design: Design; favorites: string[]; presets: Preset[] }
const key = 'shotforge:v1'

function read(): Preferences {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (data?.design?.stops?.length && Array.isArray(data.presets) && Array.isArray(data.favorites)) {
      return { ...data, design: { ...defaults, ...data.design } }
    }
  } catch { /* Storage is optional. */ }
  return { design: defaults, presets: [], favorites: [] }
}

function persistable(design: Design) {
  return design.background === 'Image' ? { ...design, background: 'Solid' as const } : design
}

type Editor = {
  doc: Document; picture?: Picture; filename: string; selected?: string; tool: Tool; tab: Section
  zoom: number; before: boolean; history: Document[]; future: Document[]; origin?: Document
  favorites: string[]; presets: Preset[]; message: string; busy: boolean; exportOpen: boolean
  change: (patch: Partial<Document>, live?: boolean) => void; design: (patch: Partial<Design>) => void
  begin: () => void; finish: (cancel?: boolean) => void; undo: (redo?: boolean) => void
  updateMark: (patch: Partial<Annotation>) => void; remove: () => void; reset: () => void
}

const settings = read()
export const useEditor = create<Editor>((set, get) => ({
  doc: { design: settings.design, annotations: [] }, filename: 'screenshot', tool: 'Select', tab: 'Background',
  zoom: 1, before: false, history: [], future: [], favorites: settings.favorites, presets: settings.presets,
  message: '', busy: false, exportOpen: false,
  change: (patch, live) => {
    const { doc, history, origin } = get()
    const next = { ...doc, ...patch }
    if (live || origin) set({ doc: next, before: false })
    else set({ doc: next, history: [...history.slice(-59), doc], future: [], before: false })
  },
  design: patch => get().change({ design: { ...get().doc.design, ...patch } }),
  begin: () => { if (!get().origin) set({ origin: get().doc }) },
  finish: (cancel = false) => {
    const { origin, history, doc } = get()
    if (!origin) return
    if (cancel) set({ doc: origin, origin: undefined })
    else if (doc !== origin) set({ history: [...history.slice(-59), origin], future: [], origin: undefined })
    else set({ origin: undefined })
  },
  undo: (redo = false) => {
    get().finish()
    const { doc, history, future } = get()
    const stack = redo ? future : history
    const next = stack.at(-1)
    if (!next) return
    set({ doc: next, before: false, selected: undefined, tool: 'Select',
      history: redo ? [...history, doc] : history.slice(0, -1), future: redo ? future.slice(0, -1) : [...future, doc] })
  },
  updateMark: patch => {
    const { selected, doc, change } = get()
    change({ annotations: doc.annotations.map(a => a.id === selected ? { ...a, ...patch } : a) })
  },
  remove: () => {
    const { selected, doc, change } = get()
    if (selected) change({ annotations: doc.annotations.filter(a => a.id !== selected) })
    set({ selected: undefined })
  },
  reset: () => {
    get().change({ design: defaults, annotations: [], background: undefined, icon: undefined })
    set({ zoom: 1, tool: 'Select', selected: undefined })
  },
}))

export const editor = useEditor.getState
export const set = useEditor.setState
export const id = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
export const notify = (message: string) => set({ message })
export const savedDesign = () => persistable(editor().doc.design)
let timer = 0
useEditor.subscribe((state, prev) => {
  if (state.doc.design === prev.doc.design && state.favorites === prev.favorites && state.presets === prev.presets) return
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    try {
      localStorage.setItem(key, JSON.stringify({ design: persistable(state.doc.design), presets: state.presets, favorites: state.favorites }))
    } catch { notify('Browser storage is full or unavailable. Changes are temporary.') }
  }, 150)
})
