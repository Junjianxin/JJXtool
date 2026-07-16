import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

type CronFields = {
  second?: string
  minute: string
  hour: string
  dayOfMonth: string
  month: string
  dayOfWeek: string
  year?: string
  hasSeconds: boolean
  hasYear: boolean
}

let mode = 'toDesc'

const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六']
const WEEKDAY_MAP: Record<string, number> = {
  日: 0,
  天: 0,
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
}

function parseField(expr: string, min: number, max: number): Set<number> {
  const values = new Set<number>()
  const raw = expr.trim().toUpperCase().replace(/\?/g, '*')
  if (!raw || raw === '*') {
    for (let i = min; i <= max; i++) values.add(i)
    return values
  }

  for (const token of raw.split(',')) {
    const part = token.trim()
    if (!part) continue

    // n/step or */step or a-b/step
    const stepMatch = part.match(/^(.+)\/(\d+)$/)
    if (stepMatch) {
      const base = stepMatch[1]!
      const step = parseInt(stepMatch[2]!, 10)
      if (!step || step < 1) throw new Error(`无效步长: ${part}`)

      let start = min
      let end = max
      if (base === '*') {
        start = min
        end = max
      } else if (base.includes('-')) {
        const [a, b] = base.split('-')
        start = parseInt(a!, 10)
        end = parseInt(b!, 10)
      } else {
        start = parseInt(base, 10)
        end = max
      }
      if (Number.isNaN(start) || Number.isNaN(end)) throw new Error(`无效字段: ${part}`)
      for (let i = start; i <= end; i += step) {
        if (i >= min && i <= max) values.add(i)
      }
      continue
    }

    if (part.includes('-')) {
      const [a, b] = part.split('-')
      const start = parseInt(a!, 10)
      const end = parseInt(b!, 10)
      if (Number.isNaN(start) || Number.isNaN(end)) throw new Error(`无效区间: ${part}`)
      for (let i = start; i <= end; i++) {
        if (i >= min && i <= max) values.add(i)
      }
      continue
    }

    const n = parseInt(part, 10)
    if (Number.isNaN(n) || n < min || n > max) throw new Error(`无效数值: ${part}`)
    values.add(n)
  }

  if (!values.size) throw new Error(`字段无有效取值: ${expr}`)
  return values
}

function normalizeCron(input: string): CronFields {
  const parts = input.trim().split(/\s+/).filter(Boolean)
  if (parts.length < 5 || parts.length > 7) {
    throw new Error('无效的 Cron 表达式，支持 5/6/7 段（Unix / 带秒 / Quartz）')
  }

  // 5: m h dom mon dow
  // 6: either s m h dom mon dow  OR  m h dom mon dow y
  // 7: s m h dom mon dow y
  if (parts.length === 5) {
    return {
      minute: parts[0]!,
      hour: parts[1]!,
      dayOfMonth: parts[2]!,
      month: parts[3]!,
      dayOfWeek: parts[4]!,
      hasSeconds: false,
      hasYear: false,
    }
  }

  if (parts.length === 7) {
    return {
      second: parts[0]!,
      minute: parts[1]!,
      hour: parts[2]!,
      dayOfMonth: parts[3]!,
      month: parts[4]!,
      dayOfWeek: parts[5]!,
      year: parts[6]!,
      hasSeconds: true,
      hasYear: true,
    }
  }

  // 6 fields: prefer seconds-form (Quartz/Spring). Only treat as year-form
  // when the last field looks like a year (not bare * / ? / DOW-ish).
  const last = parts[5]!
  const lastIsYear =
    /^\d{4}$/.test(last) ||
    /^\d{4}-\d{4}$/.test(last) ||
    /^\d{4}\/\d+$/.test(last) ||
    (/^\d{4}(,\d{4})+$/.test(last) && !/^\d{1,2}(,\d{1,2})*$/.test(last))

  if (lastIsYear) {
    return {
      minute: parts[0]!,
      hour: parts[1]!,
      dayOfMonth: parts[2]!,
      month: parts[3]!,
      dayOfWeek: parts[4]!,
      year: parts[5]!,
      hasSeconds: false,
      hasYear: true,
    }
  }

  // default 6-field with seconds (Quartz / Spring)
  return {
    second: parts[0]!,
    minute: parts[1]!,
    hour: parts[2]!,
    dayOfMonth: parts[3]!,
    month: parts[4]!,
    dayOfWeek: parts[5]!,
    hasSeconds: true,
    hasYear: false,
  }
}

