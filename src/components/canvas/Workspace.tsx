import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { Eye, Focus, ImagePlus, Maximize, Minus, Plus, Shrink } from 'lucide-react'
import { editor, id, set, useEditor } from '../../stores/editor'
import { pick } from '../../utilities/images'
import { emptySize, render } from '../../rendering'
import { clamp, fit, geometry, local } from '../../rendering/geometry'
import type { Annotation, Point, Size } from '../../types'

type Drag = { start: Point; base: Point; mode: 'move' | 'resize' | 'draw' | 'image'; item?: Annotation }

function inside(point: Point, a: Annotation) {
  const x = point.x - a.x, y = point.y - a.y
  return x >= Math.min(0, a.width) && x <= Math.max(0, a.width)
    && y >= Math.min(0, a.height) && y <= Math.max(0, a.height)
}

export function zoom(delta: number) {
  set({ zoom: clamp(Math.round((editor().zoom + delta) * 100) / 100, 0.25, 4) })
}

export function Workspace({ fullscreen, toggle }: { fullscreen: boolean; toggle: () => void }) {
  const { doc, picture, selected, tool, before, zoom: level, busy, begin, finish, design, change, updateMark } = useEditor()
  const ref = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [area, resize] = useState<Size>({ width: 800, height: 600 })
  const g = geometry(doc.design, picture ?? emptySize)
  const size = before && picture ? picture : g.size
  const factor = fit(size, area) * level
  const width = Math.max(1, size.width * factor), height = Math.max(1, size.height * factor)
  const active = doc.annotations.find(a => a.id === selected)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      resize({ width: Math.max(1, width - 80), height: Math.max(1, height - 90) })
    })
    observer.observe(stage.current!)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const canvas = ref.current!
    const scale = Math.min(window.devicePixelRatio || 1, 3200 / width, 3200 / height, Math.sqrt(6_000_000 / (width * height)))
    const handle = requestAnimationFrame(() => render(canvas, doc, picture, {
      width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)),
    }, before))
    return () => cancelAnimationFrame(handle)
  }, [doc, picture, width, height, before])

  function point(event: PointerEvent) {
    const bounds = ref.current!.getBoundingClientRect()
    return { x: (event.clientX - bounds.left) / factor, y: (event.clientY - bounds.top) / factor }
  }
  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (!picture || before || event.button !== 0 || drag.current) return
    const base = point(event)
    const start = local(base, g)
    if (start.x < 0 || start.y < 0 || start.x > 1 || start.y > 1) return
    begin()
    event.currentTarget.setPointerCapture(event.pointerId)
    if (tool !== 'Select') {
      const marker = doc.annotations.filter(a => a.type === 'Marker').length + 1
      const item: Annotation = { id: id(), type: tool, ...start, width: 0.001, height: 0.001, stroke: 4,
        color: tool === 'Redact' ? '#000000' : tool === 'Highlight' ? '#ffdd35' : '#ff4747',
        text: tool === 'Marker' ? String(marker) : 'Text' }
      change({ annotations: [...doc.annotations, item] }, true)
      set({ selected: item.id })
      drag.current = { start, base, mode: 'draw', item }
    } else {
      const near = active && Math.hypot((start.x - active.x - active.width) * g.crop.width,
        (start.y - active.y - active.height) * g.crop.height) * g.scale * factor < 14
      const item = near ? active : doc.annotations.findLast(a => inside(start, a))
      set({ selected: item?.id })
      drag.current = { start, base, mode: near ? 'resize' : item ? 'move' : 'image', item }
    }
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drag.current || !editor().origin) return
    const { start, base, mode, item } = drag.current
    const current = point(event), next = local(current, g)
    if (mode === 'image') {
      const original = editor().origin!.design
      design({ x: clamp(original.x + 100 * (current.x - base.x) / g.size.width, -50, 50),
        y: clamp(original.y + 100 * (current.y - base.y) / g.size.height, -50, 50) })
    } else if (item) {
      if (mode === 'move') {
        updateMark({ x: clamp(item.x + next.x - start.x, Math.max(0, -item.width), 1 - Math.max(0, item.width)),
          y: clamp(item.y + next.y - start.y, Math.max(0, -item.height), 1 - Math.max(0, item.height)) })
      } else {
        const dx = clamp(next.x, 0, 1) - item.x, dy = clamp(next.y, 0, 1) - item.y
        if (item.type === 'Arrow') updateMark({ width: dx, height: dy })
        else updateMark({ x: item.x + Math.min(dx, 0), y: item.y + Math.min(dy, 0), width: Math.abs(dx), height: Math.abs(dy) })
      }
    }
  }

  function end(cancel: boolean) {
    const action = drag.current
    drag.current = null
    if (!action || !editor().origin) return
    if (action.mode === 'draw' && !cancel) {
      const item = editor().doc.annotations.find(a => a.id === action.item?.id)!
      if (Math.abs(item.width) < 0.005 && Math.abs(item.height) < 0.005) {
        const w = item.type === 'Text' ? 0.22 : 0.08
        const h = Math.min(0.25, w * g.crop.width / g.crop.height)
        updateMark({ width: w, height: h, x: Math.min(item.x, 1 - w), y: Math.min(item.y, 1 - h) })
      }
      set({ tool: 'Select' })
    }
    finish(cancel)
  }
  return <main className="workspace">
    <div ref={stage} className="stage">
      <div className="stage-inner">
        <div className="artboard" style={{ width, height }}>
          <canvas ref={ref} aria-label="Screenshot preview" style={{ cursor: !picture || before ? 'default' : tool === 'Select' ? 'move' : 'crosshair' }}
            onPointerDown={down} onPointerMove={move} onPointerUp={() => end(false)}
            onPointerCancel={() => end(true)} onLostPointerCapture={() => end(true)} />
          {active && !before && <div className="selection" style={{
            transformOrigin: '0 0', left: g.center.x * factor, top: g.center.y * factor,
            transform: 'rotate(' + doc.design.rotation + 'deg) scale(' + g.scale * factor + ')',
          }}>
            <div style={{ position: 'absolute', left: g.image.x + (active.x + Math.min(0, active.width)) * g.crop.width,
              top: g.image.y + (active.y + Math.min(0, active.height)) * g.crop.height, width: Math.abs(active.width) * g.crop.width,
              height: Math.abs(active.height) * g.crop.height, border: '2px dashed white', outline: '1px solid #1118' }} />
            <span style={{ left: g.image.x + (active.x + active.width) * g.crop.width, top: g.image.y + (active.y + active.height) * g.crop.height,
              transform: 'translate(-50%, -50%) scale(' + 1 / (g.scale * factor) + ')' }} />
          </div>}
          {!picture && <button className="upload" onClick={() => pick()} disabled={busy}>
            <span className="upload-icon"><ImagePlus size={25} /></span>
            <strong>{busy ? 'Opening image…' : 'Drop a screenshot here'}</strong>
            <span>or click to browse</span>
            <span className="paste-hint"><kbd>Ctrl</kbd> <kbd>V</kbd> to paste</span>
          </button>}
        </div>
      </div>
    </div>
    <div className="zoom-bar">
      <button className="icon" title="Zoom out" onClick={() => zoom(-0.1)}><Minus /></button>
      <button className="zoom-value" title="Fit to screen" onClick={() => set({ zoom: 1 })}>{Math.round(level * 100)}%</button>
      <button className="icon" title="Zoom in" onClick={() => zoom(0.1)}><Plus /></button>
      <i />
      <button className="icon" title="Fit to screen" onClick={() => set({ zoom: 1 })}><Focus /></button>
      <button className="icon" title="Compare original" aria-pressed={before} disabled={!picture} onClick={() => set({ before: !before })}><Eye /></button>
      <button className="icon" title={fullscreen ? 'Exit fullscreen' : 'Fullscreen preview'} onClick={toggle}>{fullscreen ? <Shrink /> : <Maximize />}</button>
    </div>
  </main>
}
