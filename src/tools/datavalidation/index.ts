import type { ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'

let algo = 'bcc'

function parseBytes(input: string): Uint8Array {
  const trimmed = input.trim()
  const hexCandidate = trimmed.replace(/[\s:,\-]/g, '')
  if (hexCandidate.length > 0 && /^[0-9a-fA-F]+$/.test(hexCandidate) && hexCandidate.length % 2 === 0) {
    const bytes = new Uint8Array(hexCandidate.length / 2)
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(hexCandidate.slice(i * 2, i * 2 + 2), 16)
    }
    return bytes
  }
  return new TextEncoder().encode(input)
}

function bcc(bytes: Uint8Array): number {
  let x = 0
  for (const b of bytes) x ^= b
  return x & 0xff
}

function crc16Ccitt(bytes: Uint8Array): number {
  let crc = 0xffff
  for (const b of bytes) {
    crc ^= b << 8
    for (let i = 0; i < 8; i++) {
      if (crc & 0x8000) crc = ((crc << 1) ^ 0x1021) & 0xffff
      else crc = (crc << 1) & 0xffff
    }
  }
  return crc & 0xffff
}

function lrc(bytes: Uint8Array): number {
  let sum = 0
  for (const b of bytes) sum = (sum + b) & 0xff
  return ((~sum + 1) & 0xff)
}

function toHex(n: number, width: number): string {
  return n.toString(16).toUpperCase().padStart(width, '0')
}

export default {
  id: 'datavalidation',
  title: '校验码',
  category: 'other',
  keywords: ['bcc', 'crc', 'lrc', '校验'],
  renderOptions(el, ctx) {
    algo = 'bcc'
    const sel = selectControl(el, [
      { value: 'bcc', label: 'BCC', selected: true },
      { value: 'crc16', label: 'CRC16-CCITT' },
      { value: 'lrc', label: 'LRC' },
    ])
    sel.addEventListener('change', () => {
      algo = sel.value
    })
  },
  convert(input) {
    try {
      const bytes = parseBytes(input)
      if (bytes.length === 0) throw new Error('输入为空')
      if (algo === 'crc16') return toHex(crc16Ccitt(bytes), 4)
      if (algo === 'lrc') return toHex(lrc(bytes), 2)
      return toHex(bcc(bytes), 2)
    } catch (e) {
      throw new Error('校验码计算失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
