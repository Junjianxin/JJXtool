/** 选项 UI 小工具 */

import type { ToolContext } from '@/core/types'
import { getToolPlaceholders } from '@/catalog/placeholders'

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string | boolean | number | undefined> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue
    if (k === 'className') node.className = String(v)
    else if (k === 'text') node.textContent = String(v)
    else if (typeof v === 'boolean') node.setAttribute(k, '')
    else node.setAttribute(k, String(v))
  }
  for (const child of children) {
    node.append(typeof child === 'string' ? document.createTextNode(child) : child)
  }
  return node
}

/** 切换子模式时同步输入/输出示例 */
export function syncPlaceholders(ctx: ToolContext, toolId: string, mode?: string): void {
  const ph = getToolPlaceholders(toolId, mode)
  ctx.setPlaceholders(ph.input, ph.output)
}

export function toggleGroup(
  container: HTMLElement,
  items: { id: string; label: string; active?: boolean }[],
  onChange: (id: string) => void,
  placeholder?: { ctx: ToolContext; toolId: string },
): { get: () => string; set: (id: string) => void } {
  let active = items.find((i) => i.active)?.id ?? items[0]?.id ?? ''
  const buttons = new Map<string, HTMLButtonElement>()

  const emit = (id: string) => {
    onChange(id)
    if (placeholder) syncPlaceholders(placeholder.ctx, placeholder.toolId, id)
  }

  for (const item of items) {
    const btn = el('button', {
      type: 'button',
      className: `option-btn${item.id === active ? ' active' : ''}`,
      text: item.label,
    })
    btn.addEventListener('click', () => {
      active = item.id
      for (const [id, b] of buttons) b.classList.toggle('active', id === active)
      emit(active)
    })
    buttons.set(item.id, btn)
    container.append(btn)
  }

  if (placeholder) syncPlaceholders(placeholder.ctx, placeholder.toolId, active)

  return {
    get: () => active,
    set: (id: string) => {
      active = id
      for (const [bid, b] of buttons) b.classList.toggle('active', bid === active)
      emit(active)
    },
  }
}

export function selectControl(
  container: HTMLElement,
  options: { value: string; label: string; selected?: boolean }[],
  attrsOrPlaceholder: Record<string, string> | { ctx: ToolContext; toolId: string } = {},
  placeholder?: { ctx: ToolContext; toolId: string },
): HTMLSelectElement {
  let attrs: Record<string, string> = {}
  let ph = placeholder
  if (
    attrsOrPlaceholder &&
    typeof attrsOrPlaceholder === 'object' &&
    'ctx' in attrsOrPlaceholder &&
    'toolId' in attrsOrPlaceholder
  ) {
    ph = attrsOrPlaceholder as { ctx: ToolContext; toolId: string }
  } else {
    attrs = attrsOrPlaceholder as Record<string, string>
  }

  const sel = el('select', attrs)
  for (const opt of options) {
    const o = el('option', { value: opt.value, text: opt.label })
    if (opt.selected) o.selected = true
    sel.append(o)
  }
  container.append(sel)

  if (ph) {
    syncPlaceholders(ph.ctx, ph.toolId, sel.value)
    sel.addEventListener('change', () => {
      syncPlaceholders(ph!.ctx, ph!.toolId, sel.value)
    })
  }

  return sel
}

export function textInput(
  container: HTMLElement,
  attrs: Record<string, string> = {},
): HTMLInputElement {
  const input = el('input', { type: 'text', ...attrs }) as HTMLInputElement
  container.append(input)
  return input
}

export function numberInput(
  container: HTMLElement,
  attrs: Record<string, string | number> = {},
): HTMLInputElement {
  const input = el('input', { type: 'number', ...Object.fromEntries(
    Object.entries(attrs).map(([k, v]) => [k, String(v)]),
  ) }) as HTMLInputElement
  container.append(input)
  return input
}

export function checkbox(
  container: HTMLElement,
  label: string,
  checked = false,
): HTMLInputElement {
  const wrap = el('label')
  const input = el('input', { type: 'checkbox' }) as HTMLInputElement
  input.checked = checked
  wrap.append(input, document.createTextNode(' ' + label))
  container.append(wrap)
  return input
}

export function hint(container: HTMLElement, text: string): void {
  container.append(el('span', { className: 'hint', text }))
}
