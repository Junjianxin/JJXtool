import type { ToolModule } from './types'

const modules = new Map<string, ToolModule>()

export function registerTool(tool: ToolModule): void {
  modules.set(tool.id, tool)
}

export function getTool(id: string): ToolModule | undefined {
  return modules.get(id)
}

export function listTools(): ToolModule[] {
  return [...modules.values()]
}

export function registerAll(tools: ToolModule[]): void {
  for (const tool of tools) registerTool(tool)
}
