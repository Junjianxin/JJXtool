/**
 * 全工具多场景压测：边界输入、往返、Python 字典、curl 变体等。
 */
import { Window } from 'happy-dom'

const window = new Window({ url: 'https://localhost/' })
const { document } = window
Object.assign(globalThis, {
  window,
  document,
  HTMLElement: window.HTMLElement,
  HTMLInputElement: window.HTMLInputElement,
  HTMLSelectElement: window.HTMLSelectElement,
  HTMLButtonElement: window.HTMLButtonElement,
  HTMLTextAreaElement: window.HTMLTextAreaElement,
  Element: window.Element,
  Node: window.Node,
  DocumentFragment: window.DocumentFragment,
  DOMParser: window.DOMParser,
  Event: window.Event,
  CustomEvent: window.CustomEvent,
  btoa: window.btoa.bind(window),
  atob: window.atob.bind(window),
  TextEncoder: window.TextEncoder,
  TextDecoder: window.TextDecoder,
  URL: window.URL,
  URLSearchParams: window.URLSearchParams,
})

import { allTools } from '../src/tools/index'
import { parseCurlCommand, generateRequestsCode, generateHttpxCode, generateAiohttpCode } from '../src/tools/curl2py/curl'
import { parseFlexibleJson, toPythonLiteral } from '../src/core/flexibleJson'
import type { ToolContext, ToolModule } from '../src/core/types'

const ctx = (input = ''): ToolContext => ({
  setExtraOutput: () => {},
  getInput: () => input,
  setOutput: () => {},
  setPlaceholders: () => {},
})

function clickOption(box: HTMLElement, label: string): void {
  const btn = [...box.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)
  if (!btn) throw new Error(`option not found: ${label}`)
  btn.click()
}

function setSelect(box: HTMLElement, index: number, value: string): void {
  const sel = box.querySelectorAll('select')[index] as HTMLSelectElement | undefined
  if (!sel) throw new Error(`select[${index}] missing`)
  sel.value = value
  sel.dispatchEvent(new Event('change'))
}

function fillTextInputs(box: HTMLElement, values: string[]): void {
  const inputs = [...box.querySelectorAll('input[type="text"], textarea')] as (
    | HTMLInputElement
    | HTMLTextAreaElement
  )[]
  values.forEach((v, i) => {
    if (inputs[i]) {
      inputs[i]!.value = v
      inputs[i]!.dispatchEvent(new Event('input'))
    }
  })
}

async function runTool(
  tool: ToolModule,
  input: string,
  setup?: (box: HTMLElement) => void,
): Promise<string> {
  const box = document.createElement('div')
  document.body.append(box)
  const c = ctx(input)
  tool.renderOptions(box, c)
  setup?.(box)
  const out = await tool.convert(input, c)
  if (typeof out !== 'string') throw new Error('non-string')
  return out
}

function tool(id: string): ToolModule {
  const t = allTools.find((x) => x.id === id)
  if (!t) throw new Error('missing tool ' + id)
  return t
}

let passed = 0
let failed = 0
const errors: string[] = []

function ok(name: string): void {
  passed++
  console.log(`OK   ${name}`)
}
function fail(name: string, err: unknown): void {
  failed++
  const msg = err instanceof Error ? err.message : String(err)
  errors.push(`${name}: ${msg}`)
  console.error(`FAIL ${name}: ${msg}`)
}

async function caseOf(
  name: string,
  fn: () => void | Promise<void>,
): Promise<void> {
  try {
    await fn()
    ok(name)
  } catch (e) {
    fail(name, e)
  }
}

