export function parseToolHash(): string {
  const hash = location.hash.replace(/^#\/?/, '')
  const m = hash.match(/^tool\/([a-z0-9-]+)/i)
  return m?.[1] ?? 'base64'
}

export function setToolHash(id: string): void {
  const next = `#/tool/${id}`
  if (location.hash !== next) location.hash = next
}

export function onRouteChange(handler: (toolId: string) => void): void {
  const run = () => handler(parseToolHash())
  window.addEventListener('hashchange', run)
  run()
}
