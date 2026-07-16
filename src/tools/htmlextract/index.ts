import type { ToolModule } from '@/core/types'
import { selectControl, textInput, hint } from '@/ui/options'

let mode = 'links'
let customSelector = ''

function parseHtml(input: string): Document {
  const html = input.trim()
  if (!html) throw new Error('请输入 HTML')
  return new DOMParser().parseFromString(html, 'text/html')
}

function absHint(value: string | null): string {
  return (value || '').trim()
}

export default {
  id: 'htmlextract',
  title: 'HTML 提取',
  category: 'crawler',
  keywords: ['html', 'extract', '链接', 'selector', '爬虫', 'xpath'],
  renderOptions(el, ctx) {
    mode = 'links'
    customSelector = ''
    const sel = selectControl(el, [
      { value: 'links', label: '链接', selected: true },
      { value: 'images', label: '图片', selected: false },
      { value: 'scripts', label: '脚本', selected: false },
      { value: 'forms', label: '表单', selected: false },
      { value: 'meta', label: 'Meta', selected: false },
      { value: 'text', label: '纯文本', selected: false },
      { value: 'selector', label: 'CSS 选择器', selected: false },
      { value: 'summary', label: '汇总 JSON', selected: false },
    ],
      { ctx, toolId: 'htmlextract' },
    )
    sel.addEventListener('change', () => {
      mode = sel.value
    })
    const input = textInput(el, {
      placeholder: '自定义 CSS，如 a.item',
    })
    input.style.width = '11rem'
    input.addEventListener('input', () => {
      customSelector = input.value
    })
    hint(el, '粘贴页面 HTML，快速扒链接 / 表单 / 资源')
  },
  convert(input) {
    const doc = parseHtml(input)

    if (mode === 'links') {
      return [...doc.querySelectorAll('a[href]')]
        .map((a) => {
          const el = a as HTMLAnchorElement
          return `${absHint(el.getAttribute('href'))}\t${el.textContent?.trim() || ''}`
        })
        .filter((line) => line.trim())
        .join('\n')
    }

    if (mode === 'images') {
      return [...doc.querySelectorAll('img')]
        .map((img) => {
          const el = img as HTMLImageElement
          return `${absHint(el.getAttribute('src') || el.getAttribute('data-src'))}\t${absHint(el.getAttribute('alt'))}`
        })
        .filter((line) => !line.startsWith('\t'))
        .join('\n')
    }

    if (mode === 'scripts') {
      return [...doc.querySelectorAll('script')]
        .map((s, i) => {
          const src = s.getAttribute('src')
          return src ? src : `[inline#${i + 1}] ${(s.textContent || '').trim().slice(0, 80)}`
        })
        .join('\n')
    }

    if (mode === 'forms') {
      const forms = [...doc.querySelectorAll('form')].map((form, idx) => {
        const fields = [...form.querySelectorAll('input,select,textarea')].map((node) => {
          const el = node as HTMLInputElement
          return {
            tag: el.tagName.toLowerCase(),
            type: el.getAttribute('type') || '',
            name: el.getAttribute('name') || '',
            id: el.getAttribute('id') || '',
            value: el.getAttribute('value') || '',
          }
        })
        return {
          index: idx + 1,
          action: form.getAttribute('action') || '',
          method: (form.getAttribute('method') || 'get').toUpperCase(),
          fields,
        }
      })
      return JSON.stringify(forms, null, 2)
    }

    if (mode === 'meta') {
      const metas = [...doc.querySelectorAll('meta')].map((m) => ({
        name: m.getAttribute('name') || m.getAttribute('property') || m.getAttribute('http-equiv') || '',
        content: m.getAttribute('content') || '',
      }))
      const title = doc.querySelector('title')?.textContent?.trim() || ''
      return JSON.stringify({ title, metas }, null, 2)
    }

    if (mode === 'text') {
      return (doc.body?.textContent || doc.documentElement.textContent || '')
        .replace(/\s+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    }

    if (mode === 'selector') {
      const selector = customSelector.trim()
      if (!selector) throw new Error('请填写 CSS 选择器')
      try {
        const nodes = [...doc.querySelectorAll(selector)]
        if (!nodes.length) return '(无匹配)'
        return nodes
          .map((node, i) => {
            if (node instanceof HTMLElement) {
              const text = node.textContent?.trim() || ''
              const href = node.getAttribute('href') || node.getAttribute('src') || ''
              return `[${i + 1}] ${href ? href + ' | ' : ''}${text}`.trim()
            }
            return `[${i + 1}] ${node.textContent?.trim() || ''}`
          })
          .join('\n')
      } catch {
        throw new Error('无效的 CSS 选择器')
      }
    }

    // summary
    return JSON.stringify(
      {
        title: doc.querySelector('title')?.textContent?.trim() || '',
        links: doc.querySelectorAll('a[href]').length,
        images: doc.querySelectorAll('img').length,
        scripts: doc.querySelectorAll('script').length,
        forms: doc.querySelectorAll('form').length,
        metas: doc.querySelectorAll('meta').length,
        linkSamples: [...doc.querySelectorAll('a[href]')]
          .slice(0, 20)
          .map((a) => (a as HTMLAnchorElement).getAttribute('href')),
      },
      null,
      2,
    )
  },
} satisfies ToolModule
