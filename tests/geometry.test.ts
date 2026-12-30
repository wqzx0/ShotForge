import { describe, expect, it } from 'vitest'
import { backgrounds, builtins, defaults, ratios, resolutions, shadows } from '../src/presets'
import { geometry, limit, local, outputSize } from '../src/rendering/geometry'

const image = { width: 1200, height: 800 }
describe('screenshot geometry', () => {
  it('uses native pixels and independent padding for Auto', () => {
    const g = geometry({ ...defaults, paddingX: 60, paddingY: 40 }, image)
    expect(g.size).toEqual({ width: 1320, height: 880 })
    expect(g.scale).toBe(1)
  })
  it('crops before sizing the frame and rotates without clipping', () => {
    const g = geometry({ ...defaults, cropLeft: 20, cropRight: 10, frame: 'macOS', thickness: 4, rotation: 90 }, image)
    expect(g.crop.width).toBe(840)
    expect(g.size).toEqual({ width: 1008, height: 1008 })
    expect(g.scale).toBeCloseTo(1)
  })
  it('maps rotated and translated screen positions to image coordinates', () => {
    const g = geometry({ ...defaults, x: 10, rotation: 90, scale: 75 }, image)
    const p = local({ x: g.center.x, y: g.center.y + 300 * g.scale }, g)
    expect(p.x).toBeCloseTo(0.75)
    expect(p.y).toBeCloseTo(0.5)
  })
  it('matches standard ratios and exact custom resolutions', () => {
    for (const ratio of ratios.slice(1, -1)) {
      const [w, h] = ratio.split(':').map(Number)
      const size = geometry({ ...defaults, ratio }, image).size
      expect(size.width / size.height).toBeCloseTo(w / h, 2)
    }
    for (const [, width, height] of resolutions) {
      expect(geometry({ ...defaults, ratio: 'Custom', width, height }, image).size).toEqual({ width, height })
    }
  })
  it('scales export dimensions and limits allocation size', () => {
    expect(outputSize(image, 4)).toEqual({ width: 4800, height: 3200 })
    expect(limit(3840, 2160)).toBe(true)
    expect(limit(8193, 10)).toBe(false)
    expect(limit(8000, 8000)).toBe(false)
  })
  it('includes distinct background and design presets', () => {
    expect(new Set(backgrounds.map(p => p.name)).size).toBeGreaterThanOrEqual(30)
    expect(new Set(builtins.map(p => p.id)).size).toBeGreaterThanOrEqual(12)
    expect(Object.keys(shadows)).toHaveLength(6)
    for (const p of backgrounds) for (const stop of p.stops) expect(stop.color).toMatch(/^#[a-f0-9]{6}$/i)
  })
})
