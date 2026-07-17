import type { ToolModule } from '@/core/types'
import { parseFlexibleJson } from '@/core/flexibleJson'
import { hint } from '@/ui/options'

function formatSqlValue(v: unknown): string {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'
  if (typeof v === 'object') {
    return `'${JSON.stringify(v).replace(/'/g, "''")}'`
  }
  return `'${String(v).replace(/'/g, "''")}'`
}

function parseParams(raw: string): unknown[] {
  const trimmed = raw.trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    const arr = parseFlexibleJson(trimmed)
    if (!Array.isArray(arr)) throw new Error('参数必须是 JSON / Python 数组')
    return arr
  }
  return trimmed.split(',').map((s) => {
    const t = s.trim()
    if (t === '' || t.toLowerCase() === 'null' || t === 'None') return null
    if (t === 'True') return true
    if (t === 'False') return false
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t)
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      return t.slice(1, -1)
    }
    return t
  })
}

export default {
  id: 'sqlfill',
  title: 'SQL 参数填充',
  category: 'convert',
  keywords: ['sql', '参数', 'placeholder', '?'],
  renderOptions(el, ctx) {
    hint(el, 'SQL 含 ?，用 --- 分隔后写 JSON/Python 数组或逗号分隔参数')
  },
  convert(input) {
    try {
      const sep = input.indexOf('\n---')
      if (sep < 0) throw new Error('请用 --- 分隔 SQL 与参数')
      const sql = input.slice(0, sep)
      const paramsRaw = input.slice(sep + 4).replace(/^\n/, '')
      const params = parseParams(paramsRaw)
      let i = 0
      const filled = sql.replace(/\?/g, () => {
        if (i >= params.length) throw new Error(`参数不足：需要第 ${i + 1} 个`)
        return formatSqlValue(params[i++])
      })
      if (i < params.length) {
        return filled + `\n\n-- 警告: 多余 ${params.length - i} 个参数未使用`
      }
      return filled
    } catch (e) {
      throw new Error('SQL 填充失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
