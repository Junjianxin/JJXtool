import type { ToolModule } from '@/core/types'
import { checkbox, selectControl } from '@/ui/options'

let delimiter = ','
let hasHeader = true

function parseCSVLine(line: string, delim: string): string[] {
  const result: string[] = []
  let inQuotes = false
  let currentValue = ''
  for (let i = 0; i < line.length; i++) {
    const char = line[i]!
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        currentValue += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === delim && !inQuotes) {
      result.push(currentValue)
      currentValue = ''
    } else {
      currentValue += char
    }
  }
  result.push(currentValue)
  return result
}

export default {
  id: 'csv',
  title: 'CSV 转 JSON',
  category: 'convert',
  keywords: ['csv'],
  renderOptions(el, ctx) {
    delimiter = ','
    hasHeader = true
    const sel = selectControl(el, [
      { value: ',', label: '逗号 (,)', selected: true },
      { value: ';', label: '分号 (;)' },
      { value: '\t', label: '制表符 (Tab)' },
    ])
    sel.addEventListener('change', () => {
      delimiter = sel.value
    })
    const cb = checkbox(el, '包含表头', true)
    cb.addEventListener('change', () => {
      hasHeader = cb.checked
    })
  },
  convert(input) {
    try {
      const lines = input.split('\n')
      const result: unknown[] = []
      let headers: string[] = []

      if (hasHeader && lines.length > 0) {
        headers = parseCSVLine(lines[0]!, delimiter)
        lines.shift()
      }

      for (const line of lines) {
        if (!line.trim()) continue
        const values = parseCSVLine(line, delimiter)
        if (hasHeader) {
          const obj: Record<string, string> = {}
          for (let j = 0; j < headers.length; j++) {
            obj[headers[j]!] = values[j] || ''
          }
          result.push(obj)
        } else {
          result.push(values)
        }
      }
      return JSON.stringify(result, null, 2)
    } catch (e) {
      throw new Error('CSV转换错误: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
