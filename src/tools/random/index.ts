import type { ToolModule } from '@/core/types'
import { checkbox, numberInput } from '@/ui/options'

let length = 16
let useLower = true
let useUpper = true
let useNumber = true
let useSymbol = false

export default {
  id: 'random',
  title: '随机字符串',
  category: 'generate',
  keywords: ['random'],
  allowEmpty: true,
  renderOptions(el, ctx) {
    length = 16
    useLower = true
    useUpper = true
    useNumber = true
    useSymbol = false

    const lenInput = numberInput(el, { value: 16, min: 1, max: 256 })
    lenInput.style.width = '60px'
    lenInput.addEventListener('input', () => {
      length = parseInt(lenInput.value, 10) || 16
    })

    const lower = checkbox(el, 'a-z', true)
    const upper = checkbox(el, 'A-Z', true)
    const number = checkbox(el, '0-9', true)
    const symbol = checkbox(el, '符号', false)
    lower.addEventListener('change', () => {
      useLower = lower.checked
    })
    upper.addEventListener('change', () => {
      useUpper = upper.checked
    })
    number.addEventListener('change', () => {
      useNumber = number.checked
    })
    symbol.addEventListener('change', () => {
      useSymbol = symbol.checked
    })
  },
  convert() {
    let chars = ''
    if (useLower) chars += 'abcdefghijklmnopqrstuvwxyz'
    if (useUpper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    if (useNumber) chars += '0123456789'
    if (useSymbol) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?'
    if (!chars) throw new Error('请至少选择一种字符类型')

    let result = ''
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
  },
} satisfies ToolModule