/** * / ? 的自然语言，避免「每个日」「每个星期」这类别扭说法 */
const ANY_LABEL: Record<string, string> = {
  秒: '任意秒',
  分钟: '任意分钟',
  小时: '任意小时',
  日: '任意日期',
  月: '任意月份',
  星期: '任意星期',
  年: '任意年份',
}

function describeField(label: string, expr: string, unit: string): string {
  const e = expr.trim()
  if (e === '*') return `${label}: ${ANY_LABEL[label] ?? `任意${unit}`}（*）`
  if (e === '?') return `${label}: 未指定（?）`
  if (/^\*\/(\d+)$/.test(e) || /^0\/(\d+)$/.test(e)) {
    const step = e.split('/')[1]
    return `${label}: 每 ${step} ${unit}`
  }
  if (/^\d+\/\d+$/.test(e)) {
    const [start, step] = e.split('/')
    return `${label}: 从 ${start} 起每 ${step} ${unit}`
  }
  if (e.includes(',')) return `${label}: 在 ${e.replace(/,/g, '、')}`
  if (e.includes('-')) {
    const [a, b] = e.split('-')
    return `${label}: 从 ${a} 到 ${b}`
  }
  return `${label}: ${e}`
}

function describeCron(fields: CronFields): string {
  const { minute, hour, dayOfMonth, dayOfWeek } = fields
  const parts: string[] = []

  // weekday
  if (dayOfWeek !== '*' && dayOfWeek !== '?') {
    if (/^\d(,\d)*$/.test(dayOfWeek)) {
      parts.push(
        '每周' +
          dayOfWeek
            .split(',')
            .map((d) => WEEKDAY_NAMES[parseInt(d, 10)] ?? d)
            .join('、'),
      )
    } else if (/^\d-\d$/.test(dayOfWeek)) {
      const [a, b] = dayOfWeek.split('-').map((n) => parseInt(n, 10))
      parts.push(`每周${WEEKDAY_NAMES[a!] ?? a}至周${WEEKDAY_NAMES[b!] ?? b}`)
    } else {
      parts.push(`星期字段 ${dayOfWeek}`)
    }
  }

  // day of month
  if (dayOfMonth !== '*' && dayOfMonth !== '?') {
    if (dayOfMonth.startsWith('*/')) parts.push(`每${dayOfMonth.slice(2)}天`)
    else if (/^\d+$/.test(dayOfMonth)) parts.push(`每月${dayOfMonth}日`)
    else parts.push(`日期 ${dayOfMonth}`)
  }

  // time
  const minStep = minute.match(/^(?:\*|0|\d+)\/(\d+)$/)
  if (minute === '*' && hour === '*') {
    if (fields.hasSeconds && fields.second && fields.second !== '*' && !fields.second.includes('/')) {
      parts.push(`每分钟的第 ${fields.second} 秒`)
    } else {
      parts.push('每分钟')
    }
  } else if (minStep && (hour === '*' || hour === '?')) {
    const step = minStep[1]!
    const start = minute.split('/')[0]!
    if (start === '*' || start === '0') parts.push(`每 ${step} 分钟`)
    else parts.push(`从第 ${start} 分钟起每 ${step} 分钟`)
  } else if (minute !== '*' && hour === '*') {
    if (/^\d+(,\d+)*$/.test(minute)) parts.push(`每小时的第 ${minute.replace(/,/g, '、')} 分钟`)
    else parts.push(`分钟字段 ${minute}，每小时`)
  } else if (minute !== '*' && hour !== '*') {
    const dayPrefix = dayOfWeek !== '*' && dayOfWeek !== '?' ? '' : '每天 '
    if (/^\d+$/.test(hour) && /^\d+$/.test(minute)) {
      parts.push(`${dayPrefix}${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`)
    } else if (/^\d+(,\d+)*$/.test(hour) && /^\d+$/.test(minute)) {
      parts.push(`${dayPrefix}${hour.replace(/,/g, '、')} 点 ${minute.padStart(2, '0')} 分`)
    } else {
      parts.push(`时间 ${hour}:${minute}`)
    }
  } else if (minute === '*' && hour !== '*') {
    const dayPrefix = dayOfWeek !== '*' && dayOfWeek !== '?' ? '' : '每天 '
    if (/^\d+$/.test(hour)) parts.push(`${dayPrefix}${hour} 点每分钟`)
    else parts.push(`小时 ${hour}，每分钟`)
  }

  return (parts.join('，') || '自定义执行计划') + '执行'
}

