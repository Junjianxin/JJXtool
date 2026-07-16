import type { CategoryId } from '@/catalog/categories'

export interface ToolContext {
  setExtraOutput: (html: string | null) => void
  getInput: () => string
  setOutput: (value: string) => void
  /** 按当前子模式更新输入/输出示例提示 */
  setPlaceholders: (input: string, output: string) => void
}

export interface ToolModule {
  id: string
  title: string
  category: CategoryId
  keywords?: string[]
  renderOptions(el: HTMLElement, ctx: ToolContext): void
  convert(input: string, ctx?: ToolContext): string | Promise<string>
  /** 特殊工具可完全接管舞台面板 */
  renderPanel?(root: HTMLElement, ctx: ToolContext): void
  /** 是否允许空输入（如 UUID 生成） */
  allowEmpty?: boolean
}
