import type { ToolModule } from '@/core/types'
import { el, selectControl } from '@/ui/options'

let fromStyle = 'auto'
let toStyle = 'snake'

function detectNamingStyle(name: string): string {
  if (name.includes('_')) return name === name.toUpperCase() ? 'constant' : 'snake'
  if (name.includes('-')) return 'kebab'
  if (name[0] === name[0]?.toUpperCase()) return 'pascal'
  return 'camel'
}

export default {
  id: 'varname',
  title: '变量名转换',
  category: 'convert',
  keywords: ['camel', 'snake'],
  renderOptions(container, ctx) {
    fromStyle = 'auto'
    toStyle = 'snake'
    const fromSel = selectControl(container, [
      { value: 'auto', label: '自动检测', selected: true },
      { value: 'camel', label: '驼峰 camelCase' },
      { value: 'pascal', label: '帕斯卡 PascalCase' },
      { value: 'snake', label: '下划线 snake_case' },
      { value: 'kebab', label: '中划线 kebab-case' },
      { value: 'constant', label: '常量 CONSTANT_CASE' },
    ])
    container.append(el('span', { text: '→' }))
    const toSel = selectControl(container, [
      { value: 'camel', label: '驼峰 camelCase' },
      { value: 'pascal', label: '帕斯卡 PascalCase' },
      { value: 'snake', label: '下划线 snake_case', selected: true },
      { value: 'kebab', label: '中划线 kebab-case' },
      { value: 'constant', label: '常量 CONSTANT_CASE' },
    ])
    fromSel.addEventListener('change', () => {
      fromStyle = fromSel.value
    })
    toSel.addEventListener('change', () => {
      toStyle = toSel.value
    })
  },
  convert(input) {
    const lines = input.trim().split('\n')
    const results: string[] = []

    for (let line of lines) {
      line = line.trim()
      if (!line) continue

      let words: string[]
      const detectedStyle = fromStyle === 'auto' ? detectNamingStyle(line) : fromStyle
      switch (detectedStyle) {
        case 'camel':
        case 'pascal':
          words = line.split(/(?=[A-Z])/).map((w) => w.toLowerCase())
          break
        case 'snake':
        case 'constant':
          words = line.toLowerCase().split('_')
          break
        case 'kebab':
          words = line.toLowerCase().split('-')
          break
        default:
          words = [line.toLowerCase()]
      }

      let result: string
      switch (toStyle) {
        case 'camel':
          result =
            words[0] +
            words
              .slice(1)
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join('')
          break
        case 'pascal':
          result = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('')
          break
        case 'snake':
          result = words.join('_')
          break
        case 'kebab':
          result = words.join('-')
          break
        case 'constant':
          result = words.join('_').toUpperCase()
          break
        default:
          result = line
      }
      results.push(`${line} → ${result}`)
    }
    return results.join('\n')
  },
} satisfies ToolModule
