import { Window } from 'happy-dom'

const window = new Window({ url: 'https://localhost/' })
const { document } = window
;(globalThis as any).window = window
;(globalThis as any).document = document
;(globalThis as any).HTMLElement = window.HTMLElement
;(globalThis as any).HTMLInputElement = window.HTMLInputElement
;(globalThis as any).HTMLSelectElement = window.HTMLSelectElement
;(globalThis as any).HTMLButtonElement = window.HTMLButtonElement
;(globalThis as any).HTMLTextAreaElement = window.HTMLTextAreaElement
;(globalThis as any).Element = window.Element
;(globalThis as any).Node = window.Node
;(globalThis as any).DocumentFragment = window.DocumentFragment
;(globalThis as any).DOMParser = window.DOMParser
;(globalThis as any).btoa = window.btoa.bind(window)
;(globalThis as any).atob = window.atob.bind(window)
;(globalThis as any).TextEncoder = window.TextEncoder
;(globalThis as any).TextDecoder = window.TextDecoder
;(globalThis as any).URL = window.URL
;(globalThis as any).URLSearchParams = window.URLSearchParams
if (!(globalThis as any).crypto?.subtle && (window as any).crypto) {
  try {
    Object.defineProperty(globalThis, 'crypto', { value: (window as any).crypto })
  } catch {
    /* keep node crypto */
  }
}

import { allTools } from '../src/tools/index'
import { toolCatalog } from '../src/catalog/tools'
import type { ToolContext } from '../src/core/types'

type Case = {
  input?: string
  allowFail?: boolean
  setup?: (box: HTMLElement) => void
  assert?: (out: string) => void
}

