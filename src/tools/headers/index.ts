import type { ToolModule } from '@/core/types'
import { parseFlexibleJson, tryParseFlexibleJson } from '@/core/flexibleJson'
import { toggleGroup } from '@/ui/options'

function asHeaderRecord(input: string): Record<string, string> {
  const parsed = parseFlexibleJson(input)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('请输入 JSON / Python 字典对象')
  }
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    out[k] = v == null ? '' : String(v)
  }
  return out
}

let mode = 'parse'

export default {
  id: 'headers',
  title: 'Headers 解析',
  category: 'crawler',
  keywords: ['headers', 'http'],
  renderOptions(el, ctx) {
    mode = 'parse'
    toggleGroup(
      el,
      [
        { id: 'parse', label: '解析Headers', active: true },
        { id: 'build', label: '生成Headers' },
        { id: 'curl', label: '转cURL' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'headers' },
    )
  },
  convert(input) {
    try {
      if (mode === 'parse') {
        const headers: Record<string, string> = {}
        for (const raw of input.split('\n')) {
          const line = raw.trim()
          if (!line) continue
          const colonIndex = line.indexOf(':')
          if (colonIndex > 0) {
            headers[line.substring(0, colonIndex).trim()] = line.substring(colonIndex + 1).trim()
          }
        }
        return JSON.stringify(headers, null, 2)
      }

      if (mode === 'build') {
        const obj = asHeaderRecord(input)
        return Object.entries(obj)
          .map(([key, value]) => `${key}: ${value}`)
          .join('\n')
      }

      let headers: Record<string, string>
      const asJson = tryParseFlexibleJson(input)
      if (asJson && typeof asJson === 'object' && !Array.isArray(asJson)) {
        headers = {}
        for (const [k, v] of Object.entries(asJson as Record<string, unknown>)) {
          headers[k] = v == null ? '' : String(v)
        }
      } else {
        headers = {}
        for (const line of input.split('\n')) {
          const colonIndex = line.indexOf(':')
          if (colonIndex > 0) {
            headers[line.substring(0, colonIndex).trim()] = line.substring(colonIndex + 1).trim()
          }
        }
      }
      const shellSingle = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`
      let curl = 'curl'
      for (const [key, value] of Object.entries(headers)) {
        curl += ` \\\n  -H ${shellSingle(`${key}: ${value}`)}`
      }
      curl += ' \\\n  "https://example.com/api"'
      return curl
    } catch (e) {
      throw new Error('Headers处理失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
