import { useEffect, useState } from 'react'
import { Aperture, Blend, BoxSelect, Check, Copy, Download, Frame, Github, Image, ImagePlus, Layers, Menu, Palette, PenTool, Redo2, RotateCcw, ShieldCheck, Undo2, X } from 'lucide-react'
import { useEditor, set } from './stores/editor'
import { useShortcuts } from './hooks/useShortcuts'
import { pick, loadImage, copy } from './utilities/images'
import { sections } from './types'
import { geometry } from './rendering/geometry'
import { emptySize } from './rendering'
import { Workspace } from './components/canvas/Workspace'
import { BackgroundPanel } from './components/settings/Background'
import { ImagePanel, Shadows, Frames, CanvasPanel } from './components/settings/Panels'
import { Annotations } from './components/settings/Annotations'
import { Presets } from './components/settings/Presets'
import { ExportDialog } from './components/dialogs/Export'

const icons = [Palette, Image, Blend, Frame, BoxSelect, PenTool, Layers]
const panels = [BackgroundPanel, ImagePanel, Shadows, Frames, CanvasPanel, Annotations, Presets]

export default function App() {
  const { doc, tab, picture, history, future, undo, reset, zoom, message, exportOpen, busy } = useEditor()
  const [fullscreen, full] = useState(false)
  const [drawer, show] = useState(false)
  const [dropping, drop] = useState(false)
  const size = geometry(doc.design, picture ?? emptySize).size
  const Panel = panels[sections.indexOf(tab)]
  useShortcuts(() => { full(false); show(false); drop(false) })
  useEffect(() => {
    if (!message) return
    const handle = window.setTimeout(() => set({ message: '' }), 3500)
    return () => clearTimeout(handle)
  }, [message])
  return <div className={'app ' + (fullscreen ? 'fullscreen' : '')}
    onDragOver={e => { e.preventDefault(); if (e.dataTransfer.types.includes('Files')) drop(true) }}
    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) drop(false) }}
    onDrop={e => { e.preventDefault(); drop(false); if (e.dataTransfer.files[0]) void loadImage(e.dataTransfer.files[0]) }}>
    <header className="top">
      <div className="brand"><img src="./logo.svg" alt="" />ShotForge</div>
      <button className="btn import" title="Import image" disabled={busy} onClick={() => pick()}>
        <ImagePlus /><span>{picture ? 'Replace' : 'Import'}</span>
      </button>
      <div className="separator" />
      <button className="icon" title="Undo" disabled={!history.length} onClick={() => undo()}><Undo2 /></button>
      <button className="icon" title="Redo" disabled={!future.length} onClick={() => undo(true)}><Redo2 /></button>
      <button className="icon" title="Reset canvas" onClick={reset}><RotateCcw /></button>
      <div className="flex-1" />
      <a className="icon github" title="ShotForge on GitHub" href="https://github.com/wqzx0/ShotForge" target="_blank" rel="noreferrer"><Github /></a>
      <button className="btn copy" title="Copy image" disabled={!picture || busy} onClick={() => void copy()}><Copy /><span>Copy</span></button>
      <button className="btn primary" title="Export image" disabled={!picture || busy} onClick={() => set({ exportOpen: true })}>
        <Download /><span>Export</span>
      </button>
      <button className="icon mobile" title="Toggle settings" onClick={() => show(!drawer)}><Menu /></button>
    </header>
    <nav aria-label="Editor tools">
      {sections.map((name, i) => {
        const Icon = icons[i]
        return <button key={name} aria-pressed={name === tab} onClick={() => { set({ tab: name }); show(true) }}>
          <Icon />{name}
        </button>
      })}
    </nav>
    <Workspace fullscreen={fullscreen} toggle={() => full(!fullscreen)} />
    {drawer && <button className="scrim" onClick={() => show(false)} aria-label="Close settings" />}
    <aside className={drawer ? 'open' : ''}>
      <div className="panel-title"><h2>{tab}</h2><button className="icon mobile" title="Close settings" onClick={() => show(false)}><X /></button></div>
      <div className="settings" key={tab}><Panel /></div>
    </aside>
    <footer>
      <span><Image />{picture ? picture.width + ' × ' + picture.height : 'No image'}</span>
      <span><Frame />{size.width} × {size.height}</span>
      <span><Aperture />{Math.round(zoom * 100)}%</span>
      <span className="ratio"><BoxSelect />{doc.design.ratio}</span>
      <span className="local"><ShieldCheck />Local processing</span>
    </footer>
    {dropping && <div className="drop"><ImagePlus />Drop to import</div>}
    {exportOpen && picture && <ExportDialog />}
    {message && <div className="toast" role="status"><Check />{message}</div>}
  </div>
}
