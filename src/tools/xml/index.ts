import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

let mode = 'format'

function formatXml(xml: string): string {
  let formatted = ''
  let indent = ''
  xml = xml.replace(/(>)(<)(\/*)/g, '$1\n$2$3')
  for (const line of xml.split('\n')) {
    if (line.match(/^<\/[^>]+>/) || line.match(/\/>$/)) {
      if (line.match(/^<\/[^>]+>/)) indent = indent.substring(2)
      formatted += indent + line + '\n'
    } else if (line.match(/^<[^/]+[^>]*>$/)) {
      formatted += indent + line + '\n'
      indent += '  '
    } else {
      formatted += indent + line + '\n'
    }
  }
  return formatted.trim()
}

function compressXml(xml: string): string {
  return xml
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim()
}

export default {
  id: 'xml',
  title: 'XML 格式化',
  category: 'format',
  keywords: ['xml'],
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
      { ctx, toolId: 'xml' },
    )
  },
  convert(input) {
    try {
      return mode === 'format' ? formatXml(input) : compressXml(input)
    } catch (e) {
      throw new Error('XML处理错误: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
