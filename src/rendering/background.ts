import type { Design, Picture, Size } from '../types'
import { fit } from './geometry'

type Context = CanvasRenderingContext2D
let grain: HTMLCanvasElement | undefined
function texture() {
  if (grain) return grain
  grain = document.createElement('canvas')
  grain.width = grain.height = 192
  const ctx = grain.getContext('2d')!
  const pixels = ctx.createImageData(192, 192)
  let seed = 41
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    const light = seed >>> 24
    pixels.data.set([light, light, light, 255], i)
  }
  ctx.putImageData(pixels, 0, 0)
  return grain
}

export function background(ctx: Context, d: Design, size: Size, photo?: Picture) {
  const { width: w, height: h } = size
  if (d.background === 'Transparent') return
  const stops = d.stops.toSorted((a, b) => a.position - b.position)
  const angle = d.angle * Math.PI / 180
  const x = Math.sin(angle), y = -Math.cos(angle)
  const length = (Math.abs(x) * w + Math.abs(y) * h) / 2
  const extent = Math.max(w, h)
  ctx.save()
  ctx.globalAlpha = d.backgroundOpacity / 100
  const extra = d.blur * 3
  if (d.blur) ctx.filter = 'blur(' + d.blur * ctx.getTransform().a + 'px)'
  if (d.background === 'Image' && photo) {
    const scale = 1 / fit({ width: w + extra * 2, height: h + extra * 2 }, photo)
    const dw = photo.width * scale, dh = photo.height * scale
    ctx.drawImage(photo, (w - dw) / 2, (h - dh) / 2, dw, dh)
  } else {
    ctx.fillStyle = stops[0].color
    if (d.background === 'Linear' || d.background === 'Radial') {
      const grad = d.background === 'Linear'
        ? ctx.createLinearGradient(w / 2 - x * length, h / 2 - y * length, w / 2 + x * length, h / 2 + y * length)
        : ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2)
      for (const stop of stops) grad.addColorStop(stop.position / 100, stop.color)
      ctx.fillStyle = grad
    }
    ctx.fillRect(-extra, -extra, w + 2 * extra, h + 2 * extra)
    if (d.background === 'Mesh') {
      const points = [[0, 0], [1, 0], [1, 1], [0, 1], [0.5, 0.5]]
      for (const [i, stop] of stops.entries()) {
        const [px, py] = points[i % points.length]
        const grad = ctx.createRadialGradient(px * w, py * h, 0, px * w, py * h, extent * (0.64 + stop.position / 350))
        grad.addColorStop(0, stop.color)
        grad.addColorStop(1, stop.color + '00')
        ctx.fillStyle = grad
        ctx.fillRect(-extra, -extra, w + 2 * extra, h + 2 * extra)
      }
    }
  }
  ctx.filter = 'none'
  if (d.pattern !== 'None') {
    ctx.globalAlpha *= d.patternOpacity / 100
    const s = d.patternSize
    ctx.strokeStyle = ctx.fillStyle = '#ffffff'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 0; x <= w + s; x += s) {
      if (d.pattern === 'Grid') { ctx.moveTo(x, 0); ctx.lineTo(x, h) }
      if (d.pattern === 'Diagonal') { ctx.moveTo(x - h, h); ctx.lineTo(x, 0) }
      if (d.pattern === 'Dots' || d.pattern === 'Crosses') for (let y = 0; y <= h; y += s) {
        if (d.pattern === 'Dots') { ctx.moveTo(x + 1.5, y); ctx.arc(x, y, 1.5, 0, Math.PI * 2) }
        else { ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4) }
      }
    }
    if (d.pattern === 'Grid') for (let y = 0; y <= h; y += s) { ctx.moveTo(0, y); ctx.lineTo(w, y) }
    if (d.pattern === 'Dots') ctx.fill()
    else ctx.stroke()
  }
  if (d.noise) {
    ctx.globalAlpha = d.noise / 100 * d.backgroundOpacity / 100
    ctx.fillStyle = ctx.createPattern(texture(), 'repeat')!
    ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()
}
