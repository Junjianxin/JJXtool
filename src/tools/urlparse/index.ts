import type { ToolModule } from '@/core/types'
import { hint } from '@/ui/options'

export default {
  id: 'urlparse',
  title: 'URL 解析',
  category: 'crawler',
  keywords: ['url', '解析', 'parse', 'query'],
  renderOptions(el, ctx) {
    hint(el, '支持完整 URL 或相对路径（自动补 https://）')
  },
  convert(input) {
    const raw = input.trim()
    if (!raw) throw new Error('请输入 URL')

    let url: URL
    try {
      url = new URL(raw)
    } catch {
      try {
        url = new URL(raw.startsWith('//') ? `https:${raw}` : `https://${raw}`)
      } catch {
        throw new Error('无效的 URL')
      }
    }

    const query: Record<string, string | string[]> = {}
    url.searchParams.forEach((value, key) => {
      if (key in query) {
        const prev = query[key]
        query[key] = Array.isArray(prev) ? [...prev, value] : [prev as string, value]
      } else {
        query[key] = value
      }
    })

    return JSON.stringify(
      {
        protocol: url.protocol,
        host: url.host,
        hostname: url.hostname,
        port: url.port,
        pathname: url.pathname,
        search: url.search,
        hash: url.hash,
        origin: url.origin,
        query,
      },
      null,
      2,
    )
  },
} satisfies ToolModule
