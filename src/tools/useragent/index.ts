import type { ToolModule } from '@/core/types'
import { selectControl, hint } from '@/ui/options'

let mode = 'chrome-win'

const UA_PRESETS: Record<string, string> = {
  'chrome-win':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'chrome-mac':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'firefox-win':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  safari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  'edge-win':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  'android-chrome':
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  'ios-safari':
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  wechat:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/UQ1A) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 MicroMessenger/8.0.53.2740(0x28003537) NetType/WIFI Language/zh_CN',
  curl: 'curl/8.11.0',
  python: 'python-requests/2.32.3',
}

function parseUa(ua: string): Record<string, string> {
  const result: Record<string, string> = {
    raw: ua,
    device: 'Desktop',
    os: 'Unknown',
    browser: 'Unknown',
    engine: 'Unknown',
  }

  if (/Mobile|Android|iPhone|iPad/i.test(ua)) result.device = 'Mobile'
  if (/iPad|Tablet/i.test(ua)) result.device = 'Tablet'

  if (/Windows NT 10\.0/i.test(ua)) result.os = 'Windows 10/11'
  else if (/Windows NT 6\.1/i.test(ua)) result.os = 'Windows 7'
  else if (/Mac OS X ([\d_]+)/i.test(ua)) {
    const m = ua.match(/Mac OS X ([\d_]+)/i)
    result.os = `macOS ${(m?.[1] || '').replace(/_/g, '.')}`
  } else if (/Android ([\d.]+)/i.test(ua)) {
    const m = ua.match(/Android ([\d.]+)/i)
    result.os = `Android ${m?.[1] || ''}`
  } else if (/iPhone OS ([\d_]+)/i.test(ua)) {
    const m = ua.match(/iPhone OS ([\d_]+)/i)
    result.os = `iOS ${(m?.[1] || '').replace(/_/g, '.')}`
  } else if (/Linux/i.test(ua)) result.os = 'Linux'

  if (/Edg\/([\d.]+)/i.test(ua)) {
    const m = ua.match(/Edg\/([\d.]+)/i)
    result.browser = `Edge ${m?.[1] || ''}`
  } else if (/MicroMessenger\/([\d.]+)/i.test(ua)) {
    const m = ua.match(/MicroMessenger\/([\d.]+)/i)
    result.browser = `WeChat ${m?.[1] || ''}`
  } else if (/Chrome\/([\d.]+)/i.test(ua) && !/Chromium/i.test(ua)) {
    const m = ua.match(/Chrome\/([\d.]+)/i)
    result.browser = `Chrome ${m?.[1] || ''}`
  } else if (/Firefox\/([\d.]+)/i.test(ua)) {
    const m = ua.match(/Firefox\/([\d.]+)/i)
    result.browser = `Firefox ${m?.[1] || ''}`
  } else if (/Version\/([\d.]+).*Safari/i.test(ua)) {
    const m = ua.match(/Version\/([\d.]+)/i)
    result.browser = `Safari ${m?.[1] || ''}`
  } else if (/curl\/([\d.]+)/i.test(ua)) {
    const m = ua.match(/curl\/([\d.]+)/i)
    result.browser = `curl ${m?.[1] || ''}`
  } else if (/python-requests\/([\d.]+)/i.test(ua)) {
    const m = ua.match(/python-requests\/([\d.]+)/i)
    result.browser = `python-requests ${m?.[1] || ''}`
  }

  if (/AppleWebKit\/([\d.]+)/i.test(ua)) {
    const m = ua.match(/AppleWebKit\/([\d.]+)/i)
    result.engine = `WebKit ${m?.[1] || ''}`
  } else if (/Gecko\/\d+/i.test(ua)) {
    result.engine = 'Gecko'
  }

  return result
}

export default {
  id: 'useragent',
  title: 'User-Agent',
  category: 'crawler',
  keywords: ['ua', 'user-agent', 'useragent', '浏览器'],
  allowEmpty: true,
  renderOptions(el, ctx) {
    mode = 'chrome-win'
    const sel = selectControl(el, [
      { value: 'chrome-win', label: '生成 · Chrome Win', selected: true },
      { value: 'chrome-mac', label: '生成 · Chrome Mac', selected: false },
      { value: 'firefox-win', label: '生成 · Firefox', selected: false },
      { value: 'safari', label: '生成 · Safari', selected: false },
      { value: 'edge-win', label: '生成 · Edge', selected: false },
      { value: 'android-chrome', label: '生成 · Android', selected: false },
      { value: 'ios-safari', label: '生成 · iOS', selected: false },
      { value: 'wechat', label: '生成 · 微信', selected: false },
      { value: 'curl', label: '生成 · curl', selected: false },
      { value: 'python', label: '生成 · requests', selected: false },
      { value: 'parse', label: '解析 UA', selected: false },
    ],
      { ctx, toolId: 'useragent' },
    )
    sel.addEventListener('change', () => {
      mode = sel.value
    })
    hint(el, '生成时可留空输入；解析请粘贴完整 UA')
  },
  convert(input) {
    if (mode === 'parse') {
      const ua = input.trim()
      if (!ua) throw new Error('请粘贴 User-Agent 字符串')
      return JSON.stringify(parseUa(ua), null, 2)
    }
    const preset = UA_PRESETS[mode]
    if (!preset) throw new Error('未知的 UA 预设')
    return preset
  },
} satisfies ToolModule
