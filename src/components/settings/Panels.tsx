import { useEditor } from '../../stores/editor'
import { defaults, ratios, resolutions, shadow, shadows } from '../../presets'
import { Choice, Color, Control, Group, TextField, Toggle, Slider } from '../ui'
import { pick } from '../../utilities/images'
import { clamp, geometry } from '../../rendering/geometry'
import { emptySize } from '../../rendering'

export function ImagePanel() {
  const { design, doc: { design: d } } = useEditor()
  return <>
    <Group name="Layout">
      <Toggle label="Link padding" checked={d.linked} change={linked => design({ linked, paddingY: linked ? d.paddingX : d.paddingY })} />
      <Control field="paddingX" label="Horizontal padding" max={500} unit="px" />
      <Control field="paddingY" label="Vertical padding" max={500} unit="px" />
      <Control field="scale" label="Image scale" min={10} max={200} />
      <Control field="rotation" label="Rotation" min={-180} max={180} unit="°" />
      <div className="grid grid-cols-3 gap-1">{(['Left', 'Center', 'Right'] as const).map((label, i) =>
        <button className="btn" key={label} onClick={() => {
          const g = geometry(d, useEditor.getState().picture ?? emptySize)
          const width = g.scale * (Math.abs(Math.cos(g.radians)) * g.base.width + Math.abs(Math.sin(g.radians)) * g.base.height)
          design({ x: (i - 1) * Math.max(0, 50 - width * 50 / g.size.width), y: 0 })
        }}>{label}</button>)}</div>
      <Control field="x" label="Position X" min={-50} max={50} /><Control field="y" label="Position Y" min={-50} max={50} />
    </Group>
    <Group name="Crop">
      <Control label="Left" field="cropLeft" max={95 - d.cropRight} /><Control label="Right" field="cropRight" max={95 - d.cropLeft} />
      <Control label="Top" field="cropTop" max={95 - d.cropBottom} /><Control label="Bottom" field="cropBottom" max={95 - d.cropTop} />
    </Group>
    <Group name="Border">
      <Control label="Radius" field="radius" max={150} unit="px" /><Control label="Thickness" field="border" max={40} unit="px" />
      <Color name="Border color" value={d.borderColor} change={borderColor => design({ borderColor })} reset={() => design({ borderColor: defaults.borderColor })} />
      <Control label="Border opacity" field="borderOpacity" />
    </Group>
    <Group name="Adjustments">
      <Control label="Image opacity" field="opacity" /><Control label="Brightness" field="brightness" max={200} />
      <Control label="Contrast" field="contrast" max={200} /><Control label="Saturation" field="saturation" max={200} />
    </Group>
  </>
}

export function Shadows() {
  const { design, doc: { design: d } } = useEditor()
  return <>
    <Group name="Shadow presets">
      <div className="grid grid-cols-2 gap-2">{(Object.keys(shadows) as (keyof typeof shadows)[]).map(name =>
        <button className="choice" key={name} onClick={() => design(shadow(name))}
          aria-pressed={Object.entries(shadow(name)).every(([k, v]) => d[k as keyof typeof d] === v)}>
          <span className="shadow-sample" style={{ boxShadow: name === 'None' ? '' : '0 4px ' + shadows[name][3] / 4 + 'px #000b' }} />{name}
        </button>)}</div>
    </Group>
    <Group name="Shadow settings">
      <Color name="Color" value={d.shadowColor} change={shadowColor => design({ shadowColor })} reset={() => design({ shadowColor: defaults.shadowColor })} />
      <Control field="shadowOpacity" label="Opacity" /><Control field="shadowX" label="Horizontal offset" min={-120} max={120} unit="px" />
      <Control field="shadowY" label="Vertical offset" min={-120} max={120} unit="px" />
      <Control field="shadowBlur" label="Blur radius" max={160} unit="px" /><Control field="spread" label="Spread" max={80} unit="px" />
    </Group>
  </>
}

export function Frames() {
  const { design, doc } = useEditor()
  const d = doc.design
  return <>
    <Group name="Window frame">
      <Choice name="Style" options={['None', 'macOS', 'Windows 11', 'Browser', 'Chrome', 'Terminal', 'Minimal']} value={d.frame} change={frame => design({ frame })} />
      {d.frame !== 'None' && <>
        <Toggle label="Dark theme" checked={d.dark} change={dark => design({ dark, frameColor: dark ? '#202023' : '#f6f6f8' })} />
        {d.frame !== 'Browser' && <TextField name="Title" value={d.title} change={title => design({ title })} />}
        {['Browser', 'Chrome'].includes(d.frame) && <>
          <TextField name="Address" value={d.address} change={address => design({ address })} />
          <Toggle label="Navigation buttons" checked={d.navigation} change={navigation => design({ navigation })} />
        </>}
        {d.frame !== 'Minimal' && <Toggle label="Window controls" checked={d.controls} change={controls => design({ controls })} />}
        <button className="btn" onClick={() => pick('icon')}>{doc.icon ? 'Replace icon' : 'Upload icon'}</button>
        {doc.icon && <button className="btn" onClick={() => useEditor.getState().change({ icon: undefined })}>Remove icon</button>}
        <Color name="Frame color" value={d.frameColor} change={frameColor => design({ frameColor })} reset={() => design({ frameColor: defaults.frameColor })} />
        <Control field="thickness" label="Thickness" max={50} unit="px" />
        <Control field="frameRadius" label="Radius" max={120} unit="px" />
      </>}
    </Group>
  </>
}

export function CanvasPanel() {
  const { design, doc: { design: d }, picture } = useEditor()
  const size = geometry(d, picture ?? emptySize).size
  function dimension(key: 'width' | 'height', value: number) {
    const other = key === 'width' ? 'height' : 'width'
    const ratio = size[other] / size[key]
    const n = d.lock ? Math.min(value, 8192 / ratio) : value
    design({ ratio: 'Custom', [key]: Math.round(n), [other]: d.lock ? clamp(Math.round(n * ratio), 1, 8192) : size[other] })
  }
  return <>
    <Group name="Aspect ratio">
      <div className="grid grid-cols-3 gap-2">{ratios.map(ratio => <button className="choice justify-center" key={ratio}
        aria-pressed={d.ratio === ratio} onClick={() => design({ ratio, width: size.width, height: size.height })}>{ratio}</button>)}</div>
    </Group>
    <Group name="Dimensions">
      <Toggle label="Lock aspect ratio" checked={d.lock} change={lock => design({ lock })} />
      {(['width', 'height'] as const).map(key => <Slider key={key} label={key === 'width' ? 'Width' : 'Height'} value={size[key]} min={1} max={8192}
        unit="px" change={n => dimension(key, n)} reset={() => design({ ratio: 'Auto' })} />)}
      {resolutions.map(([name, width, height]) => <button key={name} className="choice" aria-pressed={d.ratio === 'Custom' && width === size.width && height === size.height}
        onClick={() => design({ ratio: 'Custom', width, height })}>{name}</button>)}
    </Group>
  </>
}
