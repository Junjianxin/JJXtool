import type { ToolModule } from '@/core/types'
import { numberInput, textInput, toggleGroup } from '@/ui/options'
import bcrypt from 'bcryptjs'

let mode = 'hash'
let cost = 10
let hashValue = ''

export default {
  id: 'bcrypt',
  title: 'Bcrypt',
  category: 'crypto',
  keywords: ['bcrypt', 'hash', '密码'],
  allowEmpty: false,
  renderOptions(el, ctx) {
    mode = 'hash'
    cost = 10
    hashValue = ''

    let costInput!: HTMLInputElement
    let hashInput!: HTMLInputElement

    toggleGroup(
      el,
      [
        { id: 'hash', label: '哈希', active: true },
        { id: 'verify', label: '校验' },
      ],
      (id) => {
        mode = id
        costInput.style.display = id === 'hash' ? '' : 'none'
        hashInput.style.display = id === 'verify' ? '' : 'none'
      },
      { ctx, toolId: 'bcrypt' },
    )

    costInput = numberInput(el, {
      min: 4,
      max: 15,
      value: 10,
      placeholder: 'cost',
      title: 'cost (4-15)',
    })
    hashInput = textInput(el, {
      placeholder: '待校验的 bcrypt hash',
    })
    hashInput.style.display = 'none'
    hashInput.style.minWidth = '220px'

    costInput.addEventListener('change', () => {
      cost = Math.min(15, Math.max(4, parseInt(costInput.value, 10) || 10))
    })
    hashInput.addEventListener('input', () => {
      hashValue = hashInput.value.trim()
    })
  },
  convert(input) {
    try {
      if (mode === 'hash') {
        return bcrypt.hashSync(input, cost)
      }
      if (!hashValue) throw new Error('请填写待校验的 bcrypt hash')
      const ok = bcrypt.compareSync(input, hashValue)
      return ok ? '匹配成功 (true)' : '不匹配 (false)'
    } catch (e) {
      throw new Error('Bcrypt 失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
