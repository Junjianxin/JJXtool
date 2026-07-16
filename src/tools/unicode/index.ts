import type { ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'

let mode = 'toNative'

export default {
  id: 'unicode',
  title: 'Unicode 转义',
  category: 'codec',
  keywords: ['unicode', '\\u'],
  renderOptions(el, ctx) {
    mode = 'toNative'
    const sel = selectControl(el, [
      { value: 'toNative', label: '转义 -> 中文 (\\u...)', selected: true },
      { value: 'toUnicode', label: '中文 -> 转义 (\\u...)' },
      { value: 'decodeURI', label: 'URL解码 (%E4...)' },
    ],
      { ctx, toolId: 'unicode' },
    )
    sel.addEventListener('change', () => {
      mode = sel.value
    })
  },
  convert(input) {
    try {
      if (mode === 'toNative') {
        return unescape(input.replace(/\\u/g, '%u').replace(/\\x/g, '%'))
      }
      if (mode === 'toUnicode') {
        let res = ''
        for (let i = 0; i < input.length; i++) {
          res += '\\u' + ('000' + input.charCodeAt(i).toString(16)).slice(-4)
        }
        return res
      }
      return decodeURIComponent(input)
    } catch (e) {
      throw new Error('转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