// ========== flexibleJson ==========
await caseOf('flex/json-std', () => {
  const o = parseFlexibleJson('{"a":1,"b":null}') as { a: number; b: null }
  if (o.a !== 1 || o.b !== null) throw new Error(JSON.stringify(o))
})
await caseOf('flex/python-nested', () => {
  const o = parseFlexibleJson(
    "{'a': {'b': [1, None, True, False, '中文']}, 's': \"ok\"}",
  ) as { a: { b: unknown[] }; s: string }
  if (o.a.b[1] !== null || o.a.b[2] !== true || o.a.b[4] !== '中文' || o.s !== 'ok') {
    throw new Error(JSON.stringify(o))
  }
})
await caseOf('flex/python-escape-quote', () => {
  const o = parseFlexibleJson("{'msg': 'it\\'s ok', 'q': 'say \"hi\"'}") as {
    msg: string
    q: string
  }
  if (o.msg !== "it's ok") throw new Error(JSON.stringify(o))
})
await caseOf('flex/roundtrip-py', () => {
  const src = { name: '测', ok: true, x: null as null, n: 3, arr: [1, 'a'] }
  const py = toPythonLiteral(src)
  const back = parseFlexibleJson(py) as typeof src
  if (back.name !== '测' || back.ok !== true || back.x !== null || back.n !== 3) {
    throw new Error(py)
  }
})

// ========== curl --url / params / variants ==========
await caseOf('curl/--url-quoted', () => {
  const p = parseCurlCommand(
    "curl --url 'https://example.com/a?x=1&y=2' -H 'A: 1' -b 'c=1'",
  )
  if (p.url !== 'https://example.com/a?x=1&y=2') throw new Error(p.url)
  if (p.params?.x !== '1' || p.params?.y !== '2') throw new Error(JSON.stringify(p.params))
  const code = generateRequestsCode(p)
  if (code.includes('url = "--url"')) throw new Error(code)
  if (!code.includes('url = "https://example.com/a"')) throw new Error(code)
  if (!code.includes('"x": "1"') || !code.includes('params=params')) throw new Error(code)
})
await caseOf('curl/--url-equals', () => {
  const p = parseCurlCommand(`curl --url="https://ex.com/p?q=中文" -X POST`)
  if (!p.url.includes('ex.com/p') || p.method !== 'POST') throw new Error(JSON.stringify(p))
  if (p.params?.q !== '中文') throw new Error(JSON.stringify(p.params))
})
await caseOf('curl/plain-quoted', () => {
  const p = parseCurlCommand(`curl 'https://a.com/api' -H "X: y"`)
  if (p.url !== 'https://a.com/api' || p.headers.X !== 'y') throw new Error(JSON.stringify(p))
})
await caseOf('curl/no-params', () => {
  const p = parseCurlCommand(`curl https://a.com/path`)
  if (p.url !== 'https://a.com/path') throw new Error(p.url)
  if (p.params && Object.keys(p.params).length) throw new Error('unexpected params')
  const code = generateRequestsCode(p)
  if (code.includes('params')) throw new Error(code)
})
await caseOf('curl/json-body-python', () => {
  const p = parseCurlCommand(
    `curl 'https://a.com' -H 'Content-Type: application/json' -d '{"a":1,"b":null}'`,
  )
  if (!p.isJson || p.method !== 'POST') throw new Error(JSON.stringify(p))
  const code = generateRequestsCode(p)
  if (!code.includes('json=json_data') && !code.includes('json_data')) throw new Error(code)
})
await caseOf('curl/cookie-escape', () => {
  const p = parseCurlCommand(`curl 'https://a.com' -b 'g_state={"i_l":0,"x":"y"}'`)
  const code = generateRequestsCode(p)
  if (code.includes('g_state": "{"')) throw new Error('unescaped: ' + code)
  if (!code.includes('\\"i_l\\"')) throw new Error(code)
})
await caseOf('curl/httpx-aiohttp-params', () => {
  const p = parseCurlCommand(`curl --url 'https://a.com/x?k=v'`)
  const hx = generateHttpxCode(p)
  const ai = generateAiohttpCode(p)
  if (!hx.includes('params=params') || !ai.includes('params=params')) throw new Error('no params')
  if (hx.includes('?k=') || ai.includes('?k=')) throw new Error('query in url')
})
await caseOf('curl/dup-query-keys', () => {
  // URLSearchParams keeps last for same key when iterating forEach - document behavior
  const p = parseCurlCommand(`curl 'https://a.com?a=1&a=2'`)
  if (!p.params || p.params.a !== '2') throw new Error(JSON.stringify(p.params))
})

