import type { ToolModule } from '@/core/types'
import { parseFlexibleJson } from '@/core/flexibleJson'
import { toggleGroup, hint } from '@/ui/options'

let mode = 'form2json'

function parseFormLike(input: string): Record<string, string | string[]> {
  const text = input.trim()
  if (!text) throw new Error('请输入内容')

  // 支持多行 key=value / key: value
  if (!text.includes('=') && text.includes(':') && !text.includes('&')) {
    const obj: Record<string, string> = {}
    for (const line of text.split(/\r?\n/)) {
      const idx = line.indexOf(':')
      if (idx <= 0) continue
      const key = line.slice(0, idx).trim()
      const value = line.slice(idx + 1).trim()
      if (key) obj[key] = value
    }
    if (!Object.keys(obj).length) throw new Error('未能解析出键值对')
    return obj
  }

  const params = new URLSearchParams(text.includes('\n') ? text.replace(/\r?\n/g, '&') : text)
  const obj: Record<string, string | string[]> = {}
  params.forEach((value, key) => {
    if (key in obj) {
      const prev = obj[key]
      obj[key] = Array.isArray(prev) ? [...prev, value] : [prev as string, value]
    } else {
      obj[key] = value
    }
  })
  return obj
}

function toForm(obj: Record<string, unknown>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(obj)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== null && typeof item === 'object') {
          throw new Error(`字段 "${key}" 含嵌套对象/数组，请先展平或 JSON 序列化`)
        }
        params.append(key, String(item))
      }
    } else if (value !== undefined && value !== null) {
      if (typeof value === 'object') {
        throw new Error(`字段 "${key}" 为对象，表单编码不支持嵌套，请先展平`)
      }
      params.append(key, String(value))
    }
  }
  return params.toString()
}

export default {
  id: 'formdata',
  title: '表单 / Query 转换',
  category: 'crawler',
  keywords: ['form', 'query', 'urlencoded', '表单', 'querystring'],
  renderOptions(el, ctx) {
    mode = 'form2json'
    toggleGroup(
      el,
      [
        { id: 'form2json', label: '表单 → JSON', active: true },
        { id: 'json2form', label: 'JSON → 表单', active: false },
        { id: 'query2json', label: 'Query → JSON', active: false },
        { id: 'json2query', label: 'JSON → Query', active: false },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'formdata' },
    )
    hint(el, '支持 a=1&b=2；JSON→表单也接受 Python 字典')
  },
  convert(input) {
    try {
      if (mode === 'form2json' || mode === 'query2json') {
        return JSON.stringify(parseFormLike(input), null, 2)
      }

      const obj = parseFlexibleJson(input.trim()) as Record<string, unknown>
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        throw new Error('请输入 JSON / Python 字典对象')
      }
      const encoded = toForm(obj)
      return mode === 'json2query' ? (encoded ? `?${encoded}` : '?') : encoded
    } catch (e) {
      throw new Error('转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
