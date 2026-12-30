import { useLayoutEffect, useRef } from 'react'
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { builtins } from '../../presets'
import { editor, id, notify, savedDesign, set, useEditor } from '../../stores/editor'
import { render } from '../../rendering'
import type { Preset } from '../../types'
import { Group } from '../ui'

function Thumbnail({ preset, custom }: { preset: Preset; custom: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const picture = useEditor(s => s.picture)
  const annotations = useEditor(s => s.doc.annotations)
  useLayoutEffect(() => {
    render(ref.current!, { design: preset.design, annotations }, picture, { width: 260, height: 160 })
  }, [preset, picture, annotations])
  return <div className="preset">
    <button onClick={() => editor().design(preset.design)} title={'Apply ' + preset.name}>
      <canvas ref={ref} /><span>{preset.name}</span>
    </button>
    {custom && <div className="flex justify-center gap-1">
      <button className="icon" title="Rename preset" onClick={() => {
        const name = prompt('Preset name', preset.name)?.trim()
        if (name) set({ presets: editor().presets.map(p => p === preset ? { ...p, name } : p) })
      }}><Pencil /></button>
      <button className="icon" title="Duplicate preset" onClick={() => set({ presets: [...editor().presets, { ...preset, id: id(), name: preset.name + ' copy' }] })}><Copy /></button>
      <button className="icon" title="Delete preset" onClick={() => {
        if (confirm('Delete ' + preset.name + '?')) set({ presets: editor().presets.filter(p => p !== preset) })
      }}><Trash2 /></button>
    </div>}
  </div>
}

export function Presets() {
  const { presets, doc } = useEditor()
  return <>
    <Group name="My presets">
      <button className="btn full" onClick={() => {
        const name = prompt('Name your design preset')?.trim()
        if (name) {
          set({ presets: [{ name, id: id(), design: savedDesign() }, ...presets] })
          if (doc.background || doc.icon) notify('Preset saved without uploaded assets.')
        }
      }}><Plus />Save current design</button>
      <div className="grid grid-cols-2 gap-2">{presets.map(p => <Thumbnail key={p.id} preset={p} custom />)}</div>
    </Group>
    <Group name="Design presets">
      <div className="grid grid-cols-2 gap-3">{builtins.map(p => <Thumbnail key={p.id} preset={p} custom={false} />)}</div>
    </Group>
  </>
}
