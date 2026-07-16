import type { ToolModule } from '@/core/types'
import { checkbox, selectControl } from '@/ui/options'

let version = 'v4'
let count = 1
let uppercase = false

export default {
  id: 'uuid',
  title: 'UUID 生成',
  category: 'generate',
  keywords: ['uuid'],
  allowEmpty: true,
  renderOptions(el, ctx) {
    version = 'v4'
    count = 1
    uppercase = false
    const verSel = selectControl(el, [
      { value: 'v4', label: 'UUID v4 (随机)', selected: true },
      { value: 'v1', label: 'UUID v1 (时间戳)' },
    ])
    const countSel = selectControl(el, [
      { value: '1', label: '生成 1 个', selected: true },
      { value: '5', label: '生成 5 个' },
      { value: '10', label: '生成 10 个' },
      { value: '20', label: '生成 20 个' },
    ])
    const upper = checkbox(el, '大写', false)
    verSel.addEventListener('change', () => {
      version = verSel.value
    })
    countSel.addEventListener('change', () => {
      count = parseInt(countSel.value, 10)
    })
    upper.addEventListener('change', () => {
      uppercase = upper.checked
    })
  },
  convert() {
    const results: string[] = []
    for (let i = 0; i < count; i++) {
      let uuid: string
      if (version === 'v4') {
        uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0
          const v = c === 'x' ? r : (r & 0x3) | 0x8
          return v.toString(16)
        })
      } else {
        const now = Date.now()
        const timeHex = now.toString(16).padStart(12, '0')
        uuid = `${timeHex.slice(0, 8)}-${timeHex.slice(8, 12)}-1xxx-yxxx-xxxxxxxxxxxx`.replace(
          /[xy]/g,
          (c) => {
            const r = (Math.random() * 16) | 0
            const v = c === 'x' ? r : (r & 0x3) | 0x8
            return v.toString(16)
          },
        )
      }
      results.push(uppercase ? uuid.toUpperCase() : uuid)
    }
    return results.join('\n')
  },
} satisfies ToolModule
