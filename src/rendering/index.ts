import { geometry, fit } from './geometry'
import { background } from './background'
import { frame } from './frame'
import { annotate } from './annotations'
import type { Document, Picture, Size } from '../types'

export const emptySize = { width: 1120, height: 640 }
export function render(canvas: HTMLCanvasElement, doc: Document, picture?: Picture, target?: Size, raw = false, jpeg = false) {
  const d = doc.design
  const source = picture ?? emptySize
  const g = geometry(d, source)
  const size = raw ? source : g.size
  const out = target ?? size
  if (canvas.width !== out.width || canvas.height !== out.height) {
    canvas.width = out.width
    canvas.height = out.height
  }
  const ctx = canvas.getContext('2d')!
  ctx.resetTransform()
  ctx.clearRect(0, 0, out.width, out.height)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const scale = fit(size, out)
  ctx.translate((out.width - size.width * scale) / 2, (out.height - size.height * scale) / 2)
  ctx.scale(scale, scale)
  if (jpeg) {
    ctx.fillStyle = 'white'
    ctx.fillRect(-out.width, -out.height, out.width * 3, out.height * 3)
  }
  if (raw && picture) {
    ctx.drawImage(picture, 0, 0)
    return
  }
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, size.width, size.height); ctx.clip()
  background(ctx, d, size, doc.background)
  if (picture) {
    const { width: w, height: h } = g.base
    const radius = Math.min(d.frame === 'None' ? d.radius : d.frameRadius, w / 2, h / 2)
    ctx.translate(g.center.x, g.center.y)
    ctx.rotate(g.radians)
    ctx.scale(g.scale, g.scale)
    if (d.shadowOpacity) {
      ctx.save()
      ctx.shadowColor = d.shadowColor + Math.round(255 * d.shadowOpacity / 100).toString(16).padStart(2, '0')
      ctx.shadowBlur = d.shadowBlur * scale * g.scale
      ctx.shadowOffsetX = d.shadowX * scale * g.scale
      ctx.shadowOffsetY = d.shadowY * scale * g.scale
      ctx.fillStyle = ctx.shadowColor
      const spread = d.spread
      ctx.beginPath()
      ctx.rect(-w - 1000, -h - 1000, 2 * w + 2000, 2 * h + 2000)
      ctx.roundRect(-w / 2, -h / 2, w, h, radius)
      ctx.clip('evenodd')
      ctx.beginPath()
      ctx.roundRect(-w / 2 - spread, -h / 2 - spread, w + spread * 2, h + spread * 2, radius + spread)
      ctx.fill()
      ctx.restore()
    }
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, radius); ctx.clip()
    ctx.globalAlpha = d.opacity / 100
    if (g.header) frame(ctx, d, g.base, g.header, doc.icon)
    const { crop, image } = g
    ctx.translate(image.x, image.y)
    ctx.filter = 'brightness(' + d.brightness + '%) contrast(' + d.contrast + '%) saturate(' + d.saturation + '%)'
    ctx.drawImage(picture, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height)
    ctx.filter = 'none'
    ctx.globalAlpha = 1
    ctx.save()
    ctx.beginPath(); ctx.rect(0, 0, crop.width, crop.height); ctx.clip()
    annotate(ctx, doc.annotations, crop, picture, crop)
    ctx.restore()
    if (d.border) {
      ctx.strokeStyle = d.borderColor
      ctx.globalAlpha = d.borderOpacity / 100
      ctx.lineWidth = d.border * 2
      ctx.beginPath(); ctx.roundRect(-w / 2 - image.x, -h / 2 - image.y, w, h, radius); ctx.stroke()
    }
  }
  ctx.restore()
}
