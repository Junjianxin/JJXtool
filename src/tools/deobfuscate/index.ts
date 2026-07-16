import type { ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'

let mode = 'reverse'

export default {
  id: 'deobfuscate',
  title: '代码反混淆',
  category: 'crawler',
  keywords: ['反混淆', 'obfuscate'],
  renderOptions(el, ctx) {
    mode = 'reverse'
    const sel = selectControl(el, [
      { value: 'reverse', label: '字符串反转', selected: true },
      { value: 'charcode', label: 'CharCode还原' },
      { value: 'atob', label: 'atob解码' },
      { value: 'unescape', label: 'unescape解码' },
      { value: 'eval', label: 'eval提取' },
      { value: 'aaencode', label: 'AAEncode解码' },
      { value: 'jjencode', label: 'JJEncode解码' },
    ],
      { ctx, toolId: 'deobfuscate' },
    )
    sel.addEventListener('change', () => {
      mode = sel.value
    })
  },
  convert(input) {
    try {
      switch (mode) {
        case 'reverse':
          return input.split('').reverse().join('')
        case 'charcode': {
          const charCodeMatch = input.match(/\d+/g)
          if (charCodeMatch) {
            return charCodeMatch.map((n) => String.fromCharCode(parseInt(n, 10))).join('')
          }
          throw new Error('未找到有效的字符编码')
        }
        case 'atob':
          return decodeURIComponent(escape(atob(input.trim())))
        case 'unescape':
          return unescape(input)
        case 'eval': {
          const evalMatch = input.match(/eval\s*\(\s*(['"`])([\s\S]*?)\1\s*\)/)
          if (evalMatch) return evalMatch[2]!
          const writeMatch = input.match(
            /(?:document\.write|console\.log)\s*\(\s*(['"`])([\s\S]*?)\1\s*\)/,
          )
          if (writeMatch) return writeMatch[2]!
          return '未找到可提取的内容'
        }
        case 'aaencode':
          if (input.includes('ﾟωﾟ') || input.includes('ﾟΘﾟ')) {
            const result = input.match(/\('([^']+)'\)/)
            if (result) return result[1]!
          }
          return '无法解码AAEncode，请检查输入格式'
        case 'jjencode':
          if (input.includes('$=~[]') || input.includes("$=~''")) {
            return '检测到JJEncode，由于安全原因无法自动解码，建议使用在线工具'
          }
          return '无法识别JJEncode格式'
        default:
          return input
      }
    } catch (e) {
      throw new Error('反混淆失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
