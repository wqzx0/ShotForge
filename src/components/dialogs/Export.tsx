import { useEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { editor, notify, set, useEditor } from '../../stores/editor'
import { download, encode } from '../../utilities/images'
import { geometry, limit, outputSize } from '../../rendering/geometry'
import type { Format } from '../../types'
import { Choice, Slider, TextField, Toggle } from '../ui'

export function ExportDialog() {
  const { picture, doc, filename, busy } = useEditor()
  const ref = useRef<HTMLDialogElement>(null)
  const base = geometry(doc.design, picture!).size
  const [format, setFormat] = useState<Format>('png')
  const [name, rename] = useState(filename)
  const [scale, setScale] = useState('1×')
  const [custom, change] = useState(base)
  const [quality, setQuality] = useState(92)
  const [lock, setLock] = useState(true)
  const [estimate, setEstimate] = useState('Calculating…')
  const size = outputSize(base, parseInt(scale) || 1, scale === 'Custom' || scale === 'Original' ? custom : undefined)
  const previous = useRef(doc.design.background)
  const valid = limit(size.width, size.height)
  const close = () => set({ exportOpen: false })
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  useEffect(() => {
    let cancelled = false
    setEstimate('Calculating…')
    if (!valid) return
    const handle = window.setTimeout(async () => {
      const factor = Math.min(1, 960 / Math.max(size.width, size.height))
      try {
        const sample = await encode(format, outputSize(size, factor), quality)
        if (!cancelled) setEstimate('≈ ' + (sample.size / (factor * factor) / 1024).toLocaleString(undefined, { maximumFractionDigits: 0 }) + ' KB')
      } catch { if (!cancelled) setEstimate('Unavailable') }
    }, 250)
    return () => { cancelled = true; clearTimeout(handle) }
  }, [format, size.width, size.height, quality, valid, doc])
  async function save() {
    set({ busy: true })
    try {
      const blob = await encode(format, size, quality)
      const safe = name.trim().replace(/[\\/:*?"<>|]/g, '_').replace(/\.(png|jpe?g|webp)$/i, '') || 'screenshot'
      download(blob, safe + '.' + (format === 'jpeg' ? 'jpg' : format))
      close()
      notify('Image exported')
    } catch (error) { notify(error instanceof Error ? error.message : 'Export failed') }
    finally { set({ busy: false }) }
  }
  return <dialog ref={ref} onCancel={close} aria-label="Export image">
    <header className="flex items-center justify-between"><h2>Export image</h2><button className="icon" aria-label="Close" onClick={close}><X /></button></header>
    <div className="grid grid-cols-3 gap-2">
      {(['png', 'jpeg', 'webp'] as const).map(f => <button key={f} className="choice justify-center" aria-pressed={format === f}
        onClick={() => setFormat(f)}>{f.toUpperCase()}</button>)}
    </div>
    <TextField name="Filename" value={name} change={rename} />
    <Choice name="Resolution" options={['Original', '1×', '2×', '3×', '4×', 'Custom']} value={scale} change={value => {
      if (value === 'Original') change({ width: picture!.width, height: picture!.height })
      setScale(value)
    }} />
    {scale === 'Custom' && <>
      <Toggle label="Lock aspect ratio" checked={lock} change={setLock} />
      {(['width', 'height'] as const).map(key => <Slider key={key} label={key} value={size[key]} min={1} max={8192} unit="px"
        change={value => {
          const other = key === 'width' ? 'height' : 'width'
          change({ ...custom, [key]: value, [other]: lock ? Math.max(1, Math.round(value * base[other] / base[key])) : custom[other] })
        }} reset={() => change(base)} />)}
    </>}
    {format !== 'png' && <Slider label="Quality" value={quality} min={1} change={setQuality} reset={() => setQuality(92)} />}
    {format === 'png' && <Toggle label="Transparent background" checked={doc.design.background === 'Transparent'}
      change={transparent => {
        if (transparent) previous.current = doc.design.background
        editor().design({ background: transparent ? 'Transparent' : previous.current === 'Transparent' ? 'Solid' : previous.current })
      }} />}
    <div className="export-info"><span>{size.width} × {size.height} px</span><span>{valid ? estimate : 'Too large'}</span></div>
    {!valid && <p className="muted">Maximum 8192 pixels per side and 32 megapixels.</p>}
    <button className="btn primary full" disabled={!valid || busy} onClick={save}><Download />{busy ? 'Rendering…' : 'Download ' + format.toUpperCase()}</button>
  </dialog>
}
