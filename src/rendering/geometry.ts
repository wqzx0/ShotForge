import type { Box, Design, Point, Size } from '../types'

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const fit = (size: Size, container: Size) => Math.min(container.width / size.width, container.height / size.height)
export const limit = (width: number, height: number) => width > 0 && height > 0 && width <= 8192 && height <= 8192 && width * height <= 32_000_000

export function geometry(d: Design, source: Size) {
  const crop = {
    x: source.width * d.cropLeft / 100, y: source.height * d.cropTop / 100,
    width: source.width * (100 - d.cropLeft - d.cropRight) / 100,
    height: source.height * (100 - d.cropTop - d.cropBottom) / 100,
  }
  const header = d.frame === 'None' ? 0 : d.frame === 'Chrome' ? 76 : d.frame === 'Minimal' ? 26 : 40
  const rim = header ? d.thickness : 0
  const base = { width: crop.width + 2 * rim, height: crop.height + header + 2 * rim }
  const radians = d.rotation * Math.PI / 180
  const sin = Math.abs(Math.sin(radians)), cos = Math.abs(Math.cos(radians))
  const rotated = { width: base.width * cos + base.height * sin, height: base.width * sin + base.height * cos }
  let width = rotated.width + d.paddingX * 2, height = rotated.height + d.paddingY * 2
  if (d.ratio === 'Custom') {
    width = d.width
    height = d.height
  } else if (d.ratio !== 'Auto') {
    const [w, h] = d.ratio.split(':').map(Number)
    const ratio = w / h
    width = Math.max(width, height * ratio)
    height = width / ratio
  }
  const size = { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) }
  const available = { width: Math.max(1, width - d.paddingX * 2), height: Math.max(1, height - d.paddingY * 2) }
  const scale = fit(rotated, available) * d.scale / 100
  const center = { x: width * (0.5 + d.x / 100), y: height * (0.5 + d.y / 100) }
  const image: Box = { x: -base.width / 2 + rim, y: -base.height / 2 + header + rim, width: crop.width, height: crop.height }
  return { size, crop, base, image, radians, center, scale, header }
}

export function local(point: Point, g: ReturnType<typeof geometry>): Point {
  const dx = (point.x - g.center.x) / g.scale, dy = (point.y - g.center.y) / g.scale
  const cos = Math.cos(g.radians), sin = Math.sin(g.radians)
  return { x: (dx * cos + dy * sin - g.image.x) / g.crop.width,
    y: (dy * cos - dx * sin - g.image.y) / g.crop.height }
}

export function outputSize(base: Size, factor: number, custom?: Size): Size {
  return custom ?? { width: Math.round(base.width * factor), height: Math.round(base.height * factor) }
}
