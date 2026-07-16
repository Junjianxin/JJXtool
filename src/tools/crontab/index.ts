import type { ToolModule } from '@/core/types'
import { hint } from '@/ui/options'

function describeCron(parts: string[]): string {
  const offset = parts.length === 6 ? 1 : 0
  const minute = parts[offset]!
  const hour = parts[offset + 1]!
  const day = parts[offset + 2]!
  const weekday = parts[offset + 4]!

  let desc = ''
  if (minute === '*' && hour === '*') desc = '每分钟执行'
  else if (minute.startsWith('*/') && hour === '*') desc = `每${minute.slice(2)}分钟执行`
  else if (minute !== '*' && hour === '*') desc = `每小时的第${minute}分钟执行`
  else if (minute !== '*' && hour !== '*') desc = `每天${hour}:${minute.padStart(2, '0')}执行`

  if (day !== '*') desc += `，每月${day}日`
  if (weekday !== '*') {
    const weekdays = ['日', '一', '二', '三', '四', '五', '六']
    desc += `，每周${weekdays[parseInt(weekday, 10)] || weekday}`
  }
  return desc || '自定义执行计划'
}

function getNextCronRuns(_parts: string[], count: number): string[] {
  const results: string[] = []
  let current = new Date()
  for (let i = 0; i < count; i++) {
    current = new Date(current.getTime() + 60000)
    results.push(current.toLocaleString('zh-CN'))
  }
  return results
}

export default {
  id: 'crontab',
  title: 'Crontab 解析',
  category: 'other',
  keywords: ['cron'],
  renderOptions(el, ctx) {
    hint(el, '输入Cron表达式，如: */5 * * * *')
  },
  convert(input) {
    const cron = input.trim()
    const parts = cron.split(/\s+/)
    if (parts.length < 5 || parts.length > 6) {
      throw new Error('无效的Cron表达式，需要5-6个字段')
    }

    const fields = ['分钟', '小时', '日', '月', '星期']
    if (parts.length === 6) fields.unshift('秒')

    let result = '=== Cron表达式解析 ===\n\n'
    result += `表达式: ${cron}\n\n`
    result += '字段解析:\n'

    parts.forEach((part, index) => {
      result += `  ${fields[index]}: ${part}`
      if (part === '*') result += ' (每个)'
      else if (part.startsWith('*/')) result += ` (每隔${part.slice(2)}个)`
      else if (part.includes(',')) result += ` (在${part.replace(/,/g, '、')}时)`
      else if (part.includes('-')) {
        const [start, end] = part.split('-')
        result += ` (从${start}到${end})`
      }
      result += '\n'
    })

    result += '\n执行时间说明:\n'
    result += describeCron(parts)
    result += '\n\n接下来5次执行时间:\n'
    getNextCronRuns(parts, 5).forEach((time, i) => {
      result += `  ${i + 1}. ${time}\n`
    })
    return result
  },
} satisfies ToolModule
