import type { ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'

let mode = 'upper'

export default {
  id: 'text',
  title: '文本处理',
  category: 'other',
  keywords: ['文本', 'text', '大小写', '去重', '排序'],
  renderOptions(el, ctx) {
    mode = 'upper'
    const sel = selectControl(el, [
      { value: 'upper', label: '转大写', selected: true },
      { value: 'lower', label: '转小写' },
      { value: 'trim', label: '去首尾空白' },
      { value: 'dedupe', label: '去重行' },
      { value: 'sort', label: '排序行' },
      { value: 'addlineno', label: '加行号' },
      { value: 'rmempty', label: '去空行' },
      { value: 'stats', label: '统计' },
    ],
      { ctx, toolId: 'text' },
    )
    sel.addEventListener('change', () => {
      mode = sel.value
    })
  },
  convert(input) {
    const lines = input.split('\n')
    switch (mode) {
      case 'upper':
        return input.toUpperCase()
      case 'lower':
        return input.toLowerCase()
      case 'trim':
        return input.trim()
      case 'dedupe': {
        const seen = new Set<string>()
        return lines.filter((l) => {
          if (seen.has(l)) return false
          seen.add(l)
          return true
        }).join('\n')
      }
      case 'sort':
        return [...lines].sort((a, b) => a.localeCompare(b, 'zh')).join('\n')
      case 'addlineno':
        return lines.map((l, i) => `${i + 1}\t${l}`).join('\n')
      case 'rmempty':
        return lines.filter((l) => l.trim() !== '').join('\n')
      case 'stats': {
        const chars = input.length
        const lineCount = input === '' ? 0 : lines.length
        const words = input.trim() === '' ? 0 : input.trim().split(/\s+/).length
        return `字符数: ${chars}\n行数: ${lineCount}\n词数: ${words}`
      }
      default:
        return input
    }
  },
} satisfies ToolModule
