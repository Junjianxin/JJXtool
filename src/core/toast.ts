export function showToast(message: string, type: 'ok' | 'error' = 'ok'): void {
  const el = document.getElementById('toast')
  if (!el) return
  el.textContent = message
  el.classList.toggle('error', type === 'error')
  el.classList.add('show')
  window.clearTimeout((showToast as { _t?: number })._t)
  ;(showToast as { _t?: number })._t = window.setTimeout(() => {
    el.classList.remove('show')
  }, 2600)
}
