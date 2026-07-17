import type { ToolModule } from '@/core/types'
import { parseFlexibleJson, toPythonLiteral } from '@/core/flexibleJson'
import { toggleGroup, hint } from '@/ui/options'

let mode = 'format'

export default {
  id: 'json',
  title: 'JSON 格式化',
  category: 'format',
  keywords: ['json', '美化', '压缩', 'python', 'dict', '字典', 'None'],
  renderOptions(el, ctx) {
    mode = 'format'
    toggleGroup(
      el,
      [
        { id: 'format', label: '格式化', active: true },
        { id: 'compress', label: '压缩' },
        { id: 'toPython', label: '转 Python' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'json' },
    )
    hint(el, '支持标准 JSON，以及 Python print 的字典（单引号 / None / True / False）')
  },
  convert(input) {
    try {
      const obj = parseFlexibleJson(input)
      if (mode === 'toPython') return toPythonLiteral(obj, 2, 0)
      if (mode === 'compress') return JSON.stringify(obj)
      return JSON.stringify(obj, null, 2)
    } catch (e) {
      throw new Error((e as Error).message)
    }
  },
} satisfies ToolModule
