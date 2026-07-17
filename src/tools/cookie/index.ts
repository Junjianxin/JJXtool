import type { ToolModule } from '@/core/types'
import { parseFlexibleJson } from '@/core/flexibleJson'
import { toggleGroup } from '@/ui/options'

let mode = 'parse'

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export default {
  id: 'cookie',
  title: 'Cookie 解析',
  category: 'crawler',
  keywords: ['cookie'],
  renderOptions(el, ctx) {
    mode = 'parse'
    toggleGroup(
      el,
      [
        { id: 'parse', label: '解析Cookie', active: true },
        { id: 'build', label: '生成Cookie' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'cookie' },
    )
  },
  convert(input) {
    try {
      if (mode === 'parse') {
        const cookieAttrs = new Set([
          'path',
          'domain',
          'expires',
          'max-age',
          'secure',
          'httponly',
          'samesite',
          'priority',
          'partitioned',
        ])
        const cookies: Record<string, string> = {}
        for (const pair of input.split(/;\s*/)) {
          const [key, ...valueParts] = pair.split('=')
          if (!key || !key.trim()) continue
          const name = key.trim()
          if (cookieAttrs.has(name.toLowerCase())) continue
          const value = valueParts.join('=')
          cookies[name] = value ? safeDecodeURIComponent(value.trim()) : ''
        }
        return JSON.stringify(cookies, null, 2)
      }
      const parsed = parseFlexibleJson(input)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('请输入 JSON / Python 字典对象')
      }
      return Object.entries(parsed as Record<string, unknown>)
        .map(([key, value]) => {
          const raw = value == null ? '' : String(value)
          return `${key}=${encodeURIComponent(raw)}`
        })
        .join('; ')
    } catch (e) {
      throw new Error('Cookie处理失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
