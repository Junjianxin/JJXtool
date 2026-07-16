import type { ToolModule } from '@/core/types'
import { selectControl, toggleGroup } from '@/ui/options'

let mode = 'toDate'
let timestampType = 'ms'

function formatDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const h = String(date.getHours()).padStart(2, '0')
  const mi = String(date.getMinutes()).padStart(2, '0')
  const s = String(date.getSeconds()).padStart(2, '0')
  const ms = String(date.getMilliseconds()).padStart(3, '0')
  return `${y}-${m}-${d} ${h}:${mi}:${s}.${ms}`
}

export default {
  id: 'timestamp',
  title: '时间戳转换',
  category: 'convert',
  keywords: ['时间', 'timestamp'],
  allowEmpty: true,
  renderOptions(el, ctx) {
    mode = 'toDate'
    timestampType = 'ms'
    let typeSel: HTMLSelectElement | null = null
    toggleGroup(
      el,
      [
        { id: 'toDate', label: '时间戳转日期', active: true },
        { id: 'toTimestamp', label: '日期转时间戳' },
        { id: 'now', label: '当前时间' },
      ],
      (id) => {
        mode = id
        if (typeSel) {
          typeSel.disabled = id === 'toDate' || id === 'now'
          if (id === 'toDate' || id === 'now') {
            timestampType = 'ms'
            typeSel.value = 'ms'
          }
        }
      },
      { ctx, toolId: 'timestamp' },
    )
    typeSel = selectControl(el, [
      { value: 'ms', label: '毫秒', selected: true },
      { value: 's', label: '秒' },
    ])
    typeSel.disabled = true
    typeSel.addEventListener('change', () => {
      timestampType = typeSel!.value
    })
  },
  convert(input) {
    try {
      if (mode === 'now' || !input.trim()) {
        const date = new Date()
        const ms = date.getTime()
        return (
          `日期: ${formatDate(date)}\n` +
          `毫秒: ${ms}\n` +
          `秒: ${Math.floor(ms / 1000)}`
        )
      }
      if (mode === 'toDate') {
        let timestamp = parseInt(input.trim(), 10)
        // 仅按数值位数启发式：< 1e10 视为秒，避免被「日期→时间戳」的秒选项污染
        if (timestamp < 10000000000) timestamp *= 1000
        const date = new Date(timestamp)
        if (isNaN(date.getTime())) throw new Error('无效的时间戳')
        return formatDate(date)
      }
      const date = new Date(input)
      if (isNaN(date.getTime())) throw new Error('无效的日期格式')
      const timestampMs = date.getTime()
      return timestampType === 's'
        ? Math.floor(timestampMs / 1000).toString()
        : timestampMs.toString()
    } catch (e) {
      throw new Error('时间戳转换错误: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
