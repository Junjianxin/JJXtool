/**
 * 兼容标准 JSON 与 Python print 风格字面量：
 * 单引号字符串、None / True / False。
 */

/** 将 Python 风格字面量转为可 JSON.parse 的文本 */
export function pythonLiteralToJsonText(input: string): string {
  let out = ''
  let i = 0
  const s = input

  const isIdentStart = (c: string) => /[A-Za-z_]/.test(c)
  const isIdent = (c: string) => /[A-Za-z0-9_]/.test(c)

  while (i < s.length) {
    const ch = s[i]!

    if (ch === '"') {
      out += ch
      i++
      while (i < s.length) {
        const c = s[i]!
        out += c
        i++
        if (c === '\\' && i < s.length) {
          out += s[i]!
          i++
          continue
        }
        if (c === '"') break
      }
      continue
    }

    if (ch === "'") {
      out += '"'
      i++
      while (i < s.length) {
        const c = s[i]!
        if (c === '\\') {
          const next = s[i + 1]
          if (next === undefined) {
            out += '\\\\'
            i++
            break
          }
          if (next === "'") {
            out += "'"
            i += 2
            continue
          }
          if (next === '"') {
            out += '\\"'
            i += 2
            continue
          }
          out += c
          out += next
          i += 2
          continue
        }
        if (c === "'") {
          out += '"'
          i++
          break
        }
        if (c === '"') {
          out += '\\"'
          i++
          continue
        }
        if (c === '\n') {
          out += '\\n'
          i++
          continue
        }
        if (c === '\r') {
          out += '\\r'
          i++
          continue
        }
        if (c === '\t') {
          out += '\\t'
          i++
          continue
        }
        out += c
        i++
      }
      continue
    }

    if (isIdentStart(ch)) {
      let j = i + 1
      while (j < s.length && isIdent(s[j]!)) j++
      const word = s.slice(i, j)
      if (word === 'None') out += 'null'
      else if (word === 'True') out += 'true'
      else if (word === 'False') out += 'false'
      else out += word
      i = j
      continue
    }

    out += ch
    i++
  }

  return out
}

/** 先按 JSON 解析，失败则按 Python 字面量转换后再解析 */
export function parseFlexibleJson(input: string): unknown {
  const text = input.trim()
  if (!text) throw new Error('请输入内容')

  try {
    return JSON.parse(text)
  } catch (jsonErr) {
    try {
      return JSON.parse(pythonLiteralToJsonText(text))
    } catch {
      throw new Error(
        '无效的 JSON / Python 字典: ' +
          (jsonErr as Error).message +
          '（已尝试将单引号、None/True/False 转为 JSON）',
      )
    }
  }
}

/** 能否被灵活解析为 JSON 对象/数组（不抛错） */
export function tryParseFlexibleJson(input: string): unknown | undefined {
  try {
    return parseFlexibleJson(input)
  } catch {
    return undefined
  }
}

/** 输出 Python 风格字面量 */
export function toPythonLiteral(value: unknown, indent = 2, level = 0): string {
  const pad = (n: number) => ' '.repeat(n)
  const cur = pad(indent * level)
  const next = pad(indent * (level + 1))

  if (value === null) return 'None'
  if (value === true) return 'True'
  if (value === false) return 'False'
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('不支持 Infinity / NaN')
    return String(value)
  }
  if (typeof value === 'string') {
    const escaped = value
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t')
    return `'${escaped}'`
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    if (indent === 0) {
      return '[' + value.map((v) => toPythonLiteral(v, 0, 0)).join(', ') + ']'
    }
    const body = value.map((v) => next + toPythonLiteral(v, indent, level + 1)).join(',\n')
    return `[\n${body}\n${cur}]`
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    if (entries.length === 0) return '{}'
    if (indent === 0) {
      return (
        '{' +
        entries
          .map(([k, v]) => `${toPythonLiteral(k, 0, 0)}: ${toPythonLiteral(v, 0, 0)}`)
          .join(', ') +
        '}'
      )
    }
    const body = entries
      .map(
        ([k, v]) =>
          `${next}${toPythonLiteral(k, indent, level + 1)}: ${toPythonLiteral(v, indent, level + 1)}`,
      )
      .join(',\n')
    return `{\n${body}\n${cur}}`
  }
  throw new Error('不支持的类型: ' + typeof value)
}