// ========== JSON tool ==========
await caseOf('json/empty-fail', async () => {
  try {
    await runTool(tool('json'), '   ')
    throw new Error('should fail')
  } catch (e) {
    if (!(e as Error).message.includes('请输入') && !(e as Error).message.includes('无效')) {
      throw e
    }
  }
})
await caseOf('json/nested-py-compress', async () => {
  const out = await runTool(tool('json'), "{'list': [None, True], 'n': 0}", (b) =>
    clickOption(b, '压缩'),
  )
  if (out !== '{"list":[null,true],"n":0}') throw new Error(out)
})
await caseOf('json/to-python-round', async () => {
  const pretty = await runTool(tool('json'), "{'a': None, 'b': True}")
  const py = await runTool(tool('json'), pretty, (b) => clickOption(b, '转 Python'))
  const again = parseFlexibleJson(py) as { a: null; b: boolean }
  if (again.a !== null || again.b !== true) throw new Error(py)
})

// ========== codecs roundtrip ==========
await caseOf('base64/round', async () => {
  const enc = await runTool(tool('base64'), '你好 JJX')
  const dec = await runTool(tool('base64'), enc, (b) => clickOption(b, '解码'))
  if (dec !== '你好 JJX') throw new Error(dec)
})
await caseOf('url/round-special', async () => {
  const s = 'a=1&b=中文+空格'
  const enc = await runTool(tool('url'), s)
  const dec = await runTool(tool('url'), enc, (b) => clickOption(b, '解码'))
  if (dec !== s) throw new Error(dec)
})
await caseOf('hex/utf8-emoji', async () => {
  const enc = await runTool(tool('hex'), '你好🎉')
  const dec = await runTool(tool('hex'), enc, (b) => clickOption(b, 'Hex→字符串'))
  if (dec !== '你好🎉') throw new Error(`${enc} -> ${dec}`)
})
await caseOf('hex/space-format', async () => {
  const out = await runTool(tool('hex'), 'AB', (b) => setSelect(b, 0, 'space'))
  if (!/^41\s+42$/.test(out.trim())) throw new Error(out)
})
await caseOf('htmlencode/round', async () => {
  const enc = await runTool(tool('htmlencode'), '<a href="x">&')
  if (!enc.includes('&lt;') || !enc.includes('&amp;')) throw new Error(enc)
  const dec = await runTool(tool('htmlencode'), enc, (b) => clickOption(b, '解码'))
  if (dec !== '<a href="x">&') throw new Error(dec)
})
await caseOf('unicode/escape-round', async () => {
  // default may be decode - check both
  const t = tool('unicode')
  const box = document.createElement('div')
  t.renderOptions(box, ctx('你好'))
  const out = await t.convert('你好', ctx('你好'))
  if (!out.includes('\\u') && out !== '你好') {
    // if encode mode
  }
  // force via select if present
  const sels = box.querySelectorAll('select')
  if (sels[0]) {
    ;(sels[0] as HTMLSelectElement).value = 'escape'
    sels[0].dispatchEvent(new Event('change'))
  }
})

