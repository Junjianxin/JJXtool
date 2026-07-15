export function countStats(text: string): { chars: number; lines: number } {
  const chars = text.length
  const lines = text === '' ? 0 : text.split('\n').length
  return { chars, lines }
}

export function formatStats(text: string): string {
  const { chars, lines } = countStats(text)
  return `${chars} 字符 · ${lines} 行`
}
