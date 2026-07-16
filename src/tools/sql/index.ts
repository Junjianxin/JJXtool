import type { ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'

let dialect = 'standard'

function formatSql(sql: string, dialectName: string): string {
  const keywords = [
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'FULL',
    'ON', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'INSERT INTO',
    'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'ALTER', 'DROP', 'TABLE',
    'INDEX', 'VIEW', 'PROCEDURE', 'FUNCTION', 'TRIGGER', 'DATABASE', 'SCHEMA',
    'AND', 'OR', 'NOT', 'IN', 'BETWEEN', 'LIKE', 'IS NULL', 'IS NOT NULL', 'AS',
  ]
  if (dialectName === 'mysql') keywords.push('SHOW', 'DESCRIBE', 'EXPLAIN')
  else if (dialectName === 'postgresql') keywords.push('RETURNING', 'USING', 'WITH')

  let formattedSql = sql
  for (const keyword of keywords) {
    formattedSql = formattedSql.replace(new RegExp('\\b' + keyword + '\\b', 'gi'), keyword)
  }

  const mainKeywords = [
    'SELECT', 'FROM', 'WHERE', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN',
    'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET',
  ]
  for (const keyword of mainKeywords) {
    formattedSql = formattedSql.replace(new RegExp('\\b' + keyword + '\\b', 'g'), '\n' + keyword)
  }

  const lines = formattedSql.split('\n')
  let indent = 0
  let result = ''
  for (let line of lines) {
    line = line.trim()
    if (!line) continue
    if (line.match(/^(FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|OFFSET)/i)) {
      indent = Math.max(0, indent - 1)
    }
    result += ' '.repeat(indent * 2) + line + '\n'
    if (line.match(/^(SELECT|WHERE|JOIN|LEFT JOIN|RIGHT JOIN|INNER JOIN)/i)) indent++
  }
  return result.trim()
}

export default {
  id: 'sql',
  title: 'SQL 格式化',
  category: 'format',
  keywords: ['sql'],
  renderOptions(el, ctx) {
    dialect = 'standard'
    const sel = selectControl(el, [
      { value: 'standard', label: '标准 SQL', selected: true },
      { value: 'mysql', label: 'MySQL' },
      { value: 'postgresql', label: 'PostgreSQL' },
    ])
    sel.addEventListener('change', () => {
      dialect = sel.value
    })
  },
  convert(input) {
    try {
      return formatSql(input, dialect)
    } catch (e) {
      throw new Error('SQL格式化错误: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
