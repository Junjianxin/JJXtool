import type { ToolModule } from '@/core/types'
import { parseFlexibleJson } from '@/core/flexibleJson'
import { textInput } from '@/ui/options'

let pathInputEl: HTMLInputElement | null = null

function evaluateJsonPath(obj: unknown, path: string): unknown {
  path = path.replace(/^\$\.?/, '')
  if (!path) return obj

  const parts: (string | number)[] = []
  let current = ''
  let inBracket = false

  for (let i = 0; i < path.length; i++) {
    const char = path[i]!
    if (char === '[') {
      if (current) {
        parts.push(current)
        current = ''
      }
      inBracket = true
    } else if (char === ']') {
      if (current) {
        if (/^\d+$/.test(current)) parts.push(parseInt(current, 10))
        else parts.push(current.replace(/['"]/g, ''))
        current = ''
      }
      inBracket = false
    } else if (char === '.' && !inBracket) {
      if (current) {
        parts.push(current)
        current = ''
      }
    } else {
      current += char
    }
  }
  if (current) parts.push(current)

  let result: unknown = obj
  for (const part of parts) {
    if (result === null || result === undefined) return undefined
    if (part === '*') {
      if (Array.isArray(result)) return result
      if (typeof result === 'object') return Object.values(result as object)
    }
    result = (result as Record<string | number, unknown>)[part]
  }
  return result
}

export default {
  id: 'jsonpath',
  title: 'JSON Path',
  category: 'crawler',
  keywords: ['jsonpath'],
  renderOptions(el, ctx) {
    pathInputEl = textInput(el, {
      placeholder: '输入JSONPath表达式，如: $.data[0].name',
    })
    pathInputEl.style.flex = '1'
    pathInputEl.style.minWidth = '250px'
  },
  convert(input) {
    const pathExpr = pathInputEl?.value.trim() ?? ''
    if (!pathExpr) throw new Error('请输入JSONPath表达式')
    try {
      const obj = parseFlexibleJson(input)
      const result = evaluateJsonPath(obj, pathExpr)
      if (result === undefined) return '未找到匹配的数据'
      if (typeof result === 'object') return JSON.stringify(result, null, 2)
      return String(result)
    } catch (e) {
      throw new Error('JSON Path提取失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
