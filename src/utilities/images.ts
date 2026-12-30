import { editor, notify, set } from '../stores/editor'
import { geometry, limit } from '../rendering/geometry'
import { render } from '../rendering'
import type { Format, Picture, Size } from '../types'

export type Destination = 'picture' | 'background' | 'icon'
export const accept = 'image/png,image/jpeg,image/webp,image/avif,.png,.jpg,.jpeg,.webp,.avif'
export function pick(destination: Destination = 'picture') {
  const selector = document.createElement('input')
  selector.type = 'file'
  selector.accept = accept
  selector.onchange = () => { if (selector.files?.[0]) void loadImage(selector.files[0], destination) }
  selector.click()
}

async function decode(file: Blob): Promise<Picture> {
  if (file.size > 64 * 1024 * 1024) throw Error('Choose an image smaller than 64 MB.')
  const bytes = new Uint8Array(await file.slice(0, 40).arrayBuffer())
  const signature = String.fromCharCode(...bytes)
  if (!(signature.startsWith('\x89PNG\r\n\x1a\n') || signature.startsWith('\xff\xd8\xff') ||
    (signature.startsWith('RIFF') && signature.slice(8, 12) === 'WEBP') ||
    (signature.slice(4, 8) === 'ftyp' && /avif|avis/.test(signature)))) {
    throw Error('Choose a valid PNG, JPEG, WebP or AVIF image.')
  }
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file) } catch { /* Try the browser’s image decoder. */ }
  }
  const image = new Image()
  const url = URL.createObjectURL(file)
  try {
    image.src = url
    await image.decode()
    return image
  } catch { throw Error('This image is damaged or unsupported by your browser.') }
  finally { URL.revokeObjectURL(url) }
}

export async function loadImage(file: File, destination: Destination = 'picture') {
  if (editor().busy) return
  set({ busy: true })
  try {
    const picture = await decode(file)
    if (!limit(picture.width, picture.height)) {
      if ('close' in picture) picture.close()
      throw Error('Image exceeds 8192 pixels on one side or 32 megapixels.')
    }
    const state = editor()
    if (destination === 'picture') {
      if (state.picture && 'close' in state.picture) state.picture.close()
      set({ picture, filename: file.name.replace(/\.[^.]+$/, '') || 'screenshot', zoom: 1, before: false,
        selected: undefined, tool: 'Select', doc: { ...state.doc, annotations: [] }, history: [], future: [] })
    } else if (destination === 'background') {
      state.change({ background: picture, design: { ...state.doc.design, background: 'Image' } })
    } else state.change({ icon: picture })
  } catch (error) { notify(error instanceof Error ? error.message : 'Unable to open image.') }
  finally { set({ busy: false }) }
}

export async function encode(format: Format, size: Size, quality: number) {
  const { picture, doc } = editor()
  if (!picture) throw Error('Import a screenshot first.')
  if (!limit(size.width, size.height)) throw Error('Output must fit within 8192 pixels per side and 32 megapixels.')
  const canvas = document.createElement('canvas')
  try {
    render(canvas, doc, picture, size, false, format === 'jpeg')
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/' + format, quality / 100))
    if (!blob || blob.type !== 'image/' + format) throw Error('Your browser cannot export this format. Try PNG.')
    return blob
  } finally { canvas.width = canvas.height = 0 }
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}

export async function copy() {
  const { doc, picture, busy } = editor()
  if (!picture || busy) return
  set({ busy: true })
  const blob = encode('png', geometry(doc.design, picture).size, 100)
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw Error('Clipboard unavailable')
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    notify('Image copied to clipboard')
  } catch {
    try {
      download(await blob, 'screenshot.png')
      notify('Clipboard unavailable. Downloaded a PNG instead.')
    } catch (error) { notify(String(error)) }
  } finally { set({ busy: false }) }
}
