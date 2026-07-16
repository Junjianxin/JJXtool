import type { ToolContext, ToolModule } from '@/core/types'
import { checkbox, hint } from '@/ui/options'

let useSandbox = true

export default {
  id: 'htmlrender',
  title: 'HTML 渲染',
  category: 'crawler',
  keywords: ['preview', '渲染'],
  renderOptions(el, ctx) {
    useSandbox = true
    hint(el, '渲染预览')
    const cb = checkbox(el, '沙箱模式', true)
    cb.addEventListener('change', () => {
      useSandbox = cb.checked
    })
  },
  convert(input, ctx?: ToolContext) {
    const sandboxAttr = useSandbox ? ' sandbox="allow-same-origin"' : ''
    const escaped = input.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    ctx?.setExtraOutput(
      `<iframe${sandboxAttr} srcdoc="${escaped}" style="width:100%;min-height:300px;border:none;background:#fff;border-radius:8px;"></iframe>`,
    )
    return '[HTML渲染预览 - 请查看下方预览区域]'
  },
} satisfies ToolModule