const samples: Record<string, Case> = {
  json: {
    input: '{"a":1,"b":[2,3]}',
    assert: (out) => {
      if (!out.includes('\n') || !out.includes('"a"')) throw new Error('format expected')
    },
  },
  base64: {
    input: 'hello',
    assert: (out) => {
      if (out !== 'aGVsbG8=') throw new Error(`unexpected base64: ${out}`)
    },
  },
  url: { input: '你好' },
  unicode: { input: '\\u4f60\\u597d' },
  hex: { input: 'ab' },
  jwt: { input: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.' },
  htmlencode: { input: '<div>&' },
  gzip: { input: 'hello gzip', allowFail: true },
  punycode: { input: '例子.com' },
  md5: {
    input: '123456',
    assert: (out) => {
      if (!out.includes('e10adc3949ba59abbe56e057f20f883e')) throw new Error('md5 mismatch')
    },
  },
  hash: { input: 'abc' },
  symmetric: {
    input: 'plain',
    setup: (box) => {
      const inputs = box.querySelectorAll('input[type="text"]')
      if (inputs[0]) (inputs[0] as HTMLInputElement).value = '1234567890123456'
      if (inputs[1]) (inputs[1] as HTMLInputElement).value = '1234567890123456'
    },
  },
  rsa: { input: 'hi', allowFail: true },
  sm: { input: 'test-sm3' },
  bcrypt: { input: 'password' },
  html: { input: '<div><span>a</span></div>' },
  xml: { input: '<root><a>1</a></root>' },
  sql: { input: 'select * from t where id=1' },
  jsmin: {
    input: 'const a=1;function hi(n){if(n){return"x"+n}}',
    assert: (out) => {
      if (!out.includes('\n') || !out.includes('function hi')) {
        throw new Error('js format expected newlines')
      }
    },
  },
  timestamp: { input: '1710000000' },
  radix: { input: '255' },
  csv: { input: 'a,b\n1,2' },
  ascii: { input: '65 66' },
  varname: { input: 'helloWorld' },
  serialize: { input: '{"x":1}' },
  sqlfill: { input: "SELECT * FROM t WHERE id=?\n---\n1" },
  binarycode: { input: '-1' },
  pinyin: { input: '你好' },
  unit: { input: '1' },
  cookie: {
    input: 'a=1; b=%E4%BD%A0; broken=%E4%ZZ',
    assert: (out) => {
      const obj = JSON.parse(out)
      if (obj.a !== '1' || obj.b !== '你' || obj.broken !== '%E4%ZZ') {
        throw new Error('cookie safe decode fail')
      }
    },
  },
  headers: { input: 'Host: example.com\nAccept: */*' },
  useragent: { input: '' },
  formdata: {
    input: 'name=alice&age=20',
    assert: (out) => {
      const obj = JSON.parse(out)
      if (obj.name !== 'alice') throw new Error('formdata fail')
    },
  },
  charset: {
    input: 'hello',
    // latin1->utf8 of ascii stays ascii
  },
  htmlextract: {
    input: '<a href="/x">link</a><img src="/y.png" alt="y">',
    assert: (out) => {
      if (!out.includes('/x')) throw new Error('htmlextract links fail')
    },
  },
  regex: {
    input: 'abc123',
    setup: (box) => {
      const inp = box.querySelector('input[type="text"]') as HTMLInputElement | null
      if (inp) inp.value = '\\d+'
    },
  },
  jsonpath: {
    input: '{"data":{"n":1}}',
    setup: (box) => {
      const inp = box.querySelector('input[type="text"]') as HTMLInputElement | null
      if (inp) inp.value = '$.data.n'
    },
  },
  deobfuscate: { input: 'cba' },
  htmlrender: { input: '<p>hi</p>' },
  urlparse: {
    input: 'https://a.com/x?y=1#z',
    assert: (out) => {
      const obj = JSON.parse(out)
      if (obj.hostname !== 'a.com') throw new Error('urlparse fail')
    },
  },
  httpsnippet: { input: "curl 'https://example.com'" },
  uuid: { input: '' },
  random: { input: '' },
  qrcode: { input: 'jjxtool', allowFail: true },
  base64img: { input: 'data:image/png;base64,iVBORw0KGgo=' },
  ipcalc: { input: '192.168.1.10/24' },
  color: { input: '#0f6e56' },
  textdiff: { input: 'a\n===分隔符===\nb' },
  crontab: {
    input: '0 0/30 * * * ? *',
    assert: (out) => {
      if (!out.includes('每 30 分钟') && !out.includes('每30分钟') && !out.includes('每 30 分钟执行')) {
        // describeCron returns "每 30 分钟执行"
        if (!/每\s*30\s*分钟/.test(out)) throw new Error('cron desc missing 30 min: ' + out.slice(0, 200))
      }
      const times = [...out.matchAll(/\d{4}\/\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}/g)].map((m) => m[0]!)
      if (times.length < 2) throw new Error('cron next runs missing')
      const t0 = new Date(times[0]!.replace(/\//g, '-'))
      const t1 = new Date(times[1]!.replace(/\//g, '-'))
      const diffMin = (t1.getTime() - t0.getTime()) / 60000
      if (diffMin < 29 || diffMin > 31) throw new Error(`expected ~30min gap, got ${diffMin}`)
    },
  },
  text: { input: 'B\nA\nA' },
  datavalidation: { input: '01 02 03' },
}

function makeCtx(input: string): ToolContext {
  return {
    setExtraOutput: () => {},
    getInput: () => input,
    setOutput: () => {},
    setPlaceholders: () => {},
  }
}

const root = document.createElement('div')
document.body.append(root)

const catalogIds = new Set(toolCatalog.map((t) => t.id))
const toolIds = new Set(allTools.map((t) => t.id))
const missingInTools = [...catalogIds].filter((id) => !toolIds.has(id))
const missingInCatalog = [...toolIds].filter((id) => !catalogIds.has(id))
if (missingInTools.length || missingInCatalog.length) {
  console.error('Catalog/tools mismatch', { missingInTools, missingInCatalog })
  process.exit(1)
}

let failed = 0
let passed = 0
for (const tool of allTools) {
  const box = document.createElement('div')
  root.append(box)
  try {
    const sample = samples[tool.id] ?? { input: 'test' }
    const input = sample.input ?? 'test'
    const ctx = makeCtx(input)
    tool.renderOptions(box, ctx)
    sample.setup?.(box)
    if (!input && !tool.allowEmpty) {
      console.log(`SKIP ${tool.id} (empty)`)
      continue
    }
    const out = await tool.convert(input, ctx)
    if (typeof out !== 'string') throw new Error('result not string')
    sample.assert?.(out)
    passed++
    console.log(`OK   ${tool.id} (${out.length} chars)`)
  } catch (e) {
    const sample = samples[tool.id]
    if (sample?.allowFail) {
      console.log(`WARN ${tool.id}: ${(e as Error).message}`)
    } else {
      failed++
      console.error(`FAIL ${tool.id}: ${(e as Error).message}`)
    }
  }
}

console.log(`\nPassed ${passed}/${allTools.length}`)
if (failed) {
  console.error(`${failed} tool(s) failed`)
  process.exit(1)
}
console.log(`All ${allTools.length} tools smoked`)