function matchesDate(fields: CronFields, date: Date): boolean {
  const months = parseField(fields.month, 1, 12)
  if (!months.has(date.getMonth() + 1)) return false

  if (fields.hasYear && fields.year && fields.year !== '*') {
    const years = parseField(fields.year, 1970, 2099)
    if (!years.has(date.getFullYear())) return false
  }

  const dom = fields.dayOfMonth
  const dow = fields.dayOfWeek
  const day = date.getDate()
  const week = date.getDay() // 0=Sun

  const domAny = dom === '*' || dom === '?'
  const dowAny = dow === '*' || dow === '?'

  if (domAny && dowAny) return true

  // Quartz: if one is ?, only the other constrains
  if (dom === '?' && !dowAny) {
    return parseField(dow.replace(/7/g, '0'), 0, 6).has(week)
  }
  if (dow === '?' && !domAny) {
    return parseField(dom, 1, 31).has(day)
  }

  // Unix: both can constrain (OR in some impls, AND in others). Use OR when both set (common cron).
  let ok = false
  if (!domAny) ok = ok || parseField(dom, 1, 31).has(day)
  if (!dowAny) ok = ok || parseField(dow.replace(/7/g, '0'), 0, 6).has(week)
  return ok
}

function getNextCronRuns(fields: CronFields, count: number, from = new Date()): string[] {
  const seconds = fields.hasSeconds
    ? parseField(fields.second || '0', 0, 59)
    : new Set([0])
  const minutes = parseField(fields.minute, 0, 59)
  const hours = parseField(fields.hour, 0, 23)

  const results: string[] = []
  const cursor = new Date(from.getTime())
  cursor.setMilliseconds(0)
  if (!fields.hasSeconds) cursor.setSeconds(0)
  cursor.setTime(cursor.getTime() + 1000) // strictly after now

  // Search up to ~2 years
  const limit = from.getTime() + 2 * 365 * 24 * 3600 * 1000
  let guard = 0
  const maxGuard = fields.hasSeconds ? 2 * 365 * 24 * 3600 : 2 * 365 * 24 * 60

  while (results.length < count && cursor.getTime() < limit && guard < maxGuard) {
    guard++
    if (!matchesDate(fields, cursor)) {
      // jump to next day 00:00:00
      cursor.setDate(cursor.getDate() + 1)
      cursor.setHours(0, 0, 0, 0)
      continue
    }

    const h = cursor.getHours()
    const m = cursor.getMinutes()
    const s = cursor.getSeconds()

    if (!hours.has(h)) {
      cursor.setHours(h + 1, 0, 0, 0)
      continue
    }
    if (!minutes.has(m)) {
      cursor.setMinutes(m + 1, 0, 0)
      continue
    }
    if (!seconds.has(s)) {
      cursor.setSeconds(s + 1, 0)
      continue
    }

    results.push(cursor.toLocaleString('zh-CN'))
    if (fields.hasSeconds) cursor.setSeconds(s + 1, 0)
    else cursor.setMinutes(m + 1, 0, 0)
  }

  if (!results.length) throw new Error('在两年内未找到下次执行时间，请检查表达式')
  return results
}