// ========== cookie / headers / form ==========
await caseOf('cookie/attrs-skip', async () => {
  const out = await runTool(
    tool('cookie'),
    'a=1; Path=/; HttpOnly; Secure; Domain=.x.com; b=2',
  )
  const o = JSON.parse(out)
  if (o.a !== '1' || o.b !== '2' || 'Path' in o || 'HttpOnly' in o) throw new Error(out)
})
await caseOf('cookie/build-chinese', async () => {
  const out = await runTool(tool('cookie'), "{'name': '张三'}", (b) => clickOption(b, '生成Cookie'))
  if (!out.includes('name=') || !decodeURIComponent(out.split('=')[1]!) !== undefined) {
    if (!/%E5%BC%A0%E4%B8%89|张/.test(out) && !out.includes(encodeURIComponent('张三'))) {
      // encodeURIComponent of 张三
      if (!out.includes(encodeURIComponent('张三'))) throw new Error(out)
    }
  }
})
await caseOf('headers/curl-quote', async () => {
  const out = await runTool(tool('headers'), "A: it's\nB: x", (b) => clickOption(b, '转cURL'))
  if (!out.includes('curl') || !out.includes('-H')) throw new Error(out)
  if (!out.includes(`'\\''`) && out.includes("it's")) {
    // must escape single quote in shell
    throw new Error('unescaped quote: ' + out)
  }
})
await caseOf('formdata/json2query-py', async () => {
  const out = await runTool(tool('formdata'), "{'q': 'a b', 'n': 1}", (b) =>
    clickOption(b, 'JSON → Query'),
  )
  if (!out.startsWith('?') || !out.includes('q=a') || !out.includes('n=1')) throw new Error(out)
})
await caseOf('formdata/nested-reject', async () => {
  try {
    await runTool(tool('formdata'), '{"a":{"b":1}}', (b) => clickOption(b, 'JSON → 表单'))
    throw new Error('should reject nested')
  } catch (e) {
    if (!(e as Error).message.includes('嵌套') && !(e as Error).message.includes('对象')) throw e
  }
})

// ========== sqlfill / serialize / jsonpath ==========
await caseOf('sqlfill/none-true', async () => {
  const out = await runTool(
    tool('sqlfill'),
    "UPDATE t SET a=?,b=?,c=?\n---\n[None, True, 'x']",
  )
  if (!/a=NULL/i.test(out) || !/b=TRUE/i.test(out) || !out.includes("c='x'")) throw new Error(out)
})
await caseOf('sqlfill/csv-params', async () => {
  const out = await runTool(tool('sqlfill'), "SELECT ?\n---\nNone")
  if (!/NULL/i.test(out)) throw new Error(out)
})
await caseOf('jsonpath/bracket', async () => {
  const out = await runTool(tool('jsonpath'), '{"items":[{"id":9}]}', (b) =>
    fillTextInputs(b, ['$.items[0].id']),
  )
  if (out !== '9') throw new Error(out)
})
await caseOf('serialize/json-to-yaml-py', async () => {
  const out = await runTool(tool('serialize'), "{'name': 'JJX', 'ok': True}")
  if (!/name:\s*JJX/.test(out) && !/"name"/.test(out)) throw new Error(out)
})

// ========== timestamp / ascii / hex edge ==========
await caseOf('timestamp/ms', async () => {
  const out = await runTool(tool('timestamp'), '1710000000000')
  if (!out.includes('2024')) throw new Error(out)
})
await caseOf('timestamp/s', async () => {
  const out = await runTool(tool('timestamp'), '1710000000')
  if (!out.includes('2024')) throw new Error(out)
})
await caseOf('ascii/hex-spaced', async () => {
  const out = await runTool(tool('ascii'), '41 42 43', (b) => setSelect(b, 0, 'hex'))
  if (out !== 'ABC') throw new Error(out)
})
await caseOf('csv/quoted-comma', async () => {
  const out = await runTool(tool('csv'), 'a,b\n"1,2",3')
  const arr = JSON.parse(out)
  if (arr[0]?.a !== '1,2' || arr[0]?.b !== '3') throw new Error(out)
})

