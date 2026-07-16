import type { ToolContext, ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'

let size = '200'

export default {
  id: 'qrcode',
  title: '二维码生成',
  category: 'generate',
  keywords: ['qrcode', '二维码'],
  renderOptions(el, ctx) {
    size = '200'
    const sel = selectControl(el, [
      { value: '128', label: '128 x 128' },
      { value: '200', label: '200 x 200', selected: true },
      { value: '300', label: '300 x 300' },
      { value: '400', label: '400 x 400' },
    ])
    sel.addEventListener('change', () => {
      size = sel.value
    })
  },
  convert(input, ctx?: ToolContext) {
    if (!input.trim()) throw new Error('请输入要生成二维码的内容')
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(input)}`
    ctx?.setExtraOutput(
      `<div style="text-align:center">
        <img src="${qrUrl}" alt="QR Code" style="max-width:100%;border-radius:8px;box-shadow:0 2px 12px rgba(0,0,0,0.1)">
        <br>
        <a href="${qrUrl}" download="qrcode.png" class="btn primary" style="margin-top:12px;display:inline-block;text-decoration:none">下载二维码</a>
      </div>`,
    )
    return `二维码已生成 (${size}x${size})\n内容: ${input.substring(0, 100)}${input.length > 100 ? '...' : ''}`
  },
} satisfies ToolModule
