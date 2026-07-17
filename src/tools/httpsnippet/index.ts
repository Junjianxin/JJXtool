import type { ToolModule } from '@/core/types'
import { tryParseFlexibleJson } from '@/core/flexibleJson'
import { selectControl } from '@/ui/options'
import {
  generateAiohttpCode,
  generateHttpxCode,
  generateRequestsCode,
  type CurlParsed,
  parseCurlCommand,
} from '../curl2py/curl'

let target = 'python-requests'

function parseRawHttp(input: string): CurlParsed {
  const lines = input.replace(/\r\n/g, '\n').split('\n')
  const requestLine = lines[0]?.trim() ?? ''
  const m = requestLine.match(/^(\w+)\s+(\S+)(?:\s+HTTP\/[\d.]+)?$/i)
  if (!m) throw new Error('无法识别 HTTP 请求行')

  const method = m[1]!.toUpperCase()
  let url = m[2]!
  const headers: Record<string, string> = {}
  let i = 1
  for (; i < lines.length; i++) {
    const line = lines[i]!
    if (line.trim() === '') {
      i++
      break
    }
    const colon = line.indexOf(':')
    if (colon > 0) {
      headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim()
    }
  }
  const body = lines.slice(i).join('\n').trim() || null
  if (!/^https?:\/\//i.test(url)) {
    const host = headers.Host || headers.host
    if (host) url = `https://${host}${url.startsWith('/') ? url : '/' + url}`
  }
  const contentType = Object.entries(headers).find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? ''
  return {
    method,
    url,
    headers,
    data: body,
    cookies: {},
    isJson:
      contentType.includes('json') ||
      (!!body && tryParseFlexibleJson(body) !== undefined && (body.startsWith('{') || body.startsWith('['))),
  }
}

function parseInput(input: string): CurlParsed {
  const trimmed = input.trim()
  if (/^\s*curl\s/i.test(trimmed) || trimmed.includes('curl ')) {
    return parseCurlCommand(trimmed)
  }
  if (/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s+/i.test(trimmed)) {
    return parseRawHttp(trimmed)
  }
  try {
    return parseCurlCommand(trimmed.startsWith('curl') ? trimmed : `curl ${trimmed}`)
  } catch {
    throw new Error('请输入 curl 命令或原始 HTTP 请求')
  }
}

function escapeShell(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`
}

function toCurl(p: CurlParsed): string {
  const parts = [`curl -X ${p.method}`]
  for (const [k, v] of Object.entries(p.headers)) {
    parts.push(`  -H ${escapeShell(`${k}: ${v}`)}`)
  }
  for (const [k, v] of Object.entries(p.cookies)) {
    parts.push(`  -b ${escapeShell(`${k}=${v}`)}`)
  }
  if (p.data) parts.push(`  -d ${escapeShell(p.data)}`)
  parts.push(`  ${escapeShell(p.url)}`)
  return parts.join(' \\\n')
}

function toFetch(p: CurlParsed): string {
  const headers = { ...p.headers }
  if (Object.keys(p.cookies).length) {
    headers['Cookie'] = Object.entries(p.cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ')
  }
  const opts: string[] = [`  method: '${p.method}'`]
  if (Object.keys(headers).length) {
    opts.push(`  headers: ${JSON.stringify(headers, null, 4).replace(/\n/g, '\n  ')}`)
  }
  if (p.data) {
    opts.push(`  body: ${JSON.stringify(p.data)}`)
  }
  return `fetch(${JSON.stringify(p.url)}, {\n${opts.join(',\n')}\n})`
}

export default {
  id: 'httpsnippet',
  title: 'HTTP / cURL 转代码',
  category: 'crawler',
  keywords: ['http', 'curl', 'fetch', 'requests', 'httpx', 'aiohttp', 'snippet'],
  renderOptions(el, ctx) {
    target = 'python-requests'
    const sel = selectControl(el, [
      { value: 'python-requests', label: 'Python requests', selected: true },
      { value: 'httpx', label: 'Python httpx' },
      { value: 'aiohttp', label: 'Python aiohttp' },
      { value: 'fetch', label: 'fetch' },
      { value: 'curl', label: 'cURL' },
    ])
    sel.addEventListener('change', () => {
      target = sel.value
    })
  },
  convert(input) {
    try {
      const parsed = parseInput(input)
      if (!parsed.url) throw new Error('未能解析出 URL')
      if (target === 'fetch') return toFetch(parsed)
      if (target === 'curl') return toCurl(parsed)
      if (target === 'httpx') return generateHttpxCode(parsed)
      if (target === 'aiohttp') return generateAiohttpCode(parsed)
      return generateRequestsCode(parsed)
    } catch (e) {
      throw new Error('HTTP 转代码失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
