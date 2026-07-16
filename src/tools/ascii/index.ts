import type { ToolModule } from '@/core/types'
import { selectControl, toggleGroup } from '@/ui/options'

let mode = 'toChar'
let format = 'dec'

export default {
  id: 'ascii',
  title: 'ASCII 转换',
  category: 'convert',
  keywords: ['ascii'],
  renderOptions(el, ctx) {
    mode = 'toChar'
    format = 'dec'
    toggleGroup(
      el,
      [
        { id: 'toChar', label: 'ASCII→字符', active: true },
        { id: 'toAscii', label: '字符→ASCII' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'ascii' },
    )
    const sel = selectControl(el, [
      { value: 'dec', label: '十进制', selected: true },
      { value: 'hex', label: '十六进制' },
      { value: 'bin', label: '二进制' },
    ])
    sel.addEventListener('change', () => {
      format = sel.value
    })
  },
  convert(input) {
    try {
      if (mode === 'toChar') {
        let numbers: string[]
        if (format === 'hex') {
          const compact = input.replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '')
          if (!compact) throw new Error('未找到十六进制数字')
          if (compact.length % 2 !== 0) throw new Error('十六进制长度必须为偶数')
          numbers = compact.match(/.{2}/g) || []
          return numbers.map((n) => String.fromCharCode(parseInt(n, 16))).join('')
        }
        if (format === 'bin') {
          const spaced = input.match(/[01]+/g) || []
          const hasSep = /[\s,]/.test(input)
          if (hasSep && spaced.length > 1) {
            return spaced.map((n) => String.fromCharCode(parseInt(n, 2))).join('')
          }
          const compact = input.replace(/[^01]/g, '')
          if (!compact) throw new Error('未找到二进制数字')
          if (compact.length % 8 !== 0) throw new Error('连续二进制长度必须为 8 的倍数')
          numbers = compact.match(/.{8}/g) || []
          return numbers.map((n) => String.fromCharCode(parseInt(n, 2))).join('')
        }
        numbers = input.match(/\d+/g) || []
        return numbers.map((n) => String.fromCharCode(parseInt(n, 10))).join('')
      }
      return input
        .split('')
        .map((c) => {
          const code = c.charCodeAt(0)
          if (format === 'hex') return code.toString(16).toUpperCase()
          if (format === 'bin') return code.toString(2).padStart(8, '0')
          return code.toString(10)
        })
        .join(' ')
    } catch (e) {
      throw new Error('ASCII转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
