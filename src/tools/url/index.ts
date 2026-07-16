import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

let mode = 'encode'

export default {
  id: 'url',
  title: 'URL 编解码',
  category: 'codec',
  keywords: ['url', 'encode'],
  renderOptions(el, ctx) {
    mode = 'encode'
    toggleGroup(
      el,
      [
        { id: 'encode', label: '编码', active: true },
        { id: 'decode', label: '解码' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'url' },
    )
  },
  convert(input) {
    try {
      return mode === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input)
    } catch (e) {
      throw new Error('URL处理错误: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
