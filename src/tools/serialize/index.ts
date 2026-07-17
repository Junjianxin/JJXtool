import type { ToolModule } from '@/core/types'
import { parseFlexibleJson } from '@/core/flexibleJson'
import { el, selectControl } from '@/ui/options'
import { load as yamlLoad, dump as yamlDump } from 'js-yaml'

let fromFmt = 'json'
let toFmt = 'yaml'

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function jsonToXml(value: unknown, tag = 'root'): string {
  if (value === null || value === undefined) return `<${tag}/>`
  if (typeof value !== 'object') return `<${tag}>${xmlEscape(String(value))}</${tag}>`
  if (Array.isArray(value)) {
    return value.map((item, i) => jsonToXml(item, `${tag}_item`)).join('')
  }
  const body = Object.entries(value as Record<string, unknown>)
    .map(([k, v]) => jsonToXml(v, k.replace(/[^a-zA-Z0-9_\-.]/g, '_')))
    .join('')
  return `<${tag}>${body}</${tag}>`
}

function xmlNodeToObj(node: Element): unknown {
  const children = [...node.children]
  if (children.length === 0) {
    const text = node.textContent?.trim() ?? ''
    if (text === '') return null
    if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text)
    if (text === 'true') return true
    if (text === 'false') return false
    return text
  }
  const obj: Record<string, unknown> = {}
  for (const child of children) {
    const key = child.tagName
    const val = xmlNodeToObj(child)
    if (key in obj) {
      const prev = obj[key]
      obj[key] = Array.isArray(prev) ? [...prev, val] : [prev, val]
    } else {
      obj[key] = val
    }
  }
  return obj
}

function parseXml(input: string): unknown {
  const doc = new DOMParser().parseFromString(input, 'application/xml')
  const err = doc.querySelector('parsererror')
  if (err) throw new Error('XML 解析失败')
  const root = doc.documentElement
  if (!root) throw new Error('空 XML')
  return { [root.tagName]: xmlNodeToObj(root) }
}

function parseInput(input: string, fmt: string): unknown {
  if (fmt === 'json') return parseFlexibleJson(input)
  if (fmt === 'yaml') return yamlLoad(input)
  if (fmt === 'xml') return parseXml(input)
  throw new Error('不支持的源格式')
}

function stringifyOutput(data: unknown, fmt: string): string {
  if (fmt === 'json') return JSON.stringify(data, null, 2)
  if (fmt === 'yaml') return yamlDump(data, { lineWidth: -1 })
  if (fmt === 'xml') {
    if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
      const entries = Object.entries(data as Record<string, unknown>)
      if (entries.length === 1) {
        const [k, v] = entries[0]!
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + jsonToXml(v, k)
      }
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + jsonToXml(data, 'root')
  }
  throw new Error('不支持的目标格式')
}

export default {
  id: 'serialize',
  title: '序列化转换',
  category: 'convert',
  keywords: ['json', 'xml', 'yaml', '序列化'],
  renderOptions(container, ctx) {
    fromFmt = 'json'
    toFmt = 'yaml'
    const fromSel = selectControl(container, [
      { value: 'json', label: 'JSON', selected: true },
      { value: 'xml', label: 'XML' },
      { value: 'yaml', label: 'YAML' },
    ])
    container.append(el('span', { text: '→' }))
    const toSel = selectControl(container, [
      { value: 'json', label: 'JSON' },
      { value: 'xml', label: 'XML' },
      { value: 'yaml', label: 'YAML', selected: true },
    ])
    fromSel.addEventListener('change', () => {
      fromFmt = fromSel.value
    })
    toSel.addEventListener('change', () => {
      toFmt = toSel.value
    })
  },
  convert(input) {
    try {
      if (fromFmt === toFmt) return input
      const data = parseInput(input, fromFmt)
      return stringifyOutput(data, toFmt)
    } catch (e) {
      throw new Error('序列化转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