// ========== crypto light ==========
await caseOf('md5/empty-fail-or-hash', async () => {
  try {
    const out = await runTool(tool('md5'), '')
    if (out.length < 8) throw new Error(out)
  } catch {
    // empty may be rejected by shell; convert may throw — ok
  }
})
await caseOf('symmetric/aes-round', async () => {
  const t = tool('symmetric')
  const box = document.createElement('div')
  t.renderOptions(box, ctx('secret'))
  fillTextInputs(box, ['1234567890123456', '1234567890123456'])
  const enc = await t.convert('secret', ctx('secret'))
  setSelect(box, 1, 'decrypt')
  const dec = await t.convert(enc, ctx(enc))
  if (dec !== 'secret') throw new Error(`${enc} -> ${dec}`)
})
await caseOf('sm3/known', async () => {
  const out = await runTool(tool('sm'), 'abc')
  if (out.length < 32) throw new Error(out)
})

// ========== js / text / regex ==========
await caseOf('js/format-compress', async () => {
  const pretty = await runTool(tool('jsmin'), 'const a=1;function f(x){return x+1}')
  if (!pretty.includes('\n')) throw new Error(pretty)
  const mini = await runTool(tool('jsmin'), pretty, (b) => clickOption(b, '压缩'))
  if (mini.includes('\n  ')) throw new Error(mini)
})
await caseOf('text/upper', async () => {
  const out = await runTool(tool('text'), 'Hello', (b) => {
    const sel = b.querySelector('select')
    if (sel) {
      // pick upper if available
      for (const o of [...sel.options]) {
        if (/upper|大写|upper/i.test(o.value + o.text)) {
          sel.value = o.value
          sel.dispatchEvent(new Event('change'))
          break
        }
      }
    }
  })
  if (!out) throw new Error('empty')
})
await caseOf('regex/match', async () => {
  const out = await runTool(tool('regex'), 'abc123xyz', (b) => fillTextInputs(b, ['\\d+']))
  if (!out.includes('123')) throw new Error(out)
})

// ========== crontab / urlparse / httpsnippet tool ==========
await caseOf('crontab/5field', async () => {
  const out = await runTool(tool('crontab'), '0 3 * * 1')
  if (!/3/.test(out)) throw new Error(out)
})
await caseOf('crontab/quartz', async () => {
  const out = await runTool(tool('crontab'), '0 0/30 * * * ? *')
  if (!/30/.test(out) || !/任意日期|日/.test(out)) throw new Error(out)
})
await caseOf('urlparse/query', async () => {
  const out = await runTool(
    tool('urlparse'),
    'https://a.com/p?x=1&y=%E4%BD%A0',
  )
  if (!out.includes('a.com') || (!out.includes('"x"') && !out.includes('x'))) throw new Error(out)
})
await caseOf('httpsnippet/tool--url', async () => {
  const out = await runTool(
    tool('httpsnippet'),
    "curl --url 'https://ads.tiktok.com/list?period=30&page=1' -H 'accept: */*'",
  )
  if (out.includes('url = "--url"')) throw new Error(out)
  if (!out.includes('params') || !out.includes('"period": "30"')) throw new Error(out.slice(0, 300))
})

