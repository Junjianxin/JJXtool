import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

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
        const obj = JSON.parse(input) as Record<string, string>
        return Object.entries(obj)
          .map(([key, value]) => `${key}: ${value}`)
          .join('\n')
      }

      let headers: Record<string, string>
      try {
        headers = JSON.parse(input) as Record<string, string>
      } catch {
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
