import type { ToolModule } from '@/core/types'

export default {
  id: 'jsmin',
  title: 'JS 压缩',
  category: 'format',
  keywords: ['javascript', 'minify'],
  renderOptions() {},
  convert(input) {
    try {
      let code = input.replace(/\/\*[\s\S]*?\*\//g, '')
      code = code.replace(/\/\/.*$/gm, '')
      code = code.replace(/\s+/g, ' ')
      code = code.replace(/\s*([{};,:=()[\]])\s*/g, '$1')
      code = code.replace(/;+/g, ';')
      return code.trim()
    } catch (e) {
      throw new Error('JS压缩失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
