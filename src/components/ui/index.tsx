import { useState, type ReactNode } from 'react'
import { ChevronDown, RotateCcw } from 'lucide-react'
import { useEditor } from '../../stores/editor'
import { defaults } from '../../presets'
import type { Design, Numeric } from '../../types'
import { clamp } from '../../rendering/geometry'

export function Group({ name, children, open = true }: { name: string; children: ReactNode; open?: boolean }) {
  const [expanded, set] = useState(open)
  return <section className="group-panel">
    <button className="group-title" aria-expanded={expanded} onClick={() => set(!expanded)}>
      {name}<ChevronDown size={15} className={expanded ? '' : '-rotate-90'} />
    </button>
    {expanded && <div className="group-content">{children}</div>}
  </section>
}

export function Reset({ action, label }: { action: () => void; label: string }) {
  return <button className="reset" title={'Reset ' + label} aria-label={'Reset ' + label} onClick={action}><RotateCcw size={12}/></button>
}

export function Slider({ label, value, min = 0, max = 100, change, reset, unit = '%' }: {
  label: string; value: number; min?: number; max?: number; change: (v: number) => void; reset: () => void; unit?: string
}) {
  const { begin, finish } = useEditor()
  const [draft, setDraft] = useState<string>()
  const commit = () => {
    if (draft !== undefined && draft.trim() && Number.isFinite(+draft)) change(clamp(Math.round(+draft), min, max))
    setDraft(undefined)
  }
  return <div className="slider">
    <div className="flex items-center gap-2">
      <span className="mr-auto">{label}</span>
      <Reset action={reset} label={label} />
      <div className="number">
        <input aria-label={label + ' value'} type="number" min={min} max={max} value={draft ?? Math.round(value)}
          onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') setDraft(undefined)
          }} />
        <span>{unit}</span>
      </div>
    </div>
    <input type="range" aria-label={label} min={min} max={max} value={value}
      style={{ backgroundSize: (value - min) / (max - min) * 100 + '% 100%' }}
      onPointerDown={begin} onPointerUp={() => finish()} onPointerCancel={() => finish(true)}
      onBlur={() => finish()} onChange={e => change(+e.target.value)} />
  </div>
}

export function Control({ field, label, min, max, unit }: { field: Numeric; label: string; min?: number; max?: number; unit?: string }) {
  const { doc: { design: d }, design } = useEditor()
  function apply(value: number) {
    const patch: Partial<Design> = { [field]: value }
    if (d.linked && (field === 'paddingX' || field === 'paddingY')) patch.paddingX = patch.paddingY = value
    design(patch)
  }
  return <Slider label={label} value={d[field]} min={min} max={max} unit={unit} change={apply} reset={() => apply(defaults[field])} />
}

export function Choice<T extends string>({ name, options, value, change }: {
  name: string; options: readonly T[]; value: T; change: (v: T) => void
}) {
  return <label className="field">{name}<select value={value} onChange={e => change(e.target.value as T)}>
    {options.map(option => <option key={option}>{option}</option>)}
  </select></label>
}

export function Toggle({ label, checked, change }: { label: string; checked: boolean; change: (value: boolean) => void }) {
  return <label className="toggle">{label}<input type="checkbox" checked={checked} onChange={e => change(e.target.checked)} /></label>
}

export function TextField({ name, value, change }: { name: string; value: string; change: (v: string) => void }) {
  return <label className="field">{name}<input value={value} onChange={e => change(e.target.value)} /></label>
}

export function parseColor(raw: string): string | undefined {
  const input = raw.trim()
  const value = /^[0-9a-f]{6}$/i.test(input) ? '#' + input : input
  if (!/^(#[\da-f]{3}|#[\da-f]{6}|rgb\([\d.,% ]+\)|hsl\([\d.,% ]+\))$/i.test(value) || !CSS.supports('color', value)) return
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.fillStyle = value
  return ctx.fillStyle
}

export function Color({ name, value, change, reset }: { name: string; value: string; change: (v: string) => void; reset?: () => void }) {
  const [draft, setDraft] = useState<string>()
  return <div className="flex items-center gap-2">
    <span className="mr-auto">{name}</span>
    {reset && <Reset label={name} action={reset} />}
    <div className="color">
      <input type="color" aria-label={name + ' picker'} value={value} onChange={e => change(e.target.value)} />
      <input aria-label={name} title="HEX, RGB or HSL" value={draft ?? value.toUpperCase()}
        onChange={e => setDraft(e.target.value)} onBlur={() => {
          const parsed = draft && parseColor(draft)
          if (parsed) change(parsed)
          setDraft(undefined)
        }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />
    </div>
  </div>
}
