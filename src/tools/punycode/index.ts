import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

let mode = 'encode'

/** Minimal Punycode (RFC 3492) for IDN labels */
const BASE = 36
const TMIN = 1
const TMAX = 26
const SKEW = 38
const DAMP = 700
const INITIAL_BIAS = 72
const INITIAL_N = 128
const DELIMITER = '-'

function adapt(delta: number, numPoints: number, firstTime: boolean): number {
  let d = firstTime ? Math.floor(delta / DAMP) : delta >> 1
  d += Math.floor(d / numPoints)
  let k = 0
  while (d > ((BASE - TMIN) * TMAX) >> 1) {
    d = Math.floor(d / (BASE - TMIN))
    k += BASE
  }
  return k + Math.floor(((BASE - TMIN + 1) * d) / (d + SKEW))
}

function encodeDigit(d: number): string {
  return String.fromCharCode(d + 22 + 75 * (d < 26 ? 1 : 0))
}

function decodeDigit(cp: number): number {
  if (cp - 48 < 10) return cp - 22
  if (cp - 65 < 26) return cp - 65
  if (cp - 97 < 26) return cp - 97
  return BASE
}

function encodeLabel(input: string): string {
  const output: string[] = []
  const inputCPs = [...input].map((c) => c.codePointAt(0)!)
  let n = INITIAL_N
  let delta = 0
  let bias = INITIAL_BIAS
  let h = 0
  let b = 0

  for (const c of inputCPs) {
    if (c < 0x80) {
      output.push(String.fromCharCode(c))
      h++
      b++
    }
  }
  if (b > 0) output.push(DELIMITER)

  while (h < inputCPs.length) {
    let m = Infinity
    for (const c of inputCPs) {
      if (c >= n && c < m) m = c
    }
    delta += (m - n) * (h + 1)
    n = m
    for (const c of inputCPs) {
      if (c < n) {
        delta++
      } else if (c === n) {
        let q = delta
        for (let k = BASE; ; k += BASE) {
          const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias
          if (q < t) break
          output.push(encodeDigit(t + ((q - t) % (BASE - t))))
          q = Math.floor((q - t) / (BASE - t))
        }
        output.push(encodeDigit(q))
        bias = adapt(delta, h + 1, h === b)
        delta = 0
        h++
      }
    }
    delta++
    n++
  }
  return output.join('')
}

function decodeLabel(input: string): string {
  const output: number[] = []
  let n = INITIAL_N
  let i = 0
  let bias = INITIAL_BIAS
  let basic = input.lastIndexOf(DELIMITER)
  if (basic < 0) basic = 0
  for (let j = 0; j < basic; ++j) {
    if (input.charCodeAt(j) >= 0x80) throw new Error('非法 Punycode')
    output.push(input.charCodeAt(j))
  }
  for (let index = basic > 0 ? basic + 1 : 0; index < input.length; ) {
    const oldi = i
    let w = 1
    for (let k = BASE; ; k += BASE) {
      if (index >= input.length) throw new Error('Punycode 截断')
      const digit = decodeDigit(input.charCodeAt(index++))
      if (digit >= BASE) throw new Error('非法 Punycode 字符')
      i += digit * w
      const t = k <= bias ? TMIN : k >= bias + TMAX ? TMAX : k - bias
      if (digit < t) break
      w *= BASE - t
    }
    const out = output.length + 1
    bias = adapt(i - oldi, out, oldi === 0)
    n += Math.floor(i / out)
    i %= out
    output.splice(i++, 0, n)
  }
  return String.fromCodePoint(...output)
}

function processDomain(domain: string, encode: boolean): string {
  return domain
    .split('.')
    .map((label) => {
      if (!label) return label
      if (encode) {
        if (/^[\x00-\x7F]*$/.test(label)) return label
        return 'xn--' + encodeLabel(label.normalize('NFC'))
      }
      if (label.toLowerCase().startsWith('xn--')) {
        return decodeLabel(label.slice(4))
      }
      return label
    })
    .join('.')
}

export default {
  id: 'punycode',
  title: 'Punycode',
  category: 'codec',
  keywords: ['punycode', 'idn', '域名', '中文域名'],
  renderOptions(el, ctx) {
    mode = 'encode'
    toggleGroup(
      el,
      [
        { id: 'encode', label: '编码', active: true },
        { id: 'decode', label: '解码' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'punycode' },
    )
  },
  convert(input) {
    try {
      const s = input.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
      if (!s) throw new Error('请输入域名')
      // Prefer URL API for encode when possible
      if (mode === 'encode') {
        try {
          const host = new URL(`http://${s}`).hostname
          if (host.includes('xn--') || /^[\x00-\x7F]*$/.test(s)) return host
        } catch {
          /* fall through to manual */
        }
        return processDomain(s, true)
      }
      return processDomain(s, false)
    } catch (e) {
      throw new Error('Punycode 失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
