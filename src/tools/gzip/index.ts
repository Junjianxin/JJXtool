import type { ToolModule } from '@/core/types'
import { toggleGroup } from '@/ui/options'

let mode = 'encode'

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!)
  return btoa(binary)
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64.replace(/\s/g, ''))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function streamToBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    total += value.length
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const c of chunks) {
    out.set(c, offset)
    offset += c.length
  }
  return out
}

export default {
  id: 'gzip',
  title: 'Gzip 编解码',
  category: 'codec',
  keywords: ['gzip', '压缩', 'decompress'],
  renderOptions(el, ctx) {
    mode = 'encode'
    toggleGroup(
      el,
      [
        { id: 'encode', label: '压缩', active: true },
        { id: 'decode', label: '解压' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'gzip' },
    )
  },
  async convert(input) {
    try {
      if (mode === 'encode') {
        if (typeof CompressionStream === 'undefined') {
          throw new Error('当前环境不支持 CompressionStream，无法进行 Gzip 压缩')
        }
        const bytes = new TextEncoder().encode(input)
        const stream = new Blob([bytes.buffer as ArrayBuffer]).stream().pipeThrough(new CompressionStream('gzip'))
        const compressed = await streamToBytes(stream)
        return bytesToBase64(compressed)
      }
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('当前环境不支持 DecompressionStream，无法进行 Gzip 解压')
      }
      const bytes = base64ToBytes(input.trim())
      const copy = new Uint8Array(bytes)
      const stream = new Blob([copy.buffer]).stream().pipeThrough(new DecompressionStream('gzip'))
      const decompressed = await streamToBytes(stream)
      return new TextDecoder().decode(decompressed)
    } catch (e) {
      throw new Error('Gzip 处理失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
