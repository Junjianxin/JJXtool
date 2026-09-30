import { categories } from '@/catalog/categories'
import { getToolMeta, toolCatalog } from '@/catalog/tools'
import { getToolPlaceholders } from '@/catalog/placeholders'
import { getTool } from '@/core/registry'
import {
  addHistory,
  clearHistoryStorage,
  loadHistory,
  removeHistory,
  type HistoryItem,
} from '@/core/history'
import { applyTheme, loadTheme, toggleTheme } from '@/core/theme'
import { copyText, downloadText } from '@/core/clipboard'
import { formatStats } from '@/core/stats'
import { showToast } from '@/core/toast'
import { initUpdater } from '@/core/updater'
import { onRouteChange, setToolHash } from './router'
import type { ToolContext } from '@/core/types'

export function createShell(): void {
  applyTheme(loadTheme())

  const els = {
    nav: document.getElementById('toolNav')!,
    title: document.getElementById('toolTitle')!,
    options: document.getElementById('toolOptions')!,
    input: document.getElementById('inputText') as HTMLTextAreaElement,
    output: document.getElementById('outputText') as HTMLTextAreaElement,
    extra: document.getElementById('extraOutput')!,
    inputStats: document.getElementById('inputStats')!,
    outputStats: document.getElementById('outputStats')!,
    search: document.getElementById('toolSearch') as HTMLInputElement,
    sidebar: document.getElementById('sidebar')!,
    overlayMask: document.getElementById('overlayMask')!,
    historyDrawer: document.getElementById('historyDrawer')!,
    historyList: document.getElementById('historyList')!,
    workspace: document.querySelector('.workspace')!,
    inputPane: document.querySelector('.input-pane')!,
    stage: document.getElementById('stage')!,
  }

  let currentToolId = 'json'
  let history: HistoryItem[] = loadHistory()
  let historyOpen = false
  /** 历史恢复时跳过清空，并在 selectTool 末尾回填 */
  let pendingRestore: HistoryItem | null = null
  const HISTORY_PAGE_SIZE = 12
  let historyQuery = ''
  let historyPage = 1

  const historySearch = document.getElementById('historySearch') as HTMLInputElement
  const historyPager = document.getElementById('historyPager')!
  const historyPageInfo = document.getElementById('historyPageInfo')!
  const historyPrev = document.getElementById('historyPrev') as HTMLButtonElement
  const historyNext = document.getElementById('historyNext') as HTMLButtonElement

  const outputPane = document.getElementById('outputPane')!

  const ctx: ToolContext = {
    setExtraOutput(html) {
      if (!html) {
        els.extra.hidden = true
        els.extra.innerHTML = ''
        outputPane.classList.remove('has-extra')
        return
      }
      els.extra.hidden = false
      els.extra.innerHTML = html
      outputPane.classList.add('has-extra')
    },
    getInput: () => els.input.value,
    setOutput: (value) => {
      els.output.value = value
      updateStats()
    },
    setPlaceholders(input, output) {
      els.input.placeholder = input
      els.output.placeholder = output
    },
  }

  function buildNav(): void {
    els.nav.innerHTML = ''
    for (const cat of categories) {
      const tools = toolCatalog.filter((t) => t.category === cat.id)
      if (!tools.length) continue
      const section = document.createElement('div')
      section.className = 'nav-category'
      section.dataset.category = cat.id
      const title = document.createElement('div')
      title.className = 'nav-category-title'
      title.textContent = cat.title
      section.append(title)
      for (const tool of tools) {
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'nav-item'
        btn.dataset.tool = tool.id
        btn.textContent = tool.title
        btn.addEventListener('click', () => {
          setToolHash(tool.id)
          closeMobileSidebar()
        })
        section.append(btn)
      }
      els.nav.append(section)
    }
  }

  function resolveToolId(id: string): string {
    // 已合并进 httpsnippet 的旧工具 id
    if (id === 'curl2py') return 'httpsnippet'
    return id
  }

  function applyPlaceholders(toolId: string): void {
    const ph = getToolPlaceholders(toolId)
    els.input.placeholder = ph.input
    els.output.placeholder = ph.output
  }

  function clearWorkspace(): void {
    els.input.value = ''
    els.output.value = ''
    ctx.setExtraOutput(null)
    updateStats()
  }

  function selectTool(id: string): void {
    const meta = getToolMeta(resolveToolId(id)) || getToolMeta('base64')!
    const tool = getTool(meta.id)
    if (!tool) {
      showToast(`工具尚未注册: ${meta.id}`, 'error')
      return
    }

    const prevId = currentToolId
    const restoring = pendingRestore?.tool === meta.id ? pendingRestore : null
    pendingRestore = null

    currentToolId = meta.id
    els.title.textContent = tool.title

    els.nav.querySelectorAll('.nav-item').forEach((n) => {
      n.classList.toggle('active', (n as HTMLElement).dataset.tool === currentToolId)
    })

    els.options.innerHTML = ''
    applyPlaceholders(meta.id)
    tool.renderOptions(els.options, ctx)

    if (restoring) {
      els.input.value = restoring.input
      els.output.value = restoring.output
      ctx.setExtraOutput(null)
    } else if (meta.id !== prevId) {
      // 切换工具时清空上一个工具的输入/输出，避免串台
      clearWorkspace()
    } else {
      ctx.setExtraOutput(null)
    }

    updateStats()
  }

  function updateStats(): void {
    els.inputStats.textContent = formatStats(els.input.value)
    els.outputStats.textContent = formatStats(els.output.value)
  }

  async function runConvert(): Promise<void> {
    const startedToolId = currentToolId
    const tool = getTool(startedToolId)
    if (!tool) return
    const input = els.input.value
    if (!input.trim() && !tool.allowEmpty) {
      showToast('请先输入内容', 'error')
      return
    }
    try {
      const result = await tool.convert(input, ctx)
      // 异步转换期间若已切换工具，只记历史，不污染当前输出区
      if (currentToolId === startedToolId) {
        els.output.value = result
        updateStats()
        showToast('已转换')
      } else {
        showToast(`「${getToolMeta(startedToolId)?.title ?? startedToolId}」转换完成（已写入历史）`)
      }
      history = addHistory(history, {
        tool: startedToolId,
        preview: (result || input).slice(0, 48),
        input,
        output: result,
      })
      historyPage = 1
      renderHistory()
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      showToast(msg, 'error')
    }
  }

  function filteredHistory(): HistoryItem[] {
    const q = historyQuery.trim().toLowerCase()
    if (!q) return history
    return history.filter((item) => {
      const meta = getToolMeta(item.tool)
      const hay = [
        meta?.title,
        item.tool,
        item.preview,
        item.input,
        item.output,
      ]
        .join('\n')
        .toLowerCase()
      return hay.includes(q)
    })
  }

  function renderHistory(): void {
    els.historyList.innerHTML = ''
    const filtered = filteredHistory()
    const totalPages = Math.max(1, Math.ceil(filtered.length / HISTORY_PAGE_SIZE))
    if (historyPage > totalPages) historyPage = totalPages
    if (historyPage < 1) historyPage = 1

    if (!history.length) {
      const empty = document.createElement('li')
      empty.className = 'history-empty'
      empty.textContent = '还没有历史。转换后会出现在这里。'
      els.historyList.append(empty)
      historyPager.hidden = true
      return
    }

    if (!filtered.length) {
      const empty = document.createElement('li')
      empty.className = 'history-empty'
      empty.textContent = '没有匹配的历史记录，试试别的关键词。'
      els.historyList.append(empty)
      historyPager.hidden = true
      return
    }

    const start = (historyPage - 1) * HISTORY_PAGE_SIZE
    const pageItems = filtered.slice(start, start + HISTORY_PAGE_SIZE)

    for (const item of pageItems) {
      const li = document.createElement('li')
      li.className = 'history-row'

      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'history-item'
      const meta = getToolMeta(item.tool)
      const time = new Date(item.timestamp).toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
      btn.innerHTML = `<strong>${meta?.title ?? item.tool}</strong><span>${item.preview}</span><em>${time}</em>`
      btn.addEventListener('click', () => {
        pendingRestore = item
        if (currentToolId === item.tool) {
          selectTool(item.tool)
        } else {
          setToolHash(item.tool)
        }
        setHistoryOpen(false)
        showToast('已恢复历史记录')
      })

      const del = document.createElement('button')
      del.type = 'button'
      del.className = 'history-delete'
      del.title = '删除这条记录'
      del.setAttribute('aria-label', '删除这条记录')
      del.innerHTML =
        '<svg class="history-delete-icon" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M6 2h4l.5 1H13v1.5H3V3h2.5L6 2zm1 4.5h1V12H7V6.5zm2.5 0h1V12h-1V6.5zM4.5 5h7l-.6 8.2A1.5 1.5 0 0 1 9.4 14.5H6.6a1.5 1.5 0 0 1-1.5-1.3L4.5 5z"/></svg>'
      del.addEventListener('click', (e) => {
        e.stopPropagation()
        history = removeHistory(history, item.timestamp)
        const filtered = filteredHistory()
        const totalPages = Math.max(1, Math.ceil(filtered.length / HISTORY_PAGE_SIZE))
        if (historyPage > totalPages) historyPage = totalPages
        renderHistory()
        showToast('已删除该记录')
      })

      li.append(btn, del)
      els.historyList.append(li)
    }

    const showPager = filtered.length > HISTORY_PAGE_SIZE
    historyPager.hidden = !showPager
    historyPageInfo.textContent = `${historyPage} / ${totalPages} · 共 ${filtered.length} 条`
    historyPrev.disabled = historyPage <= 1
    historyNext.disabled = historyPage >= totalPages
  }

  function filterNav(q: string): void {
    const query = q.trim().toLowerCase()
    els.nav.querySelectorAll('.nav-item').forEach((node) => {
      const btn = node as HTMLElement
      const id = btn.dataset.tool || ''
      const meta = getToolMeta(id)
      const hay = [meta?.title, meta?.id, ...(meta?.keywords ?? [])]
        .join(' ')
        .toLowerCase()
      btn.classList.toggle('hidden', Boolean(query) && !hay.includes(query))
    })
    els.nav.querySelectorAll('.nav-category').forEach((sec) => {
      const hasVisible = Boolean(sec.querySelector('.nav-item:not(.hidden)'))
      ;(sec as HTMLElement).style.display = hasVisible ? '' : 'none'
    })
  }

  function isCompactLayout(): boolean {
    return window.innerWidth <= 960
  }

  function syncOverlayMask(): void {
    const sidebarOpen = els.sidebar.classList.contains('open')
    const needMask = historyOpen || (isCompactLayout() && sidebarOpen)
    els.overlayMask.hidden = !needMask
  }

  function closeMobileSidebar(): void {
    els.sidebar.classList.remove('open')
    syncOverlayMask()
  }

  function openMobileSidebar(): void {
    setHistoryOpen(false)
    els.sidebar.classList.add('open')
    syncOverlayMask()
  }

  function setHistoryOpen(open: boolean): void {
    historyOpen = open
    els.historyDrawer.hidden = !open
    document.getElementById('historyToggle')?.setAttribute('aria-pressed', String(open))
    if (open) {
      els.sidebar.classList.remove('open')
      renderHistory()
    }
    syncOverlayMask()
  }

  function dismissOverlays(): void {
    setHistoryOpen(false)
    closeMobileSidebar()
  }

  // events
  document.getElementById('convertBtn')!.addEventListener('click', () => void runConvert())
  document.getElementById('clearBtn')!.addEventListener('click', () => {
    els.input.value = ''
    els.output.value = ''
    ctx.setExtraOutput(null)
    updateStats()
  })
  document.getElementById('swapBtn')!.addEventListener('click', () => {
    const a = els.input.value
    els.input.value = els.output.value
    els.output.value = a
    updateStats()
    showToast('已交换输入输出')
  })
  document.getElementById('copyBtn')!.addEventListener('click', async () => {
    if (!els.output.value) {
      showToast('没有可复制的结果', 'error')
      return
    }
    await copyText(els.output.value)
    showToast('已复制结果')
  })
  document.getElementById('downloadBtn')!.addEventListener('click', () => {
    if (!els.output.value) {
      showToast('没有可下载的结果', 'error')
      return
    }
    downloadText(els.output.value, `${currentToolId}-result.txt`)
    showToast('已开始下载')
  })
  document.getElementById('themeToggle')!.addEventListener('click', () => {
    toggleTheme()
  })
  const historyToggle = document.getElementById('historyToggle')!
  historyToggle.addEventListener('click', (e) => {
    e.stopPropagation()
    setHistoryOpen(!historyOpen)
  })
  document.getElementById('closeHistoryBtn')!.addEventListener('click', () => {
    setHistoryOpen(false)
  })
  document.getElementById('clearHistoryBtn')!.addEventListener('click', () => {
    if (!confirm('清空全部历史记录？')) return
    history = []
    historyPage = 1
    historyQuery = ''
    historySearch.value = ''
    clearHistoryStorage()
    renderHistory()
    showToast('历史已清空')
  })
  historySearch.addEventListener('input', () => {
    historyQuery = historySearch.value
    historyPage = 1
    renderHistory()
  })
  historyPrev.addEventListener('click', () => {
    if (historyPage > 1) {
      historyPage -= 1
      renderHistory()
    }
  })
  historyNext.addEventListener('click', () => {
    historyPage += 1
    renderHistory()
  })
  document.getElementById('sidebarToggle')!.addEventListener('click', (e) => {
    e.stopPropagation()
    if (els.sidebar.classList.contains('open')) {
      closeMobileSidebar()
    } else {
      openMobileSidebar()
    }
  })
  els.overlayMask.addEventListener('click', dismissOverlays)

  // 点击历史面板外区域时关闭（与左侧菜单一致）
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!historyOpen) return
      const target = e.target as Node | null
      if (!target) return
      if (els.historyDrawer.contains(target) || historyToggle.contains(target)) return
      setHistoryOpen(false)
    },
    true,
  )

  window.addEventListener('resize', () => {
    if (!isCompactLayout()) {
      els.sidebar.classList.remove('open')
    }
    syncOverlayMask()
  })

  els.search.addEventListener('input', () => filterNav(els.search.value))
  els.input.addEventListener('input', updateStats)

  // drag file
  ;['dragenter', 'dragover'].forEach((ev) => {
    els.inputPane.addEventListener(ev, (e) => {
      e.preventDefault()
      els.inputPane.classList.add('dragging')
    })
  })
  ;['dragleave', 'drop'].forEach((ev) => {
    els.inputPane.addEventListener(ev, (e) => {
      e.preventDefault()
      els.inputPane.classList.remove('dragging')
    })
  })
  els.inputPane.addEventListener('drop', (e) => {
    const file = (e as DragEvent).dataTransfer?.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      els.input.value = String(reader.result ?? '')
      updateStats()
      showToast(`已载入 ${file.name}`)
    }
    reader.readAsText(file)
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      dismissOverlays()
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      void runConvert()
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      els.search.focus()
      els.search.select()
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'c') {
      e.preventDefault()
      document.getElementById('copyBtn')!.click()
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'x') {
      e.preventDefault()
      document.getElementById('swapBtn')!.click()
    }
  })

  document.getElementById('brandLink')!.addEventListener('click', () => {
    setToolHash('base64')
  })

  buildNav()
  renderHistory()
  onRouteChange((id) => selectTool(id))
  if (!location.hash) setToolHash('base64')
  initUpdater().catch((err) => console.warn('[updater] init failed', err))
}