function chineseNum(text: string): number | null {
  const map: Record<string, number> = {
    零: 0,
    〇: 0,
    一: 1,
    二: 2,
    两: 2,
    三: 3,
    四: 4,
    五: 5,
    六: 6,
    七: 7,
    八: 8,
    九: 9,
    十: 10,
    十一: 11,
    十二: 12,
    十三: 13,
    十四: 14,
    十五: 15,
    十六: 16,
    十七: 17,
    十八: 18,
    十九: 19,
    二十: 20,
    二十一: 21,
    二十二: 22,
    二十三: 23,
    二十四: 24,
    三十: 30,
    四十: 40,
    五十: 50,
  }
  if (/^\d+$/.test(text)) return parseInt(text, 10)
  if (text in map) return map[text]!
  return null
}

function descToCron(input: string): string {
  const text = input.trim().replace(/\s+/g, '')
  if (!text) throw new Error('请输入中文时间描述')

  // 每N分钟
  let m = text.match(/^每([零〇一二两三四五六七八九十\d]+)分钟$/)
  if (m) {
    const n = chineseNum(m[1]!)
    if (!n || n < 1 || n > 59) throw new Error('分钟间隔需在 1-59')
    return n === 1 ? '* * * * *' : `*/${n} * * * *`
  }

  // 每小时 / 每小时第N分钟
  if (text === '每小时' || text === '每小时整点') return '0 * * * *'
  m = text.match(/^每小时第?([零〇一二两三四五六七八九十\d]+)分钟?$/)
  if (m) {
    const n = chineseNum(m[1]!)
    if (n == null || n < 0 || n > 59) throw new Error('分钟需在 0-59')
    return `${n} * * * *`
  }

  // 每天 H点 / 每天H:MM / 每天H点M分
  m = text.match(/^每天([零〇一二两三四五六七八九十\d]+)点(?:([零〇一二两三四五六七八九十\d]+)分)?$/)
  if (m) {
    const h = chineseNum(m[1]!)
    const min = m[2] ? chineseNum(m[2]!) : 0
    if (h == null || h < 0 || h > 23) throw new Error('小时需在 0-23')
    if (min == null || min < 0 || min > 59) throw new Error('分钟需在 0-59')
    return `${min} ${h} * * *`
  }
  m = text.match(/^每天(\d{1,2}):(\d{2})$/)
  if (m) {
    const h = parseInt(m[1]!, 10)
    const min = parseInt(m[2]!, 10)
    return `${min} ${h} * * *`
  }

  // 工作日 / 周一到周五
  m = text.match(/^(?:工作日|周一到周五|周一至周五)([零〇一二两三四五六七八九十\d]+)点(?:([零〇一二两三四五六七八九十\d]+)分)?$/)
  if (m) {
    const h = chineseNum(m[1]!)
    const min = m[2] ? chineseNum(m[2]!) : 0
    if (h == null || min == null) throw new Error('无法识别时间')
    return `${min} ${h} * * 1-5`
  }

  // 每周X H点 / 每周五3点 / 每周五15点30分
  m = text.match(/^每周([日天一二三四五六])([零〇一二两三四五六七八九十\d]+)点(?:([零〇一二两三四五六七八九十\d]+)分)?$/)
  if (m) {
    const w = WEEKDAY_MAP[m[1]!]
    const h = chineseNum(m[2]!)
    const min = m[3] ? chineseNum(m[3]!) : 0
    if (w == null || h == null || min == null) throw new Error('无法识别星期或时间')
    if (h < 0 || h > 23 || min < 0 || min > 59) throw new Error('时间超出范围')
    return `${min} ${h} * * ${w}`
  }

  // 每月N日 H点
  m = text.match(/^每月([零〇一二两三四五六七八九十\d]+)日([零〇一二两三四五六七八九十\d]+)点(?:([零〇一二两三四五六七八九十\d]+)分)?$/)
  if (m) {
    const d = chineseNum(m[1]!)
    const h = chineseNum(m[2]!)
    const min = m[3] ? chineseNum(m[3]!) : 0
    if (d == null || h == null || min == null) throw new Error('无法识别日期或时间')
    return `${min} ${h} ${d} * *`
  }

  throw new Error(
    '无法识别描述。可尝试：每周五3点、每30分钟、每天9点、工作日9点、每月1日0点',
  )
}

