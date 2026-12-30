import type { Design, Picture, Size } from '../types'

export function frame(ctx: CanvasRenderingContext2D, d: Design, size: Size, header: number, icon?: Picture) {
  const { width: w, height: h } = size
  const ink = d.dark ? '#f5f5f5' : '#212124'
  const dim = d.dark ? '#99999e' : '#545459'
  const x = -w / 2, y = -h / 2
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = d.frameColor
  ctx.fillRect(0, 0, w, h)
  const mac = d.frame === 'macOS'
  const browser = d.frame === 'Browser' || d.frame === 'Chrome'
  const chrome = d.frame === 'Chrome'
  const minimal = d.frame === 'Minimal'
  const win = d.frame === 'Windows 11'
  const mid = d.thickness + (chrome ? 18 : header / 2)
  const space = d.controls && !minimal ? 75 : 12
  const left = mac ? space : 14
  const right = mac ? 14 : space
  ctx.strokeStyle = ctx.fillStyle = dim
  ctx.lineWidth = 1.4
  if (d.controls && !minimal) {
    if (mac) {
      for (const [i, color] of ['#ff5e57', '#ffbc2e', '#28c940'].entries()) {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(18 + i * 19, mid, 5.5, 0, Math.PI * 2)
        ctx.fill()
      }
    } else {
      ctx.beginPath()
      ctx.moveTo(w - 67, mid + 3); ctx.lineTo(w - 57, mid + 3)
      ctx.rect(w - 43, mid - 5, 9, 9)
      ctx.moveTo(w - 20, mid - 5); ctx.lineTo(w - 10, mid + 5)
      ctx.moveTo(w - 20, mid + 5); ctx.lineTo(w - 10, mid - 5)
      ctx.stroke()
    }
  }
  ctx.fillStyle = ink
  ctx.font = d.frame === 'Terminal' ? '13px "Geist Mono Variable", monospace' : '500 13px "Geist Variable", sans-serif'
  ctx.textBaseline = 'middle'
  if (icon) ctx.drawImage(icon, left, mid - 8, 16, 16)
  if (browser) {
    const row = chrome ? mid + 38 : mid
    if (chrome) {
      ctx.fillStyle = d.dark ? '#ffffff12' : '#0000000c'
      ctx.beginPath(); ctx.roundRect(8, mid - 12, Math.min(196, w - right - 12), 26, 7); ctx.fill()
      ctx.fillStyle = ink
      ctx.fillText(d.title, left + (icon ? 22 : 0), mid, Math.max(1, Math.min(145, w - 105)))
    }
    const start = chrome ? 12 : left + (icon ? 22 : 0)
    const offset = d.navigation ? 67 : 0
    if (d.navigation) {
      for (const direction of [-1, 1]) {
        const cx = start + (direction === -1 ? 8 : 31)
        ctx.beginPath()
        ctx.moveTo(cx - direction * 5, row); ctx.lineTo(cx + direction * 5, row)
        ctx.lineTo(cx, row - 5); ctx.moveTo(cx + direction * 5, row); ctx.lineTo(cx, row + 5)
        ctx.stroke()
      }
      ctx.beginPath(); ctx.arc(start + 53, row, 5.5, 0, Math.PI * 1.65); ctx.stroke()
    }
    ctx.fillStyle = d.dark ? '#ffffff12' : '#0000000b'
    const range = Math.max(1, w - (chrome ? 12 : right) - start - offset)
    ctx.beginPath(); ctx.roundRect(start + offset, row - 13, range, 26, 13); ctx.fill()
    ctx.fillStyle = dim
    ctx.fillText(d.address, start + offset + 13, row, Math.max(1, range - 24))
  } else {
    ctx.textAlign = mac || minimal ? 'center' : 'left'
    ctx.fillText(d.title, mac || minimal ? w / 2 : left + (icon ? 22 : 0), mid, Math.max(1, w - left - right - 24))
    if (win) {
      ctx.fillStyle = d.dark ? '#ffffff13' : '#00000013'
      ctx.fillRect(0, d.thickness + header - 1, w, 1)
    }
  }
  ctx.restore()
}
