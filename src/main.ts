import { registerAll } from './core/registry'
import { allTools } from './tools'
import { createShell } from './app/shell'

registerAll(allTools)
createShell()

// CSS 已在 index.html 预加载；壳层就绪后揭开页面，消除 FOUC
requestAnimationFrame(() => {
  document.documentElement.classList.remove('booting')
})
