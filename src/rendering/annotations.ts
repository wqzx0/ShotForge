import type { Annotation, Picture, Size } from '../types'

export function annotate(ctx: CanvasRenderingContext2D, items: Annotation[], size: Size, image: Picture, crop: { x: number; y: number }) {
  const sorted = items.toSorted((a, b) => Number(a.type === 'Redact') - Number(b.type === 'Redact'))
  for (const item of sorted) {
    const x = item.x * size.width, y = item.y * size.height
    const w = item.width * size.width, h = item.height * size.height
    const stroke = item.stroke
    ctx.save()
    ctx.fillStyle = ctx.strokeStyle = item.color
    ctx.lineWidth = stroke
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    switch (item.type) {
      case 'Redact':
        ctx.globalAlpha = 1
        ctx.fillRect(x, y, w, h)
        break
      case 'Highlight':
        ctx.globalAlpha = 0.4
        ctx.fillRect(x, y, w, h)
        break
      case 'Rectangle':
        ctx.strokeRect(x, y, w, h)
        break
      case 'Circle':
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
        ctx.stroke()
        break
      case 'Arrow': {
        const angle = Math.atan2(h, w)
        ctx.moveTo(x, y); ctx.lineTo(x + w, y + h)
        for (const dir of [-1, 1]) {
          ctx.moveTo(x + w, y + h)
          ctx.lineTo(x + w - Math.cos(angle + dir * 0.55) * stroke * 4, y + h - Math.sin(angle + dir * 0.55) * stroke * 4)
        }
        ctx.stroke()
        break
      }
      case 'Marker':
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold ' + Math.min(w, h) * 0.55 + 'px "Geist Variable", sans-serif'
        ctx.fillText(item.text, x + w / 2, y + h / 2, w * 0.8)
        break
      case 'Text':
        ctx.font = '600 ' + Math.max(8, h * 0.8) + 'px "Geist Variable", sans-serif'
        ctx.textBaseline = 'middle'
        ctx.fillText(item.text, x, y + h / 2, w)
        break
      case 'Blur':
      case 'Pixelate': {
        const buffer = document.createElement('canvas')
        const scale = item.type === 'Pixelate' ? 1 / (stroke * 2) : 1
        buffer.width = Math.max(1, Math.min(2048, Math.ceil(w * scale)))
        buffer.height = Math.max(1, Math.min(2048, Math.ceil(h * scale)))
        const temp = buffer.getContext('2d')!
        if (item.type === 'Blur') temp.filter = 'blur(' + stroke * 2 + 'px)'
        temp.drawImage(image, crop.x + x, crop.y + y, w, h, 0, 0, buffer.width, buffer.height)
        ctx.imageSmoothingEnabled = item.type !== 'Pixelate'
        ctx.drawImage(buffer, x, y, w, h)
        buffer.width = 0
        break
      }
    }
    ctx.restore()
  }
}