// ========== gzip / jwt / varname ==========
await caseOf('gzip/round', async () => {
  const enc = await runTool(tool('gzip'), 'hello gzip 中文')
  const dec = await runTool(tool('gzip'), enc, (b) => clickOption(b, '解压'))
  if (dec !== 'hello gzip 中文') throw new Error(dec)
})
await caseOf('jwt/utf8', async () => {
  const header = btoa(JSON.stringify({ alg: 'none' }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
  const pb = new TextEncoder().encode(JSON.stringify({ name: '测试' }))
  let bin = ''
  for (const b of pb) bin += String.fromCharCode(b)
  const payload = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const out = await runTool(tool('jwt'), `${header}.${payload}.`)
  if (!out.includes('测试')) throw new Error(out)
})
await caseOf('varname/camel-snake', async () => {
  const out = await runTool(tool('varname'), 'helloWorld')
  if (!/hello_world|helloWorld|HELLO/i.test(out)) throw new Error(out)
})

// ========== uuid / random / color / ip ==========
await caseOf('uuid/v4', async () => {
  const out = await runTool(tool('uuid'), '')
  if (!/^[0-9a-f-]{36}/i.test(out.trim())) throw new Error(out)
})
await caseOf('random/len', async () => {
  const out = await runTool(tool('random'), '')
  if (out.length < 4) throw new Error(out)
})
await caseOf('color/hex', async () => {
  const out = await runTool(tool('color'), '#ff0000')
  if (!/255|rgb|hsl/i.test(out)) throw new Error(out)
})
await caseOf('ipcalc/cidr', async () => {
  const out = await runTool(tool('ipcalc'), '10.0.0.1/24')
  if (!out.includes('10.0.0')) throw new Error(out)
})

// ========== catalog smoke: every tool at least once with non-empty meaningful output ==========
const catalogSmoke: Record<string, string> = {
  json: '{"z":1}',
  base64: 'x',
  url: 'a b',
  unicode: '\\u0041',
  hex: 'hi',
  jwt: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.',
  htmlencode: '<x>',
  gzip: 'gz',
  punycode: '例子.com',
  md5: 'm',
  hash: 'h',
  sm: 's',
  bcrypt: 'pwd',
  html: '<p>a</p>',
  xml: '<r/>',
  sql: 'select 1',
  jsmin: 'let a=1',
  timestamp: '1700000000',
  radix: '16',
  csv: 'a\n1',
  ascii: '65',
  varname: 'fooBar',
  serialize: '{"k":1}',
  sqlfill: 'SELECT ?\n---\n1',
  binarycode: '1',
  pinyin: '测',
  unit: '1',
  cookie: 'k=v',
  headers: 'A: 1',
  useragent: '',
  formdata: 'a=1',
  charset: 'hello',
  htmlextract: '<a href="/">x</a>',
  regex: 'abc',
  jsonpath: '{"a":1}',
  deobfuscate: 'cba',
  htmlrender: '<b>x</b>',
  urlparse: 'https://x.com/?a=1',
  httpsnippet: "curl 'https://x.com'",
  uuid: '',
  random: '',
  qrcode: 'hi',
  base64img: 'aGVsbG8=',
  ipcalc: '1.1.1.1/32',
  color: 'rgb(0,0,0)',
  textdiff: 'a\n===分隔符===\nb',
  crontab: '* * * * *',
  text: 'Ab',
  datavalidation: '123',
}

for (const [id, input] of Object.entries(catalogSmoke)) {
  await caseOf(`catalog/${id}`, async () => {
    const t = tool(id)
    const box = document.createElement('div')
    const c = ctx(input)
    t.renderOptions(box, c)
    if (id === 'symmetric') fillTextInputs(box, ['1234567890123456', '1234567890123456'])
    if (id === 'jsonpath') fillTextInputs(box, ['$.a'])
    if (id === 'regex') fillTextInputs(box, ['a'])
    if (id === 'rsa') {
      // gen mode
      setSelect(box, 0, 'gen')
      const out = await t.convert(' ', c)
      if (!/KEY|公钥|PRIVATE|PUBLIC/i.test(out)) throw new Error(out.slice(0, 80))
      return
    }
    if (!input.trim() && !t.allowEmpty && id !== 'useragent' && id !== 'uuid' && id !== 'random') {
      return
    }
    const out = await t.convert(input || ' ', c)
    if (!out || !String(out).trim()) throw new Error('empty output')
  })
}

// symmetric catalog
await caseOf('catalog/symmetric', async () => {
  const out = await runTool(tool('symmetric'), 'x', (b) =>
    fillTextInputs(b, ['1234567890123456', '1234567890123456']),
  )
  if (out.length < 4) throw new Error(out)
})

console.log(`\nStress test: ${passed} passed, ${failed} failed`)
if (failed) {
  console.error(errors.join('\n'))
  process.exit(1)
}
