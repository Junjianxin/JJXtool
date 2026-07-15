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
  railIndex: number
}

export const categories: CategoryMeta[] = [
  { id: 'codec', title: '编解码', railIndex: 0 },
  { id: 'crypto', title: '加解密', railIndex: 1 },
  { id: 'format', title: '格式化', railIndex: 2 },
  { id: 'convert', title: '转换', railIndex: 3 },
  { id: 'crawler', title: '爬虫工具', railIndex: 4 },
  { id: 'generate', title: '生成工具', railIndex: 5 },
  { id: 'other', title: '其他', railIndex: 6 },
]
