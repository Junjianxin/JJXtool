import type { ToolModule } from '@/core/types'

function fixBase64(str: string): string {
  let output = str.replace(/-/g, '+').replace(/_/g, '/')
  switch (output.length % 4) {
    case 0:
      break
    case 2:
      output += '=='
      break
    case 3:
      output += '='
      break
    default:
      throw new Error('非法 base64url 字符串')
  }
  const binary = atob(output)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export default {
  id: 'jwt',
  title: 'JWT 解码',
  category: 'codec',
  keywords: ['jwt', 'token'],
  renderOptions() {},
  convert(input) {
    try {
      const parts = input.trim().split('.')
      if (parts.length !== 3) throw new Error('无效的 JWT 格式')
      const header = JSON.parse(fixBase64(parts[0]!))
      const payload = JSON.parse(fixBase64(parts[1]!))
      return JSON.stringify({ Header: header, Payload: payload }, null, 2)
    } catch (e) {
      throw new Error('JWT解码失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
