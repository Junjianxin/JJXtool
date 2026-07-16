import type { ToolModule } from '@/core/types'
import { checkbox, textInput } from '@/ui/options'

let patternInputEl: HTMLInputElement | null = null
let gEl: HTMLInputElement | null = null
let iEl: HTMLInputElement | null = null
let mEl: HTMLInputElement | null = null

export default {
  id: 'regex',
  title: '正则测试',
  category: 'crawler',
  keywords: ['regex', '正则'],
  renderOptions(el, ctx) {
    patternInputEl = textInput(el, { placeholder: '输入正则表达式...' })
    patternInputEl.style.flex = '1'
    patternInputEl.style.minWidth = '200px'
    gEl = checkbox(el, 'g', true)
    iEl = checkbox(el, 'i', false)
    mEl = checkbox(el, 'm', false)
  },
  convert(input) {
    const pattern = patternInputEl?.value ?? ''
    if (!pattern) throw new Error('请输入正则表达式')
    try {
      let flags = ''
      if (gEl?.checked) flags += 'g'
      if (iEl?.checked) flags += 'i'
      if (mEl?.checked) flags += 'm'

      const regex = new RegExp(pattern, flags)
      const matches: { match: string; index: number; groups?: string[] }[] = []
      let match: RegExpExecArray | null

      if (flags.includes('g')) {
        while ((match = regex.exec(input)) !== null) {
          matches.push({
            match: match[0],
            index: match.index,
            groups: match.slice(1).length > 0 ? match.slice(1) : undefined,
          })
        }
      } else {
        match = regex.exec(input)
        if (match) {
          matches.push({
            match: match[0],
            index: match.index,
            groups: match.slice(1).length > 0 ? match.slice(1) : undefined,
          })
        }
      }

      if (matches.length === 0) return '未找到匹配项'

      let result = `找到 ${matches.length} 个匹配项:\n\n`
      matches.forEach((m, idx) => {
        result += `[${idx + 1}] 位置 ${m.index}: "${m.match}"`
        if (m.groups && m.groups.length > 0) {
          result += `\n    捕获组: ${JSON.stringify(m.groups)}`
        }
        result += '\n'
      })
      return result
    } catch (e) {
      throw new Error('正则表达式错误: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
