import CryptoJS from 'crypto-js'
import type { ToolModule } from '@/core/types'

export default {
  id: 'md5',
  title: 'MD5 加密',
  category: 'crypto',
  keywords: ['md5', '哈希'],
  renderOptions() {},
  convert(input) {
    const md5Raw = CryptoJS.MD5(input).toString()
    const md5Lower = md5Raw.toLowerCase()
    const md5Upper = md5Raw.toUpperCase()
    const md5Lower16 = md5Lower.slice(8, 24)
    const md5Upper16 = md5Upper.slice(8, 24)
    return (
      `32位大写：${md5Upper}\n` +
      `32位小写：${md5Lower}\n` +
      `16位大写：${md5Upper16}\n` +
      `16位小写：${md5Lower16}`
    )
  },
} satisfies ToolModule
