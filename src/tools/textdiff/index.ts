import type { ToolModule } from '@/core/types'
import { hint } from '@/ui/options'

export default {
  id: 'textdiff',
  title: '文本比对',
  category: 'other',
  keywords: ['diff', '比对'],
  renderOptions(el, ctx) {
    hint(el, '在输入框中用 ===分隔符=== 分隔两段文本')
  },
  convert(input) {
    const separator = '===分隔符==='
    const parts = input.split(separator)
    if (parts.length !== 2) throw new Error('请用 ===分隔符=== 分隔两段文本')

    const text1 = parts[0]!.trim()
    const text2 = parts[1]!.trim()
    const lines1 = text1.split('\n')
    const lines2 = text2.split('\n')

    let result = '=== 文本比对结果 ===\n\n'
    const maxLines = Math.max(lines1.length, lines2.length)
    let diffCount = 0

    for (let i = 0; i < maxLines; i++) {
      const line1 = lines1[i] || ''
      const line2 = lines2[i] || ''
      if (line1 === line2) {
        result += `  ${i + 1}: ${line1}\n`
      } else {
        diffCount++
        result += `- ${i + 1}: ${line1}\n`
        result += `+ ${i + 1}: ${line2}\n`
      }
    }

    result += `\n=== 统计 ===\n`
    result += `文本1: ${lines1.length} 行, ${text1.length} 字符\n`
    result += `文本2: ${lines2.length} 行, ${text2.length} 字符\n`
    result += `差异行数: ${diffCount}\n`
    result += `相似度: ${(((maxLines - diffCount) / maxLines) * 100).toFixed(2)}%`
    return result
  },
} satisfies ToolModule
