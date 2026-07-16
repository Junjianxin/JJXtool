import type { ToolContext, ToolModule } from '@/core/types'
import { hint } from '@/ui/options'

interface RGB { r: number; g: number; b: number }
interface HSL { h: number; s: number; l: number }

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

function parseHex(s: string): RGB | null {
  const m = s.trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
  if (!m) return null
  let h = m[1]!
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  }
}

function parseRgb(s: string): RGB | null {
  const m = s.trim().match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i)
  if (!m) return null
  return {
    r: clamp(Math.round(Number(m[1])), 0, 255),
    g: clamp(Math.round(Number(m[2])), 0, 255),
    b: clamp(Math.round(Number(m[3])), 0, 255),
  }
}

function parseHsl(s: string): RGB | null {
  const m = s.trim().match(/^hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?/i)
  if (!m) return null
  return hslToRgb({
    h: Number(m[1]) % 360,
    s: clamp(Number(m[2]), 0, 100),
    l: clamp(Number(m[3]), 0, 100),
  })
}

function rgbToHex({ r, g, b }: RGB): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const R = r / 255
  const G = g / 255
  const B = b / 255
  const max = Math.max(R, G, B)
  const min = Math.min(R, G, B)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === R) h = ((G - B) / d + (G < B ? 6 : 0)) / 6
  else if (max === G) h = ((B - R) / d + 2) / 6
  else h = ((R - G) / d + 4) / 6
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function hslToRgb({ h, s, l }: HSL): RGB {
  const S = s / 100
  const L = l / 100
  const C = (1 - Math.abs(2 * L - 1)) * S
  const X = C * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = L - C / 2
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) [r, g, b] = [C, X, 0]
  else if (h < 120) [r, g, b] = [X, C, 0]
  else if (h < 180) [r, g, b] = [0, C, X]
  else if (h < 240) [r, g, b] = [0, X, C]
  else if (h < 300) [r, g, b] = [X, 0, C]
  else [r, g, b] = [C, 0, X]
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  }
}

function detect(input: string): RGB {
  const s = input.trim()
  return parseHex(s) || parseRgb(s) || parseHsl(s) || (() => {
    throw new Error('无法识别颜色，请输入 hex / rgb() / hsl()')
  })()
}

export default {
  id: 'color',
  title: '颜色转换',
  category: 'generate',
  keywords: ['color', '颜色', 'hex', 'rgb', 'hsl'],
  renderOptions(el, ctx) {
    hint(el, '支持 #RGB / #RRGGBB / rgb() / hsl()')
  },
  convert(input, ctx?: ToolContext) {
    try {
      const rgb = detect(input)
      const hex = rgbToHex(rgb)
      const hsl = rgbToHsl(rgb)
      const rgbStr = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`
      const hslStr = `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`
      ctx?.setExtraOutput(
        `<div style="display:flex;align-items:center;gap:16px;padding:12px">
          <div style="width:72px;height:72px;border-radius:10px;background:${hex};border:1px solid rgba(0,0,0,.12);box-shadow:0 2px 8px rgba(0,0,0,.08)"></div>
          <div style="font-family:ui-monospace,monospace;line-height:1.7">
            <div>${hex}</div>
            <div>${rgbStr}</div>
            <div>${hslStr}</div>
          </div>
        </div>`,
      )
      return `HEX: ${hex}\nRGB: ${rgbStr}\nHSL: ${hslStr}`
    } catch (e) {
      ctx?.setExtraOutput(null)
      throw new Error('颜色转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
