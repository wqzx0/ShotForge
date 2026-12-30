export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type Box = Point & Size
export type Picture = ImageBitmap | HTMLImageElement
export const tools = ['Select', 'Text', 'Arrow', 'Rectangle', 'Circle', 'Marker', 'Highlight', 'Blur', 'Pixelate', 'Redact'] as const
export type Tool = typeof tools[number]
export type Annotation = Box & {
  id: string; type: Exclude<Tool, 'Select'>; color: string; stroke: number; text: string
}
export type Background = 'Solid' | 'Linear' | 'Radial' | 'Mesh' | 'Transparent' | 'Image'
export type Pattern = 'None' | 'Grid' | 'Dots' | 'Diagonal' | 'Crosses'
export type Frame = 'None' | 'macOS' | 'Windows 11' | 'Browser' | 'Chrome' | 'Terminal' | 'Minimal'
export type Stop = { color: string; position: number }
export type Design = {
  background: Background; stops: Stop[]; angle: number; backgroundOpacity: number; blur: number; noise: number
  pattern: Pattern; patternSize: number; patternOpacity: number
  paddingX: number; paddingY: number; linked: boolean; radius: number; border: number; borderColor: string; borderOpacity: number
  opacity: number; scale: number; rotation: number; x: number; y: number; brightness: number; contrast: number; saturation: number
  cropLeft: number; cropRight: number; cropTop: number; cropBottom: number
  shadowColor: string; shadowOpacity: number; shadowX: number; shadowY: number; shadowBlur: number; spread: number
  frame: Frame; dark: boolean; title: string; address: string; controls: boolean; navigation: boolean; thickness: number
  frameColor: string; frameRadius: number; ratio: string; width: number; height: number; lock: boolean
}
export type Numeric = { [K in keyof Design]: Design[K] extends number ? K : never }[keyof Design]
export type Document = { design: Design; annotations: Annotation[]; background?: Picture; icon?: Picture }
export type Preset = { id: string; name: string; design: Design }
export type Format = 'png' | 'jpeg' | 'webp'
export const sections = ['Background', 'Image', 'Shadows', 'Frames', 'Canvas', 'Annotations', 'Presets'] as const
export type Section = typeof sections[number]
