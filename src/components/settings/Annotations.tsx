import { ArrowDown, ArrowUp, ArrowUpRight, Circle, CircleDot, Droplets, Highlighter, MousePointer2, Square, SquareDashed, Trash2, Type, Grid2X2, SquareSquare } from 'lucide-react'
import { set, useEditor } from '../../stores/editor'
import { tools } from '../../types'
import { Color, Group, Slider, TextField } from '../ui'
import { clamp } from '../../rendering/geometry'

const icons = [MousePointer2, Type, ArrowUpRight, Square, Circle, CircleDot, Highlighter, Droplets, Grid2X2, SquareSquare]

export function Annotations() {
  const { doc, change, tool, selected, updateMark, remove, picture } = useEditor()
  const item = doc.annotations.find(a => a.id === selected)
  function move(delta: number) {
    if (!item) return
    const annotations = [...doc.annotations]
    const index = annotations.indexOf(item)
    const next = index + delta
    if (annotations[next]) {
      annotations.splice(index, 1)
      annotations.splice(next, 0, item)
      change({ annotations })
    }
  }
  return <>
    <Group name="Tools">
      <div className="grid grid-cols-2 gap-2">
        {tools.map((name, i) => {
          const Icon = icons[i]
          return <button key={name} className="choice" aria-pressed={tool === name} disabled={!picture}
            onClick={() => set({ tool: name, selected: undefined, before: false })}><Icon />{name}</button>
        })}
      </div>
      <p className="muted">{picture ? 'Drag on the image to draw. Select a layer to move or resize it.' : 'Import a screenshot to add annotations.'}</p>
    </Group>
    {item && <Group name={item.type}>
      {['Text', 'Marker'].includes(item.type) && <TextField name="Text" value={item.text} change={text => updateMark({ text })} />}
      {!['Blur', 'Pixelate'].includes(item.type) && <Color name="Color" value={item.color} change={color => updateMark({ color })} />}
      {!['Text', 'Marker', 'Redact', 'Highlight'].includes(item.type) && <Slider label="Stroke / intensity" value={item.stroke}
        min={1} max={40} unit="px" change={stroke => updateMark({ stroke })} reset={() => updateMark({ stroke: 4 })} />}
      {(['width', 'height'] as const).map(key => <Slider key={key} label={key === 'width' ? 'Width' : 'Height'}
        value={Math.abs(item[key]) * 100} min={1} max={100} change={value => {
          const start = key === 'width' ? item.x : item.y
          const sign = Math.sign(item[key]) || 1
          updateMark({ [key]: sign * clamp(value / 100, 0.001, sign > 0 ? 1 - start : start) })
        }} reset={() => updateMark({ [key]: 0.1 })} />)}
      <div className="flex gap-2">
        <button className="btn" aria-label="Move layer up" onClick={() => move(1)}><ArrowUp /></button>
        <button className="btn" aria-label="Move layer down" onClick={() => move(-1)}><ArrowDown /></button>
        <button className="btn flex-1" onClick={remove}><Trash2 />Delete</button>
      </div>
    </Group>}
    <Group name="Layers">
      {doc.annotations.toReversed().map((a, i) => <button key={a.id} className="choice" aria-pressed={selected === a.id}
        onClick={() => set({ selected: a.id, tool: 'Select', before: false })}><SquareDashed />{a.type} {doc.annotations.length - i}</button>)}
      {!doc.annotations.length && <span className="muted">No layers yet</span>}
    </Group>
  </>
}
