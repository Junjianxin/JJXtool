import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

let mode = 'format'

export default {
  id: 'json',
  title: 'JSON 格式化',
  category: 'format',
  keywords: ['json', '美化', '压缩'],
  renderOptions(el, ctx) {
    mode = 'format'
    toggleGroup(
      el,
      [
        { id: 'format', label: '格式化', active: true },
        { id: 'compress', label: '压缩' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'json' },
    )
  },
  convert(input) {
    try {
      const obj = JSON.parse(input)
      return mode === 'format' ? JSON.stringify(obj, null, 2) : JSON.stringify(obj)
    } catch (e) {
      throw new Error('无效的JSON格式: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
