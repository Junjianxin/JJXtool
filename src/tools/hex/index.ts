import type { ToolModule } from '@/core/types'
import { selectControl, toggleGroup } from '@/ui/options'

let mode = 'encode'
let format = 'plain'

export default {
  id: 'hex',
  title: 'Hex 编解码',
  category: 'codec',
  keywords: ['hex', '十六进制'],
  renderOptions(el, ctx) {
    mode = 'encode'
    format = 'plain'
    toggleGroup(
      el,
      [
        { id: 'encode', label: '字符串→Hex', active: true },
        { id: 'decode', label: 'Hex→字符串' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'hex' },
    )
    const sel = selectControl(el, [
      { value: 'plain', label: '无分隔', selected: true },
      { value: 'space', label: '空格分隔' },
      { value: '0x', label: '0x前缀' },
      { value: '\\x', label: '\\x前缀' },
    ])
    sel.addEventListener('change', () => {
      format = sel.value
    })
  },
  convert(input) {
    try {
      if (mode === 'encode') {
        const bytes = new TextEncoder().encode(input)
        let hex = ''
        for (const byte of bytes) {
          const hexChar = byte.toString(16).padStart(2, '0')
          switch (format) {
            case 'space':
              hex += hexChar + ' '
              break
            case '0x':
              hex += '0x' + hexChar + ' '
              break
            case '\\x':
              hex += '\\x' + hexChar
              break
            default:
              hex += hexChar
          }
        }
        return hex.trim()
      }
      const cleanHex = input
        .replace(/0x/gi, '')
        .replace(/\\x/gi, '')
        .replace(/\s+/g, '')
        .replace(/[^0-9a-fA-F]/g, '')
      if (cleanHex.length % 2 !== 0) throw new Error('Hex 长度必须为偶数')
      const bytes = new Uint8Array(cleanHex.length / 2)
      for (let i = 0; i < cleanHex.length; i += 2) {
        bytes[i / 2] = parseInt(cleanHex.slice(i, i + 2), 16)
      }
      return new TextDecoder().decode(bytes)
    } catch (e) {
      throw new Error('Hex转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
