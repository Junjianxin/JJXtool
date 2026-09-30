import type { Update } from '@tauri-apps/plugin-updater'
import { showToast } from './toast'

const RELEASE_PAGE = 'https://github.com/Junjianxin/JJXtool/releases/latest'
const AUTO_CHECK_DELAY = 3000

export function isTauri(): boolean {
  return '__TAURI_INTERNALS__' in window
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

/** 桌面版才启用：顶栏显示版本号，启动后静默检查一次，发现新版弹出提示条 */
export async function initUpdater(): Promise<void> {
  const btn = document.getElementById('updateBtn') as HTMLButtonElement | null
  const label = document.getElementById('updateBtnLabel')
  const banner = document.getElementById('updateBanner')
  if (!btn || !label || !banner) return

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
  const notesEl = banner.querySelector<HTMLElement>('[data-update-notes]')!
  const progressWrap = banner.querySelector<HTMLElement>('[data-update-progress]')!
  const progressBar = banner.querySelector<HTMLElement>('[data-update-bar]')!
  const progressText = banner.querySelector<HTMLElement>('[data-update-progress-text]')!
  const confirmBtn = banner.querySelector<HTMLButtonElement>('[data-update-confirm]')!
  const laterBtn = banner.querySelector<HTMLButtonElement>('[data-update-later]')!

  const [{ getVersion }, { invoke }] = await Promise.all([
    import('@tauri-apps/api/app'),
    import('@tauri-apps/api/core'),
  ])
  const currentVersion = await getVersion()
  const portable = await invoke<boolean>('is_portable').catch(() => false)

  label.textContent = `v${currentVersion}`
  btn.title = '检查更新'
  btn.hidden = false

  let pending: Update | null = null
  let checking = false
  let installing = false

  function showBanner(update: Update): void {
    titleEl.textContent = `发现新版本 v${update.version}（当前 v${currentVersion}）`
    const notes = update.body
      ?.replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .trim()
    notesEl.textContent = notes || '暂无更新说明'
    confirmBtn.textContent = portable ? '前往下载' : '立即更新'
    confirmBtn.disabled = false
    laterBtn.disabled = false
    progressWrap.hidden = true
    progressBar.style.width = '0%'
    banner!.hidden = false
  }

  function hideBanner(): void {
    banner!.hidden = true
  }

  async function checkForUpdate(silent: boolean): Promise<void> {
    if (checking || installing) return
    if (pending) {
      showBanner(pending)
      return
    }
    checking = true
    btn!.classList.add('is-busy')
    label!.textContent = '检查中…'
    try {
      const { check } = await import('@tauri-apps/plugin-updater')
      const update = await check()
      if (update) {
        pending = update
        btn!.classList.add('has-update')
        btn!.title = `发现新版本 v${update.version}`
        showBanner(update)
      } else if (!silent) {
        showToast(`已是最新版本 v${currentVersion}`)
      }
    } catch (err) {
      if (!silent) {
        const msg = err instanceof Error ? err.message : String(err)
        showToast(`检查更新失败：${msg}`, 'error')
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
    confirmBtn.textContent = '下载中…'
    progressWrap.hidden = false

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
      confirmBtn.textContent = '重试'
      progressText.textContent = '更新失败'
    } finally {
      installing = false
    }
  }

  btn.addEventListener('click', () => void checkForUpdate(false))
  laterBtn.addEventListener('click', hideBanner)
  confirmBtn.addEventListener('click', async () => {
    if (!pending) return
    if (portable) {
      const { openUrl } = await import('@tauri-apps/plugin-opener')
      await openUrl(RELEASE_PAGE).catch(() => showToast('无法打开浏览器，请手动访问 GitHub Releases', 'error'))
      hideBanner()
      return
    }
    void install(pending)
  })

  window.setTimeout(() => void checkForUpdate(true), AUTO_CHECK_DELAY)
}
