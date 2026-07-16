import type { ToolModule } from '@/core/types'
import { el, selectControl } from '@/ui/options'

let fromRadix = 10
let toRadix = 16
let showAll = false

export default {
  id: 'radix',
  title: '进制转换',
  category: 'convert',
  keywords: ['进制', 'binary'],
  renderOptions(container, ctx) {
    fromRadix = 10
    toRadix = 16
    showAll = false

    const fromSel = selectControl(container, [
      { value: '10', label: '十进制', selected: true },
      { value: '2', label: '二进制' },
      { value: '8', label: '八进制' },
      { value: '16', label: '十六进制' },
    ])
    container.append(el('span', { text: '→' }))
    const toSel = selectControl(container, [
      { value: '16', label: '十六进制', selected: true },
      { value: '2', label: '二进制' },
      { value: '8', label: '八进制' },
      { value: '10', label: '十进制' },
    ])
    const allBtn = el('button', {
      type: 'button',
      className: 'option-btn',
      text: '全部转换',
    }) as HTMLButtonElement
    container.append(allBtn)

    fromSel.addEventListener('change', () => {
      fromRadix = parseInt(fromSel.value, 10)
    })
    toSel.addEventListener('change', () => {
      toRadix = parseInt(toSel.value, 10)
    })
    allBtn.addEventListener('click', () => {
      showAll = !showAll
      allBtn.classList.toggle('active', showAll)
    })
  },
  convert(input) {
    try {
      const lines = input.trim().split('\n')
      const results: string[] = []

      for (let line of lines) {
        line = line.trim()
        if (!line) continue

        let cleanNum = line
        if (fromRadix === 16 && line.toLowerCase().startsWith('0x')) cleanNum = line.slice(2)
        else if (fromRadix === 2 && line.toLowerCase().startsWith('0b')) cleanNum = line.slice(2)
        else if (fromRadix === 8 && line.toLowerCase().startsWith('0o')) cleanNum = line.slice(2)

        const decimal = parseInt(cleanNum, fromRadix)
        if (isNaN(decimal)) {
          results.push(`${line} -> 无效数字`)
          continue
        }

        if (showAll) {
          results.push(`${line} =>`)
          results.push(`  二进制: 0b${decimal.toString(2)}`)
          results.push(`  八进制: 0o${decimal.toString(8)}`)
          results.push(`  十进制: ${decimal.toString(10)}`)
          results.push(`  十六进制: 0x${decimal.toString(16).toUpperCase()}`)
          results.push('')
        } else {
          let prefix = ''
          if (toRadix === 16) prefix = '0x'
          else if (toRadix === 2) prefix = '0b'
          else if (toRadix === 8) prefix = '0o'
          results.push(`${line} -> ${prefix}${decimal.toString(toRadix).toUpperCase()}`)
        }
      }
      return results.join('\n')
    } catch (e) {
      throw new Error('进制转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