function looksLikeCron(input: string): boolean {
  const parts = input.trim().split(/\s+/).filter(Boolean)
  if (parts.length < 5 || parts.length > 7) return false
  return parts.every((p) => /^[\d*\/,?LW#-]+$/i.test(p))
}

export default {
  id: 'crontab',
  title: 'Crontab 解析',
  category: 'other',
  keywords: ['cron', 'crontab', '定时', '表达式'],
  renderOptions(el, ctx) {
    mode = 'toDesc'
    toggleGroup(
      el,
      [
        { id: 'toDesc', label: '表达式 → 说明', active: true },
        { id: 'toCron', label: '说明 → 表达式', active: false },
        { id: 'auto', label: '自动识别', active: false },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'crontab' },
    )
  },
  convert(input) {
    const text = input.trim()
    if (!text) throw new Error('请输入内容')

    const useToCron =
      mode === 'toCron' || (mode === 'auto' && !looksLikeCron(text))

    if (useToCron) {
      const cron = descToCron(text)
      const fields = normalizeCron(cron)
      let out = '=== 说明 → Cron 表达式 ===\n\n'
      out += `输入: ${text}\n`
      out += `表达式: ${cron}\n\n`
      out += `说明: ${describeCron(fields)}\n`
      out += '\n接下来5次执行时间:\n'
      getNextCronRuns(fields, 5).forEach((t, i) => {
        out += `  ${i + 1}. ${t}\n`
      })
      out += '\n支持示例：每周五3点、每30分钟、每天9:30、工作日9点、每月1日0点'
      return out
    }

    const fields = normalizeCron(text)
    const labels: { key: keyof CronFields; label: string; unit: string; expr?: string }[] = []
    if (fields.hasSeconds) labels.push({ key: 'second', label: '秒', unit: '秒', expr: fields.second })
    labels.push(
      { key: 'minute', label: '分钟', unit: '分钟', expr: fields.minute },
      { key: 'hour', label: '小时', unit: '小时', expr: fields.hour },
      { key: 'dayOfMonth', label: '日', unit: '日', expr: fields.dayOfMonth },
      { key: 'month', label: '月', unit: '月', expr: fields.month },
      { key: 'dayOfWeek', label: '星期', unit: '星期', expr: fields.dayOfWeek },
    )
    if (fields.hasYear) labels.push({ key: 'year', label: '年', unit: '年', expr: fields.year })

    let result = '=== Cron 表达式解析 ===\n\n'
    result += `表达式: ${text}\n`
    result += `格式: ${fields.hasSeconds ? '含秒' : '标准'}${fields.hasYear ? ' + 年' : ''}（${labels.length} 段）\n\n`
    result += '字段解析:\n'
    for (const item of labels) {
      result += `  ${describeField(item.label, item.expr || '*', item.unit)}\n`
    }
    result += '\n执行时间说明:\n'
    result += `  ${describeCron(fields)}\n`
    result += '\n接下来5次执行时间:\n'
    getNextCronRuns(fields, 5).forEach((time, i) => {
      result += `  ${i + 1}. ${time}\n`
    })
    return result
  },
} satisfies ToolModule
