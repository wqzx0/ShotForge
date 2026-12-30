import { useLayoutEffect, useRef, useState } from 'react'
import { Check, Heart, ImagePlus, Plus, Shuffle, Trash2 } from 'lucide-react'
import { backgrounds, defaults } from '../../presets'
import { editor, set, useEditor } from '../../stores/editor'
import { background } from '../../rendering/background'
import { pick } from '../../utilities/images'
import { Choice, Color, Control, Group, Slider } from '../ui'
import type { Design } from '../../types'

type Palette = typeof backgrounds[number]

function Tile({ value, active }: { value: Palette; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!
    background(ctx, { ...defaults, ...value, noise: 0 }, { width: 100, height: 80 })
  }, [value])
  return <button className={'swatch ' + (active ? 'chosen' : '')} aria-label={value.name} title={value.name}
    onClick={() => apply(value)}>
    <canvas ref={ref} width={100} height={80} />
    {active && <Check size={17} />}
  </button>
}

function apply({ background, stops, angle, pattern }: Palette) {
  editor().design({ background, stops, angle, pattern, backgroundOpacity: 100 })
}

export function BackgroundPanel() {
  const { doc, design, favorites } = useEditor()
  const d = doc.design
  const [filter, setFilter] = useState('All')
  const [expanded, expand] = useState(false)
  const list = backgrounds.filter(p => filter === 'All' || (filter === 'Favorites' ? favorites.includes(p.name)
    : filter === 'Patterns' ? p.pattern !== 'None' : filter === 'Gradients' ? ['Radial', 'Linear', 'Mesh'].includes(p.background)
    : p.background === 'Solid' && p.pattern === 'None'))
  const active = backgrounds.find(p => p.background === d.background && p.pattern === d.pattern && p.angle === d.angle &&
    JSON.stringify(p.stops) === JSON.stringify(d.stops))
  const favorite = active && favorites.includes(active.name)
  const changeType = (type: Design['background']) => {
    if (type === 'Image' && !doc.background) return pick('background')
    const stops = d.stops.length === 1 && type !== 'Solid' ? [...d.stops, { color: '#b2a1ff', position: 100 }] : d.stops
    design({ background: type, stops })
  }
  return <>
    <Group name="Backgrounds">
      <div className="flex items-center gap-2">
        <select aria-label="Filter backgrounds" className="flex-1" value={filter} onChange={e => setFilter(e.target.value)}>
          {['All', 'Gradients', 'Solid', 'Patterns', 'Favorites'].map(name => <option key={name}>{name}</option>)}
        </select>
        <button className="icon" title="Favorite background" aria-label="Favorite background" disabled={!active}
          aria-pressed={!!favorite} onClick={() => active && set({ favorites: favorite ? favorites.filter(n => n !== active.name) : [...favorites, active.name] })}>
          <Heart size={16} fill={favorite ? 'currentColor' : 'none'} />
        </button>
        <button className="icon" title="Random background" aria-label="Random background" onClick={() => {
          const options = backgrounds.filter(p => p !== active && p.background !== 'Transparent')
          apply(options[Math.floor(Math.random() * options.length)])
        }}><Shuffle size={16} /></button>
      </div>
      <div className="swatches">
        {(expanded ? list : list.slice(0, 15)).map(p => <Tile key={p.name} value={p} active={active === p} />)}
      </div>
      {!list.length && <span className="muted">Use the heart to save a background.</span>}
      {list.length > 15 && <button className="text-button" onClick={() => expand(!expanded)}>
        {expanded ? 'Show fewer' : 'View all ' + list.length + ' backgrounds'}
      </button>}
      <button className="btn full" onClick={() => pick('background')}><ImagePlus />Upload background</button>
    </Group>
    <Group name="Appearance">
      <Choice name="Type" options={['Solid', 'Linear', 'Radial', 'Mesh', 'Transparent', 'Image']} value={d.background} change={changeType} />
      {d.background !== 'Transparent' && <>
        {d.background !== 'Image' && d.stops.slice(0, d.background === 'Solid' ? 1 : undefined).map((stop, index) => {
          const update = (patch: Partial<typeof stop>) => design({ stops: d.stops.map((s, i) => i === index ? { ...s, ...patch } : s) })
          return <div key={index} className="grid gap-2">
            <Color name={d.background === 'Solid' ? 'Color' : 'Color ' + (index + 1)} value={stop.color}
              change={color => update({ color })} reset={() => update({ color: defaults.stops[index % 4].color })} />
            {d.background !== 'Solid' && <div className="flex items-center gap-2">
              <div className="flex-1"><Slider label={'Stop ' + (index + 1)} value={stop.position} change={position => update({ position })}
                reset={() => update({ position: index * 100 / (d.stops.length - 1) })} /></div>
              {d.stops.length > 2 && <button className="icon" title="Remove stop" onClick={() => design({ stops: d.stops.filter((_, i) => i !== index) })}><Trash2 /></button>}
            </div>}
          </div>
        })}
        {d.background !== 'Solid' && d.background !== 'Image' && d.stops.length < 5 &&
          <button className="btn" onClick={() => design({ stops: [...d.stops, { color: '#ffffff', position: 50 }] })}><Plus />Add stop</button>}
        {d.background === 'Linear' && <Control field="angle" label="Direction" max={360} unit="°" />}
        <Control field="backgroundOpacity" label="Opacity" /><Control field="blur" label="Blur" max={60} unit="px" />
        <Control field="noise" label="Noise" max={40} />
      </>}
    </Group>
    <Group name="Patterns" open={false}>
      <Choice name="Pattern" options={['None', 'Grid', 'Dots', 'Diagonal', 'Crosses']} value={d.pattern} change={pattern => design({ pattern })} />
      <Control field="patternSize" label="Size" min={8} max={150} unit="px" />
      <Control field="patternOpacity" label="Pattern opacity" />
    </Group>
  </>
}
