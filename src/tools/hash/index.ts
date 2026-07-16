import type { ToolModule } from '@/core/types'
import { selectControl, textInput } from '@/ui/options'

let algo = 'SHA-256'
let hmacKey = ''

function bufToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export default {
  id: 'hash',
  title: 'SHA / HMAC',
  category: 'crypto',
  keywords: ['sha', 'hmac'],
  renderOptions(el, ctx) {
    algo = 'SHA-256'
    hmacKey = ''
    const sel = selectControl(el, [
      { value: 'SHA-1', label: 'SHA-1' },
      { value: 'SHA-256', label: 'SHA-256', selected: true },
      { value: 'SHA-384', label: 'SHA-384' },
      { value: 'SHA-512', label: 'SHA-512' },
    ])
    sel.addEventListener('change', () => {
      algo = sel.value
    })
    const keyInput = textInput(el, { placeholder: 'HMAC密钥(可选)' })
    keyInput.addEventListener('input', () => {
      hmacKey = keyInput.value.trim()
    })
  },
  async convert(input) {
    const msgBuffer = new TextEncoder().encode(input)
    try {
      if (hmacKey) {
        const keyBuffer = new TextEncoder().encode(hmacKey)
        const cryptoKey = await crypto.subtle.importKey(
          'raw',
          keyBuffer,
          { name: 'HMAC', hash: algo },
          false,
          ['sign'],
        )
        const signature = await crypto.subtle.sign('HMAC', cryptoKey, msgBuffer)
        return bufToHex(signature)
      }
      const hashBuffer = await crypto.subtle.digest(algo, msgBuffer)
      return bufToHex(hashBuffer)
    } catch (e) {
      throw new Error('计算失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
