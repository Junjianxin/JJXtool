import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

let mode = 'encode'

export default {
  id: 'base64',
  title: 'Base64 编解码',
  category: 'codec',
  keywords: ['base64'],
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
      { ctx, toolId: 'base64' },
    )
  },
  convert(input) {
    try {
      if (mode === 'encode') {
        return btoa(unescape(encodeURIComponent(input)))
      }
      return decodeURIComponent(escape(atob(input)))
    } catch (e) {
      throw new Error('Base64处理错误: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
