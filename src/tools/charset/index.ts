import type { ToolModule } from '@/core/types'
import { selectControl, hint } from '@/ui/options'

let mode = 'latin1-utf8'

function toBytes(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (code > 0xff) {
      throw new Error('输入含非 Latin-1 字符，请确认这是「被错误解码」的乱码原文')
    }
    bytes[i] = code
  }
  return bytes
}

function decodeBytes(bytes: Uint8Array, encoding: string): string {
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(bytes)
  } catch {
    throw new Error(`无法按 ${encoding.toUpperCase()} 解码，请换一种修复模式试试`)
  }
}

function utf8ToLatin1Preview(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let out = ''
  for (const b of bytes) out += String.fromCharCode(b)
  return out
}

export default {
  id: 'charset',
  title: '乱码修复',
  category: 'crawler',
  keywords: ['乱码', 'gbk', 'utf8', 'mojibake', 'charset', '编码'],
  renderOptions(el, ctx) {
    mode = 'latin1-utf8'
    const sel = selectControl(el, [
      { value: 'latin1-utf8', label: 'Latin-1 → UTF-8', selected: true },
      { value: 'latin1-gbk', label: 'Latin-1 → GBK', selected: false },
      { value: 'latin1-gb18030', label: 'Latin-1 → GB18030', selected: false },
      { value: 'utf8-latin1', label: 'UTF-8 → Latin-1（造乱码）', selected: false },
    ],
      { ctx, toolId: 'charset' },
    )
    sel.addEventListener('change', () => {
      mode = sel.value
    })
    hint(el, '爬虫常见：UTF-8/GBK 页面被当成 Latin-1 解码')
  },
  convert(input) {
    const text = input.trim()
    if (!text) throw new Error('请输入乱码文本')

    switch (mode) {
      case 'latin1-utf8':
        return decodeBytes(toBytes(text), 'utf-8')
      case 'latin1-gbk':
        return decodeBytes(toBytes(text), 'gbk')
      case 'latin1-gb18030':
        return decodeBytes(toBytes(text), 'gb18030')
      case 'utf8-latin1':
        return utf8ToLatin1Preview(text)
      default:
        return text
    }
  },
} satisfies ToolModule
