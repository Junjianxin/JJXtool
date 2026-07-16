import type { ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'
import { pinyin } from 'pinyin-pro'

let toneType: 'none' | 'symbol' | 'num' = 'symbol'
let resultType: 'string' | 'array' = 'string'

export default {
  id: 'pinyin',
  title: '汉字转拼音',
  category: 'convert',
  keywords: ['拼音', 'pinyin', '汉字'],
  renderOptions(el, ctx) {
    toneType = 'symbol'
    resultType = 'string'
    const toneSel = selectControl(el, [
      { value: 'symbol', label: '声调符号', selected: true },
      { value: 'num', label: '数字声调' },
      { value: 'none', label: '无声调' },
    ])
    const typeSel = selectControl(el, [
      { value: 'string', label: '字符串', selected: true },
      { value: 'array', label: '数组' },
    ])
    toneSel.addEventListener('change', () => {
      toneType = toneSel.value as typeof toneType
    })
    typeSel.addEventListener('change', () => {
      resultType = typeSel.value as typeof resultType
    })
  },
  convert(input) {
    try {
      if (!input.trim()) throw new Error('请输入汉字')
      if (resultType === 'array') {
        const arr = pinyin(input, { toneType, type: 'array' })
        return JSON.stringify(arr, null, 2)
      }
      return pinyin(input, { toneType, type: 'string' })
    } catch (e) {
      throw new Error('拼音转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
