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
if (!(globalThis as any).crypto?.subtle && (window as any).crypto) {
  try {
    Object.defineProperty(globalThis, 'crypto', { value: (window as any).crypto })
  } catch {
    /* keep node crypto */
  }
}

import { allTools } from '../src/tools/index'

type Case = {
  input?: string
  allowFail?: boolean
  setup?: (box: HTMLElement) => void
}

const samples: Record<string, Case> = {
  json: { input: '{"a":1}' },
  base64: { input: 'hello' },
  url: { input: '你好' },
  unicode: { input: '\\u4f60\\u597d' },
  hex: { input: 'ab' },
  jwt: { input: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.' },
  htmlencode: { input: '<div>&' },
  gzip: { input: 'hello gzip', allowFail: true },
  punycode: { input: '例子.com' },
  md5: { input: '123456' },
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
  jsmin: { input: 'const a = 1; // c\nconst b = 2;' },
  timestamp: { input: '' },
  radix: { input: '255' },
  csv: { input: 'a,b\n1,2' },
  ascii: { input: '65 66' },
  varname: { input: 'helloWorld' },
  serialize: { input: '{"x":1}' },
  sqlfill: { input: 'SELECT * FROM t WHERE id=?\n---\n[1]' },
  binarycode: { input: '-1' },
  pinyin: { input: '你好' },
  unit: { input: '1' },
  cookie: { input: 'a=1; b=2' },
  headers: { input: 'Host: example.com\nAccept: */*' },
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
  urlparse: { input: 'https://a.com/x?y=1#z' },
  httpsnippet: { input: "curl 'https://example.com'" },
  uuid: { input: '' },
  random: { input: '' },
  qrcode: { input: 'jjxtool' },
  base64img: { input: 'data:image/png;base64,iVBORw0KGgo=' },
  ipcalc: { input: '192.168.1.10/24' },
  color: { input: '#0f6e56' },
  textdiff: { input: 'a\n===分隔符===\nb' },
  crontab: { input: '*/5 * * * *' },
  text: { input: 'B\nA\nA' },
  datavalidation: { input: '01 02 03' },
}

const root = document.createElement('div')
document.body.append(root)

let failed = 0
for (const tool of allTools) {
  const box = document.createElement('div')
  root.append(box)
  try {
    tool.renderOptions(box)
    const sample = samples[tool.id] ?? { input: 'test' }
    sample.setup?.(box)
    const input = sample.input ?? 'test'
    if (!input && !tool.allowEmpty) {
      console.log(`SKIP ${tool.id} (empty)`)
      continue
    }
    const out = await tool.convert(input, {
      setExtraOutput: () => {},
      getInput: () => input,
      setOutput: () => {},
    })
    if (typeof out !== 'string') throw new Error('result not string')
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

if (failed) {
  console.error(`\n${failed} tool(s) failed`)
  process.exit(1)
}
console.log(`\nAll ${allTools.length} tools smoked`)
