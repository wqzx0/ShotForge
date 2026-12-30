import type { Background, Design, Frame, Pattern, Preset } from '../types'

export const shadows = {
  None: [0, 0, 0, 0, 0], Soft: [20, 0, 12, 32, 0], Minimal: [12, 0, 3, 10, 0],
  Floating: [32, 0, 24, 48, 0], Elevated: [38, 0, 16, 36, 3], Dramatic: [55, 0, 36, 68, 6],
}
export function shadow(name: keyof typeof shadows) {
  const [shadowOpacity, shadowX, shadowY, shadowBlur, spread] = shadows[name]
  return { shadowOpacity, shadowX, shadowY, shadowBlur, spread }
}

export const palette = (background: Background, colors: string[], angle = 135, pattern: Pattern = 'None') => ({
  background, angle, pattern, stops: colors.map((color, i) => ({ color: '#' + color, position: i * 100 / Math.max(1, colors.length - 1) })),
})

const palettes: [string, Background, string, number?, Pattern?][] = [
  ['Iris', 'Mesh', '5547ed a574fa f6adcc 789dff'],
  ['Sunrise', 'Linear', 'ff8863 ffb97e ffe2a6', 135],
  ['Glacier', 'Linear', '2248ca 5c9dfe 97e6ff', 140],
  ['Mint', 'Linear', '007f72 53bea8 d4f8bc', 145],
  ['Rose', 'Mesh', 'ec6d79 ffb8dc d576cf 8935ab'],
  ['Dusk', 'Linear', '272044 4b398d 9262ff', 120],
  ['Lagoon', 'Radial', '81ebdb 2998bd 0b2461'],
  ['Peach', 'Mesh', 'ffe39f ffa874 f87470 ffd3d3'],
  ['Graphite', 'Linear', '202127 575b66 979ba4', 120],
  ['Bloom', 'Linear', 'ff8da9 f2a6d9 b6a0ff'],
  ['Ocean', 'Mesh', '162d66 1273cc 49b7d8 3957fe'],
  ['Sand', 'Linear', 'b19678 f3dfc5 fff6ea'],
  ['Midnight', 'Radial', '29425a 121c31 080b15'],
  ['Obsidian', 'Solid', '08090c'],
  ['Carbon', 'Solid', '27272a', 0, 'Grid'],
  ['Frost', 'Radial', 'ffffff cce4f9 92b4da'],
  ['Arctic', 'Linear', 'e0efff f5feff b8eee9'],
  ['Lavender', 'Linear', 'ae95f8 e2ceff fff3ff'],
  ['Aurora', 'Mesh', '173c4b 2fdfaa 1b70b5 392f86'],
  ['Sunset', 'Mesh', '813aa8 f25f7b ff9283 ffdca3'],
  ['Minimal', 'Solid', 'f4f4f5'],
  ['GitHub Dark', 'Solid', '0d1117', 0, 'Dots'],
  ['Fern', 'Linear', '142f2d 3e6656 99c5a5'],
  ['Lemon', 'Radial', 'ffef9d eecd61 fda842'],
  ['Nightfall', 'Mesh', '19102c 32266a 6443a6 132955'],
  ['Berry', 'Linear', '7d1036 b71966 ff7d85'],
  ['Lilac', 'Solid', 'd4c6ff', 0, 'Crosses'],
  ['Cobalt', 'Solid', '1846d3', 0, 'Diagonal'],
  ['Paper', 'Solid', 'faf6ec', 0, 'Grid'],
  ['Cloud', 'Solid', 'dbe5f1', 0, 'Dots'],
  ['Spruce', 'Solid', '0b3634'],
  ['Ink', 'Radial', '455266 283243 141921'],
  ['Candy', 'Mesh', 'f4caff ab8af0 82d2ff fac3cf'],
  ['Citrus', 'Linear', '9cdd2a f3dd62 fff3b0'],
  ['Copper', 'Radial', 'ea9c6a 97391c 482418'],
  ['Transparent', 'Transparent', 'ffffff'],
]
export const backgrounds = palettes.map(([name, type, colors, angle, pattern]) => ({
  name, ...palette(type, colors.split(' '), angle, pattern),
}))

export const defaults: Design = {
  ...palette('Mesh', ['5547ed', 'a574fa', 'f6adcc', '789dff']),
  backgroundOpacity: 100, blur: 0, noise: 4, patternSize: 32, patternOpacity: 15,
  paddingX: 80, paddingY: 80, linked: true, radius: 16, border: 0, borderColor: '#ffffff', borderOpacity: 75,
  opacity: 100, scale: 100, rotation: 0, x: 0, y: 0, brightness: 100, contrast: 100, saturation: 100,
  cropLeft: 0, cropRight: 0, cropTop: 0, cropBottom: 0,
  ...shadow('Floating'), shadowColor: '#100c28',
  frame: 'None', dark: true, title: 'Untitled', address: 'https://example.com', controls: true, navigation: true,
  thickness: 0, frameColor: '#202023', frameRadius: 16, ratio: 'Auto', width: 1280, height: 720, lock: true,
}

const combinations: [string, number, number, keyof typeof shadows, Frame, boolean][] = [
  ['Midnight', 96, 20, 'Floating', 'macOS', true], ['Graphite', 60, 10, 'Elevated', 'Windows 11', true],
  ['Obsidian', 72, 12, 'Minimal', 'Terminal', true], ['Carbon', 88, 8, 'Soft', 'Minimal', true],
  ['Arctic', 64, 18, 'Soft', 'Browser', false], ['Frost', 120, 24, 'Floating', 'Chrome', false],
  ['Lavender', 90, 22, 'Elevated', 'macOS', false], ['Aurora', 100, 14, 'Dramatic', 'None', true],
  ['Ocean', 80, 16, 'Floating', 'Browser', true], ['Sunset', 110, 26, 'Dramatic', 'None', true],
  ['Minimal', 48, 8, 'Minimal', 'None', false], ['GitHub Dark', 70, 10, 'Soft', 'Terminal', true],
]
export const builtins: Preset[] = combinations.map(([name, pad, radius, effect, frame, dark]) => {
  const { name: id, ...bg } = backgrounds.find(item => item.name === name)!
  return { id, name, design: { ...defaults, ...bg, ...shadow(effect), paddingX: pad, paddingY: pad, radius,
    frameRadius: radius, frame, dark, frameColor: dark ? '#202023' : '#f6f6f8', noise: dark ? 3 : 1 } }
})
export const ratios = ['Auto', '1:1', '4:3', '3:2', '16:9', '16:10', '21:9', '9:16', '4:5', 'Custom']
export const resolutions = [
  ['1280 × 720', 1280, 720], ['1920 × 1080', 1920, 1080], ['2560 × 1440', 2560, 1440], ['3840 × 2160', 3840, 2160],
  ['GitHub Social Preview · 1280 × 640', 1280, 640], ['Instagram Post · 1080 × 1080', 1080, 1080],
  ['Instagram Story · 1080 × 1920', 1080, 1920],
] as const
