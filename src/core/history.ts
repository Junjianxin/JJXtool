export interface HistoryItem {
  tool: string
  preview: string
  timestamp: number
  input: string
  output: string
}

const KEY = 'devtoolsHistory'
const LEGACY_KEY = 'formatConverterHistory'

function readRaw(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(KEY) || localStorage.getItem(LEGACY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as HistoryItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function loadHistory(): HistoryItem[] {
  return readRaw()
}

export function saveHistory(items: HistoryItem[]): void {
  localStorage.setItem(KEY, JSON.stringify(items))
}

export function addHistory(
  items: HistoryItem[],
  entry: Omit<HistoryItem, 'timestamp'>,
): HistoryItem[] {
  const next: HistoryItem[] = [
    { ...entry, timestamp: Date.now() },
    ...items.filter((h) => !(h.tool === entry.tool && h.input === entry.input)),
  ]
  saveHistory(next)
  return next
}

export function removeHistory(items: HistoryItem[], timestamp: number): HistoryItem[] {
  const next = items.filter((h) => h.timestamp !== timestamp)
  saveHistory(next)
  return next
}

export function clearHistoryStorage(): void {
  localStorage.removeItem(KEY)
  localStorage.removeItem(LEGACY_KEY)
}
