import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

let mode = 'encode'

export default {
  id: 'htmlencode',
  title: 'HTML 编码',
  category: 'codec',
  keywords: ['html', 'entity'],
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
      { ctx, toolId: 'htmlencode' },
    )
  },
  convert(input) {
    if (mode === 'encode') {
      return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/\n/g, '<br>')
    }
    return input
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&')
  },
} satisfies ToolModule
