import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

let mode = 'format'

function formatHtml(html: string): string {
  let formatted = ''
  let indent = ''
  html = html.replace(/(>)(<)(\/*)/g, '$1\n$2$3')
  for (const line of html.split('\n')) {
    if (line.match(/^<\/[^>]+>/)) indent = indent.substring(2)
    formatted += indent + line + '\n'
    if (line.match(/^<[^/]+[^>]*[^/]>.*$/)) indent += '  '
  }
  return formatted.trim()
}

function compressHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim()
}

export default {
  id: 'html',
  title: 'HTML 格式化',
  category: 'format',
  keywords: ['html'],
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
      { ctx, toolId: 'html' },
    )
  },
  convert(input) {
    try {
      return mode === 'format' ? formatHtml(input) : compressHtml(input)
    } catch (e) {
      throw new Error('HTML处理错误: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
