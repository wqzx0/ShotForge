import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function screenshot(page: Page) {
  const bytes = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 800; c.height = 400
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#0088ee'
    ctx.fillRect(0, 0, c.width, c.height)
    return c.toDataURL().split(',')[1]
  })
  return { name: 'capture.png', mimeType: 'image/png', buffer: Buffer.from(bytes, 'base64') }
}

async function upload(page: Page) {
  const input = page.waitForEvent('filechooser')
  await page.getByTitle('Import image').click()
  await (await input).setFiles(await screenshot(page))
  await expect(page.getByTitle('Export image')).toBeEnabled()
}

async function exportImage(page: Page, format = 'PNG') {
  await page.getByTitle('Export image').click()
  await page.getByRole('button', { name: format, exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download ' + format }).click()
  const download = await pending
  const bytes = await readFile(await download.path())
  return page.evaluate(async data => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))]))
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width; canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0)
    return { width: bitmap.width, height: bitmap.height,
      center: [...ctx.getImageData(bitmap.width / 2, bitmap.height / 2, 1, 1).data],
      corner: [...ctx.getImageData(0, 0, 1, 1).data] }
  }, bytes.toString('base64'))
}

test.beforeEach(async ({ page }) => { await page.goto('/') })
test('import, background, positioning, undo, redo and private preferences', async ({ page }) => {
  await upload(page)
  await page.getByTitle('Sunrise').click()
  await page.getByRole('button', { name: 'Image', exact: true }).click()
  const box = (await page.locator('.artboard canvas').boundingBox())!
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 50, y); await page.mouse.up()
  const field = page.getByLabel('Position X value')
  await expect(field).not.toHaveValue('0')
  await page.getByTitle('Undo', { exact: true }).click()
  await expect(field).toHaveValue('0')
  await page.getByTitle('Redo', { exact: true }).click()
  await expect(field).not.toHaveValue('0')
  await page.waitForTimeout(300)
  await page.reload()
  await expect(page.getByTitle('Export image')).toBeDisabled()
  await expect(page.getByTitle('Sunrise')).toHaveClass(/chosen/)
  expect(await page.evaluate(() => localStorage.getItem('shotforge:v1'))).not.toContain('data:image')
})

test('custom presets and clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await upload(page)
  await page.getByRole('button', { name: 'Presets' }).click()
  await page.getByTitle('Apply Graphite').click()
  page.once('dialog', dialog => dialog.accept('My design'))
  await page.getByText('Save current design').click()
  await expect(page.getByTitle('Apply My design')).toBeVisible()
  await page.getByTitle('Copy image').click()
  await expect(page.getByRole('status')).toContainText('copied')
  expect(await page.evaluate(async () => (await navigator.clipboard.read())[0].types)).toContain('image/png')
})

test('flattened redactions and transparent 4K PNG', async ({ page }) => {
  await upload(page)
  await page.getByRole('button', { name: 'Canvas', exact: true }).click()
  await page.getByText('3840 × 2160', { exact: true }).first().click()
  await page.getByRole('button', { name: 'Annotations' }).click()
  await page.getByRole('button', { name: 'Redact' }).click()
  const box = (await page.locator('.artboard canvas').boundingBox())!
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x - 45, y - 25); await page.mouse.down(); await page.mouse.move(x + 45, y + 25); await page.mouse.up()
  await page.getByRole('button', { name: 'Background', exact: true }).click()
  await page.getByRole('combobox', { name: 'Type', exact: true }).selectOption('Transparent')
  const result = await exportImage(page)
  expect([result.width, result.height]).toEqual([3840, 2160])
  expect(result.center).toEqual([0, 0, 0, 255])
  expect(result.corner[3]).toBe(0)
})

test('JPEG and WebP export', async ({ page }) => {
  await upload(page)
  for (const format of ['JPEG', 'WEBP']) {
    const result = await exportImage(page, format)
    expect(result.width).toBe(960)
    expect(result.height).toBe(560)
  }
})

test('drop, replace, resize, crop and preserve the design', async ({ page }) => {
  const image = await screenshot(page)
  await page.evaluate(bytes => {
    const data = new DataTransfer()
    data.items.add(new File([Uint8Array.from(atob(bytes), c => c.charCodeAt(0))], 'drop.png', { type: 'image/png' }))
    document.querySelector('.app')!.dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: data }))
  }, image.buffer.toString('base64'))
  await expect(page.getByTitle('Export image')).toBeEnabled()
  await page.getByRole('button', { name: 'Image', exact: true }).click()
  const crop = page.getByLabel('Left value')
  await crop.fill('25')
  await crop.press('Enter')
  await expect(page.locator('footer')).toContainText('760 × 560')
  await upload(page)
  await expect(crop).toHaveValue('25')
  await page.getByTitle('Zoom in').click()
  await expect(page.locator('footer')).toContainText('110%')
  await page.keyboard.press('Control+0')
  await expect(page.locator('footer')).toContainText('100%')
  await page.getByTitle('Export image').click()
  await page.getByRole('combobox', { name: 'Resolution' }).selectOption('Original')
  await expect(page.locator('.export-info')).toContainText('800 × 400 px')
  await page.getByRole('combobox', { name: 'Resolution' }).selectOption('4×')
  await expect(page.locator('.export-info')).toContainText('3040 × 2240 px')
})

test('paste, replace with an invalid file, and retain the original', async ({ page }) => {
  const image = await screenshot(page)
  await page.evaluate(bytes => {
    const data = new DataTransfer()
    data.items.add(new File([Uint8Array.from(atob(bytes), c => c.charCodeAt(0))], 'paste.png', { type: 'image/png' }))
    document.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData: data }))
  }, image.buffer.toString('base64'))
  await expect(page.getByTitle('Export image')).toBeEnabled()
  const chooser = page.waitForEvent('filechooser')
  await page.getByTitle('Import image').click()
  await (await chooser).setFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('broken') })
  await expect(page.getByRole('status')).toContainText('valid')
  await expect(page.locator('footer')).toContainText('800 × 400')
})
