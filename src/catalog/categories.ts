export type CategoryId =
  | 'codec'
  | 'crypto'
  | 'format'
  | 'convert'
  | 'crawler'
  | 'generate'
  | 'other'

export interface CategoryMeta {
  id: CategoryId
  title: string
}

export const categories: CategoryMeta[] = [
  { id: 'codec', title: '编解码' },
  { id: 'crypto', title: '加解密' },
  { id: 'format', title: '格式化' },
  { id: 'convert', title: '转换' },
  { id: 'crawler', title: '爬虫工具' },
  { id: 'generate', title: '生成工具' },
  { id: 'other', title: '其他' },
]
