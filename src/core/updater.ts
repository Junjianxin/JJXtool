import type { Update } from '@tauri-apps/plugin-updater'
import { copyText } from './clipboard'
import { showToast } from './toast'

const RELEASES_URL = 'https://github.com/Junjianxin/JJXtool/releases'
const AUTO_CHECK_DELAY = 3000
const PROXY_KEY = 'updaterProxy'

export function isTauri(): boolean {
  return '__TAURI_INTERNALS__' in window
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

function loadUpdateProxy(): string {
  try {
    return localStorage.getItem(PROXY_KEY) ?? ''
  } catch {
    return ''
  }
}

function saveUpdateProxy(proxy: string): void {
  if (proxy) localStorage.setItem(PROXY_KEY, proxy)
  else localStorage.removeItem(PROXY_KEY)
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

function renderInline(s: string): string {
  return escapeHtml(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
}

/** 更新说明只用到 Markdown 的一小部分：标题、（嵌套）列表、加粗、行内代码、引用、段落 */
function renderNotes(md: string): string {
  const out: string[] = []
  const lists: number[] = []
  const closeLists = (toIndent = -1) => {
    while (lists.length && lists[lists.length - 1] > toIndent) {
      out.push('</ul>')
      lists.pop()
    }
  }
  for (const raw of md.split(/\r?\n/)) {
    if (!raw.trim()) {
      closeLists()
      continue
    }
    const item = /^(\s*)[-*]\s+(.*)$/.exec(raw)
    if (item) {
      const indent = item[1].length
      closeLists(indent)
      if (!lists.length || lists[lists.length - 1] < indent) {
        out.push('<ul>')
        lists.push(indent)
      }
      out.push(`<li>${renderInline(item[2])}</li>`)
      continue
    }
    closeLists()
    const text = raw.trim()
    const heading = /^#{1,6}\s+(.*)$/.exec(text)
    if (heading) out.push(`<h4>${renderInline(heading[1])}</h4>`)
    else if (text.startsWith('>')) out.push(`<p class="note-quote">${renderInline(text.replace(/^>\s?/, ''))}</p>`)
    else if (!/^\|/.test(text)) out.push(`<p>${renderInline(text)}</p>`)
  }
  closeLists()
  return out.join('')
}

/** 空串表示使用本地网络；省略协议时按 http 处理；只接受 http / https 代理 */
function normalizeUpdateProxy(raw: string): string {
  const value = raw.trim()
  if (!value) return ''
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `http://${value}`
  let url: URL
  try {
    url = new URL(withScheme)
  } catch {
    throw new Error('代理地址格式不对，例如 http://127.0.0.1:7890')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('只支持 http:// 或 https:// 代理')
  }
  if (!url.hostname) throw new Error('代理地址缺少主机名')
  const auth = url.username ? `${url.username}${url.password ? `:${url.password}` : ''}@` : ''
  return `${url.protocol}//${auth}${url.host}`
}

/** 桌面版：顶栏显示版本号，启动后静默检查一次，发现新版弹出更新窗口；右键版本号可设置更新代理 */
export async function initUpdater(): Promise<void> {
  const btn = document.getElementById('updateBtn') as HTMLButtonElement | null
  const label = document.getElementById('updateBtnLabel')
  const banner = document.getElementById('updateBanner')
  const menu = document.getElementById('updateMenu')
  const proxyPanel = document.getElementById('updateProxyPanel')
  if (!btn || !label || !banner || !menu || !proxyPanel) return

  if (!isTauri()) {
    // Web 版每次打开都是最新前端，只展示版本号
    label.textContent = `v${__APP_VERSION__}`
    btn.title = `当前版本 v${__APP_VERSION__}`
    btn.setAttribute('aria-label', btn.title)
    btn.setAttribute('aria-disabled', 'true')
    btn.tabIndex = -1
    btn.classList.add('is-static')
    btn.hidden = false
    return
  }

  const titleEl = banner.querySelector<HTMLElement>('[data-update-title]')!
  const metaEl = banner.querySelector<HTMLElement>('[data-update-meta]')!
  const notesEl = banner.querySelector<HTMLElement>('[data-update-notes]')!
  const closeBtn = banner.querySelector<HTMLButtonElement>('[data-update-close]')!
  const bannerProxy = banner.querySelector<HTMLInputElement>('[data-update-proxy]')!
  const bannerProxyRow = bannerProxy.closest<HTMLElement>('.update-proxy-row')!
  const progressWrap = banner.querySelector<HTMLElement>('[data-update-progress]')!
  const progressBar = banner.querySelector<HTMLElement>('[data-update-bar]')!
  const progressText = banner.querySelector<HTMLElement>('[data-update-progress-text]')!
  const confirmBtn = banner.querySelector<HTMLButtonElement>('[data-update-confirm]')!
  const laterBtn = banner.querySelector<HTMLButtonElement>('[data-update-later]')!

  const proxyInput = document.getElementById('updateProxyInput') as HTMLInputElement
  const proxyStatus = document.getElementById('updateProxyStatus')!
  const proxySave = document.getElementById('updateProxySave') as HTMLButtonElement
  const proxyClear = document.getElementById('updateProxyClear') as HTMLButtonElement
  const proxyCancel = document.getElementById('updateProxyCancel') as HTMLButtonElement

  const [{ getVersion }, { invoke }] = await Promise.all([
    import('@tauri-apps/api/app'),
    import('@tauri-apps/api/core'),
  ])
  const currentVersion = await getVersion()
  const portable = await invoke<boolean>('is_portable').catch(() => false)

  label.textContent = `v${currentVersion}`
  btn.title = '检查更新（右键可设置更新代理）'
  btn.hidden = false

  let pending: Update | null = null
  /** pending 是用哪个代理检查出来的；下载会沿用检查时的代理 */
  let pendingProxy = ''
  let checking = false
  let installing = false

  function showBanner(update: Update): void {
    titleEl.textContent = `JJXtool v${update.version}`
    const date = /^\d{4}-\d{2}-\d{2}/.exec(update.date ?? '')?.[0]
    metaEl.textContent = `当前版本 v${currentVersion}${date ? ` · 发布于 ${date}` : ''}`
    const notes = update.body?.trim()
    if (notes) notesEl.innerHTML = renderNotes(notes)
    else notesEl.innerHTML = '<p class="note-empty">这个版本没有填写更新说明。</p>'
    notesEl.scrollTop = 0
    // 免安装版在浏览器里下载，代理只影响检查，改用右键菜单设置
    bannerProxyRow.hidden = portable
    bannerProxy.value = loadUpdateProxy()
    bannerProxy.disabled = false
    confirmBtn.textContent = portable ? '前往下载' : '立即更新'
    confirmBtn.disabled = false
    laterBtn.disabled = false
    progressWrap.hidden = true
    progressBar.style.width = '0%'
    closeBtn.disabled = false
    hideProxyPanel()
    banner!.hidden = false
    confirmBtn.focus()
  }

  function hideBanner(): void {
    if (installing) return
    banner!.hidden = true
  }

  function setProxyStatus(text: string, isError = false): void {
    proxyStatus.textContent = text
    proxyStatus.classList.toggle('is-error', isError)
    proxyStatus.hidden = !text
  }

  function showProxyPanel(status = '', isError = false): void {
    hideMenu()
    hideBanner()
    proxyInput.value = loadUpdateProxy()
    setProxyStatus(status, isError)
    proxyPanel!.hidden = false
    proxyInput.focus()
    proxyInput.select()
  }

  function hideProxyPanel(): void {
    proxyPanel!.hidden = true
  }

  function showMenu(x: number, y: number): void {
    menu!.hidden = false
    const rect = menu!.getBoundingClientRect()
    menu!.style.left = `${Math.max(8, Math.min(x, window.innerWidth - rect.width - 8))}px`
    menu!.style.top = `${Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))}px`
    menu!.querySelector<HTMLButtonElement>('button')?.focus()
  }

  function hideMenu(): void {
    menu!.hidden = true
  }

  async function runCheck(proxy: string): Promise<Update | null> {
    const { check } = await import('@tauri-apps/plugin-updater')
    return check(proxy ? { proxy } : undefined)
  }

  /** force：跳过已检查到的结果，重新联网检查（改了代理后点「保存并检查」时用） */
  async function checkForUpdate(silent: boolean, force = false): Promise<void> {
    if (checking || installing) return
    const proxy = loadUpdateProxy()
    if (!force && pending && pendingProxy === proxy) {
      showBanner(pending)
      return
    }
    checking = true
    btn!.classList.add('is-busy')
    label!.textContent = '检查中…'
    try {
      const update = await runCheck(proxy)
      pending = update
      pendingProxy = proxy
      btn!.classList.toggle('has-update', Boolean(update))
      if (update) {
        btn!.title = `发现新版本 v${update.version}（右键可设置更新代理）`
        showBanner(update)
      } else if (!silent) {
        showToast(`已是最新版本 v${currentVersion}`)
      }
    } catch (err) {
      if (!silent) {
        const msg = err instanceof Error ? err.message : String(err)
        showToast('检查更新失败，可以设置更新代理后重试', 'error')
        showProxyPanel(`检查更新失败：${msg}`, true)
      }
    } finally {
      checking = false
      btn!.classList.remove('is-busy')
      label!.textContent = `v${currentVersion}`
    }
  }

  async function install(update: Update): Promise<void> {
    installing = true
    confirmBtn.disabled = true
    laterBtn.disabled = true
    closeBtn.disabled = true
    bannerProxy.disabled = true
    confirmBtn.textContent = '下载中…'
    progressWrap.hidden = false
    progressText.textContent = pendingProxy ? `通过代理 ${pendingProxy} 下载…` : '下载中…'

    let total = 0
    let received = 0
    try {
      await update.downloadAndInstall((event) => {
        if (event.event === 'Started') {
          total = event.data.contentLength ?? 0
        } else if (event.event === 'Progress') {
          received += event.data.chunkLength
          const pct = total ? Math.min(100, (received / total) * 100) : 0
          progressBar.style.width = total ? `${pct.toFixed(1)}%` : '100%'
          progressText.textContent = total
            ? `${formatBytes(received)} / ${formatBytes(total)}`
            : formatBytes(received)
        } else if (event.event === 'Finished') {
          progressBar.style.width = '100%'
          progressText.textContent = '下载完成，正在安装…'
          confirmBtn.textContent = '安装中…'
        }
      })
      const { relaunch } = await import('@tauri-apps/plugin-process')
      await relaunch()
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      showToast(`更新失败：${msg}`, 'error')
      confirmBtn.disabled = false
      laterBtn.disabled = false
      closeBtn.disabled = false
      bannerProxy.disabled = false
      confirmBtn.textContent = '重试'
      progressText.textContent = '更新失败，可以换个更新代理后重试'
    } finally {
      installing = false
    }
  }

  /** 更新弹窗里改了代理：先保存，再用新代理重新检查一次，保证下载也走新代理 */
  async function applyBannerProxy(): Promise<boolean> {
    let proxy: string
    try {
      proxy = normalizeUpdateProxy(bannerProxy.value)
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'error')
      bannerProxy.focus()
      return false
    }
    bannerProxy.value = proxy
    saveUpdateProxy(proxy)
    if (proxy === pendingProxy) return true

    confirmBtn.disabled = true
    confirmBtn.textContent = '检查中…'
    try {
      const update = await runCheck(proxy)
      pending = update
      pendingProxy = proxy
      if (!update) {
        hideBanner()
        btn!.classList.remove('has-update')
        showToast(`已是最新版本 v${currentVersion}`)
        return false
      }
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      showToast(`使用该代理检查更新失败：${msg}`, 'error')
      confirmBtn.disabled = false
      confirmBtn.textContent = portable ? '前往下载' : '重试'
      return false
    }
  }

  btn.addEventListener('click', () => void checkForUpdate(false))
  btn.addEventListener('contextmenu', (e) => {
    e.preventDefault()
    showMenu(e.clientX, e.clientY)
  })

  menu.addEventListener('click', (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-menu-action]')?.dataset.menuAction
    if (!action) return
    hideMenu()
    if (action === 'check') void checkForUpdate(false, true)
    else if (action === 'proxy') showProxyPanel()
  })

  proxySave.addEventListener('click', () => {
    let proxy: string
    try {
      proxy = normalizeUpdateProxy(proxyInput.value)
    } catch (err) {
      setProxyStatus(err instanceof Error ? err.message : String(err), true)
      proxyInput.focus()
      return
    }
    saveUpdateProxy(proxy)
    hideProxyPanel()
    showToast(proxy ? `已设置更新代理 ${proxy}` : '已清除更新代理，使用本地网络')
    void checkForUpdate(false, true)
  })
  proxyClear.addEventListener('click', () => {
    proxyInput.value = ''
    setProxyStatus('')
    proxyInput.focus()
  })
  proxyCancel.addEventListener('click', hideProxyPanel)
  proxyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') proxySave.click()
  })

  document.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target as Node | null
      if (!menu.hidden && target && !menu.contains(target)) hideMenu()
    },
    true,
  )
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return
    hideMenu()
    hideProxyPanel()
    hideBanner()
  })
  window.addEventListener('resize', hideMenu)
  window.addEventListener('blur', hideMenu)

  // 点弹窗外的遮罩也能关闭；按下和松开都在遮罩上才算，避免在输入框里拖选文字时误关
  for (const backdrop of [banner, proxyPanel]) {
    let downOnBackdrop = false
    backdrop.addEventListener('pointerdown', (e) => (downOnBackdrop = e.target === backdrop))
    backdrop.addEventListener('click', (e) => {
      if (downOnBackdrop && e.target === backdrop) {
        if (backdrop === banner) hideBanner()
        else hideProxyPanel()
      }
    })
  }

  closeBtn.addEventListener('click', hideBanner)
  laterBtn.addEventListener('click', hideBanner)
  confirmBtn.addEventListener('click', async () => {
    if (!pending || installing) return
    if (portable) {
      const url = `${RELEASES_URL}/tag/v${pending.version}`
      try {
        const { openUrl } = await import('@tauri-apps/plugin-opener')
        await openUrl(url)
        hideBanner()
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        await copyText(url).catch(() => {})
        showToast(`无法打开浏览器（${msg}），下载地址已复制到剪贴板`, 'error')
      }
      return
    }
    if (!(await applyBannerProxy()) || !pending) return
    void install(pending)
  })

  window.setTimeout(() => void checkForUpdate(true), AUTO_CHECK_DELAY)
}
