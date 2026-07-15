import type { ToolContext, ToolModule } from '@/core/types'

export default {
  id: 'base64img',
  title: 'Base64 转图片',
  category: 'generate',
  keywords: ['image', '图片'],
  renderOptions() {},
  convert(input, ctx?: ToolContext) {
    const base64 = input.trim()
    if (!base64) throw new Error('请输入图片 Base64 字符串')
    const src = /^data:image\//.test(base64) ? base64 : `data:image/png;base64,${base64}`
    ctx?.setExtraOutput(
      `<div style="text-align:center;margin-top:8px">
        <img src="${src}" alt="Base64图片预览" style="max-width:100%;max-height:240px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
        <br>
        <a href="${src}" download="image.png" class="btn primary" style="margin-top:12px;display:inline-block;text-decoration:none">下载图片</a>
      </div>`,
    )
    return '[图片预览]'
  },
} satisfies ToolModule
