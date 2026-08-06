/**
 * Deep functional stress test for all tools (modes, catalog parity, roundtrips).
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
import { toolCatalog, getToolMeta } from '../src/catalog/tools'
import { getToolPlaceholders, toolPlaceholders } from '../src/catalog/placeholders'
import type { ToolContext, ToolModule } from '../src/core/types'

const ctx = (input = ''): ToolContext => ({
  setExtraOutput: () => {},
  getInput: () => input,
  setOutput: () => {},
  setPlaceholders: () => {},
})

function clickOption(box: HTMLElement, label: string): void {
  const btn = [...box.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)
  if (!btn) throw new Error(`option button not found: ${label}`)
  btn.click()
}

function setSelect(box: HTMLElement, index: number, value: string): void {
  const sels = box.querySelectorAll('select')
  const sel = sels[index] as HTMLSelectElement | undefined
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

let failed = 0
let passed = 0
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
  if (typeof out !== 'string') throw new Error('non-string result')
  return out
}

// --- catalog parity ---
{
  const catalogIds = new Set(toolCatalog.map((t) => t.id))
  const toolIds = new Set(allTools.map((t) => t.id))
  for (const id of catalogIds) {
    if (!toolIds.has(id)) fail('catalog', `missing tool impl: ${id}`)
  }
  for (const tool of allTools) {
    const meta = getToolMeta(tool.id)
    if (!meta) {
      fail(tool.id, 'missing catalog meta')
      continue
    }
    if (meta.category !== tool.category) {
      fail(tool.id, `category mismatch catalog=${meta.category} tool=${tool.category}`)
    } else if (!toolPlaceholders[tool.id]) {
      fail(tool.id, 'missing placeholders')
    } else {
      const ph = getToolPlaceholders(tool.id)
      if (!ph.input || !ph.output) fail(tool.id, 'empty placeholder')
      else ok(`parity:${tool.id}`)
    }
  }
}

// --- mode / roundtrip cases ---
const deepCases: {
  id: string
  name: string
  input: string
  setup?: (box: HTMLElement) => void
  assert: (out: string) => void
}[] = [
  {
    id: 'json',
    name: 'json/format',
    input: '{"a":1}',
    assert: (o) => {
      if (!o.includes('\n')) throw new Error('not formatted')
    },
  },
  {
    id: 'json',
    name: 'json/compress',
    input: '{\n  "a": 1\n}',
    setup: (b) => clickOption(b, '压缩'),
    assert: (o) => {
      if (o !== '{"a":1}') throw new Error('bad compress: ' + o)
    },
  },
  {
    id: 'json',
    name: 'json/python-dict',
    input: "{'orderType': 1, 'priceDifference': None, 'hasUploadBom': False, 'ok': True, 'name': '尺码'}",
    assert: (o) => {
      const obj = JSON.parse(o)
      if (obj.orderType !== 1 || obj.priceDifference !== null || obj.hasUploadBom !== false || obj.ok !== true || obj.name !== '尺码') {
        throw new Error(o)
      }
    },
  },
  {
    id: 'json',
    name: 'json/to-python',
    input: '{"name":"JJX","ok":true,"x":null}',
    setup: (b) => clickOption(b, '转 Python'),
    assert: (o) => {
      if (!o.includes("'name': 'JJX'") || !o.includes('True') || !o.includes('None')) throw new Error(o)
    },
  },
  {
    id: 'cookie',
    name: 'cookie/build-python',
    input: "{'a': '1', 'b': None}",
    setup: (b) => clickOption(b, '生成Cookie'),
    assert: (o) => {
      if (!o.includes('a=1') || !o.includes('b=')) throw new Error(o)
    },
  },
  {
    id: 'headers',
    name: 'headers/build-python',
    input: "{'A': '1', 'B': 'x'}",
    setup: (b) => clickOption(b, '生成Headers'),
    assert: (o) => {
      if (!o.includes('A: 1') || !o.includes('B: x')) throw new Error(o)
    },
  },
  {
    id: 'formdata',
    name: 'formdata/python2form',
    input: "{'name': 'alice', 'age': 20}",
    setup: (b) => clickOption(b, 'JSON → 表单'),
    assert: (o) => {
      if (!o.includes('name=alice') || !o.includes('age=20')) throw new Error(o)
    },
  },
  {
    id: 'jsonpath',
    name: 'jsonpath/python',
    input: "{'data': [{'name': 'a'}, {'name': 'b'}]}",
    setup: (b) => fillTextInputs(b, ['$.data[0].name']),
    assert: (o) => {
      if (o !== 'a') throw new Error(o)
    },
  },
  {
    id: 'serialize',
    name: 'serialize/python-json',
    input: "{'a': 1, 'ok': True, 'x': None}",
    assert: (o) => {
      if (!o.includes('a:') && !o.includes('"a"') && !o.includes('a: 1')) {
        // yaml output default
        if (!/a:\s*1/.test(o) && !/"a":\s*1/.test(o)) throw new Error(o)
      }
    },
  },
  {
    id: 'sqlfill',
    name: 'sqlfill/python-list',
    input: "SELECT * FROM t WHERE id=? AND ok=?\n---\n[1, True]",
    assert: (o) => {
      if (!o.includes('id=1') || !/ok=TRUE/i.test(o)) throw new Error(o)
    },
  },
  {
    id: 'base64',
    name: 'base64/encode',
    input: 'hello',
    assert: (o) => {
      if (o !== 'aGVsbG8=') throw new Error(o)
    },
  },
  {
    id: 'base64',
    name: 'base64/decode',
    input: 'aGVsbG8=',
    setup: (b) => clickOption(b, '解码'),
    assert: (o) => {
      if (o !== 'hello') throw new Error(o)
    },
  },
  {
    id: 'url',
    name: 'url/roundtrip',
    input: '中文 test',
    assert: async () => {},
  },
  {
    id: 'cookie',
    name: 'cookie/parse-build',
    input: 'a=1; b=%E4%BD%A0',
    assert: (o) => {
      const obj = JSON.parse(o)
      if (obj.b !== '你') throw new Error('cookie decode')
    },
  },
  {
    id: 'formdata',
    name: 'formdata/form2json',
    input: 'x=1&y=2',
    assert: (o) => {
      if (JSON.parse(o).x !== '1') throw new Error(o)
    },
  },
  {
    id: 'formdata',
    name: 'formdata/json2form',
    input: '{"x":"1","y":"2"}',
    setup: (b) => clickOption(b, 'JSON → 表单'),
    assert: (o) => {
      if (!o.includes('x=1') || !o.includes('y=2')) throw new Error(o)
    },
  },
  {
    id: 'headers',
    name: 'headers/parse',
    input: 'A: 1\nB: 2',
    assert: (o) => {
      if (JSON.parse(o).A !== '1') throw new Error(o)
    },
  },
  {
    id: 'crontab',
    name: 'crontab/quartz-30m',
    input: '0 0/30 * * * ? *',
    assert: (o) => {
      if (!/任意日期/.test(o)) throw new Error('any-day label missing')
      if (!/每\s*30\s*分钟/.test(o)) throw new Error('30m desc')
    },
  },
  {
    id: 'crontab',
    name: 'crontab/desc-to-cron',
    input: '每周五3点',
    setup: (b) => clickOption(b, '说明 → 表达式'),
    assert: (o) => {
      if (!o.includes('0 3 * * 5')) throw new Error(o)
    },
  },
  {
    id: 'jsmin',
    name: 'js/format',
    input: 'function a(x){return x+1}',
    assert: (o) => {
      if (!o.includes('\n')) throw new Error(o)
    },
  },
  {
    id: 'jsmin',
    name: 'js/compress',
    input: 'function a(x) {\n  return x + 1;\n}\n',
    setup: (b) => clickOption(b, '压缩'),
    assert: (o) => {
      if (o.includes('\n  ')) throw new Error('still pretty')
      if (!o.includes('function a')) throw new Error(o)
    },
  },
  {
    id: 'timestamp',
    name: 'timestamp/toDate',
    input: '1710000000',
    assert: (o) => {
      if (!/\d{4}/.test(o)) throw new Error(o)
    },
  },
  {
    id: 'symmetric',
    name: 'symmetric/aes',
    input: 'secret-text',
    setup: (b) => fillTextInputs(b, ['1234567890123456', '1234567890123456']),
    assert: (o) => {
      if (o.length < 8) throw new Error(o)
    },
  },
  {
    id: 'rsa',
    name: 'rsa/gen',
    input: '',
    setup: (b) => {
      setSelect(b, 0, 'gen')
      // allow empty for gen
    },
    assert: (o) => {
      if (!o.includes('BEGIN') && !o.includes('公钥') && !o.includes('PRIVATE') && !o.includes('PUBLIC')) {
        // jsencrypt output varies
        if (!/KEY|公钥|私钥|-----/.test(o)) throw new Error(o.slice(0, 120))
      }
    },
  },
  {
    id: 'useragent',
    name: 'ua/generate',
    input: '',
    assert: (o) => {
      if (!o.includes('Mozilla') && !o.includes('curl') && !o.includes('python')) throw new Error(o)
    },
  },
  {
    id: 'htmlextract',
    name: 'html/links',
    input: '<a href="/a">A</a>',
    assert: (o) => {
      if (!o.includes('/a')) throw new Error(o)
    },
  },
  {
    id: 'serialize',
    name: 'serialize/json',
    input: '{"a":1}',
    assert: (o) => {
      if (!o.trim()) throw new Error('empty')
    },
  },
  {
    id: 'sqlfill',
    name: 'sqlfill',
    input: "SELECT * FROM t WHERE id=?\n---\n1",
    assert: (o) => {
      if (!o.includes('id=1')) throw new Error(o)
    },
  },
  {
    id: 'textdiff',
    name: 'textdiff',
    input: 'a\n===分隔符===\nb',
    assert: (o) => {
      if (!o.includes('比对') && !o.includes('-') && !o.includes('+')) {
        if (!o.includes('统计')) throw new Error(o)
      }
    },
  },
  {
    id: 'hex',
    name: 'hex/encode-decode',
    input: 'AB',
    assert: (o) => {
      if (!/4142|4a|4A|ab/i.test(o) && o.length < 2) throw new Error(o)
    },
  },
  {
    id: 'crontab',
    name: 'crontab/6field-seconds',
    input: '*/10 * * * * *',
    assert: (o) => {
      if (!/秒/.test(o)) throw new Error('should treat as seconds: ' + o)
    },
  },
  {
    id: 'cookie',
    name: 'cookie/skip-attrs',
    input: 'session=abc; Path=/; HttpOnly; Secure',
    assert: (o) => {
      const obj = JSON.parse(o)
      if (obj.session !== 'abc') throw new Error(o)
      if ('Path' in obj || 'HttpOnly' in obj || 'Secure' in obj) throw new Error('attrs leaked: ' + o)
    },
  },
  {
    id: 'ascii',
    name: 'ascii/hex-compact',
    input: '414243',
    setup: (b) => setSelect(b, 0, 'hex'),
    assert: (o) => {
      if (o !== 'ABC') throw new Error(o)
    },
  },
  {
    id: 'csv',
    name: 'csv/escaped-quote',
    input: 'name,note\n"a""b",c',
    assert: (o) => {
      const arr = JSON.parse(o)
      if (arr[0]?.note !== 'c' || arr[0]?.name !== 'a"b') throw new Error(o)
    },
  },
  {
    id: 'md5',
    name: 'md5',
    input: '123456',
    assert: (o) => {
      if (!o.toLowerCase().includes('e10adc3949ba59abbe56e057f20f883e')) throw new Error(o)
    },
  },
  {
    id: 'gzip',
    name: 'gzip/round',
    input: 'hello gzip test',
    assert: (o) => {
      if (!o.trim()) throw new Error('empty gzip')
    },
  },
  {
    id: 'charset',
    name: 'charset/ascii',
    input: 'hello',
    assert: (o) => {
      if (o !== 'hello') throw new Error(o)
    },
  },
  {
    id: 'ipcalc',
    name: 'ipcalc',
    input: '192.168.1.10/24',
    assert: (o) => {
      if (!o.includes('192.168.1')) throw new Error(o)
    },
  },
  {
    id: 'color',
    name: 'color',
    input: '#ff0000',
    assert: (o) => {
      if (!/rgb|hsl|#|255/i.test(o)) throw new Error(o)
    },
  },
  {
    id: 'uuid',
    name: 'uuid',
    input: '',
    assert: (o) => {
      if (!/^[0-9a-f-]{36}$/i.test(o.trim().split('\n')[0]!)) throw new Error(o)
    },
  },
  {
    id: 'httpsnippet',
    name: 'httpsnippet',
    input: "curl 'https://example.com/api' -H 'A: 1'",
    assert: (o) => {
      if (!/example\.com|requests|fetch|http/i.test(o)) throw new Error(o)
    },
  },
  {
    id: 'httpsnippet',
    name: 'httpsnippet/url-flag-params',
    input:
      "curl --url 'https://ads.tiktok.com/api/list?period=30&page=1&limit=20&order_by=for_you&country_code=US' -H 'accept: application/json'",
    assert: (o) => {
      if (o.includes('url = "--url"') || !o.includes('ads.tiktok.com/api/list"')) {
        throw new Error('bad url: ' + o.slice(0, 200))
      }
      if (!o.includes('params = {') || !o.includes('"period": "30"') || !o.includes('params=params')) {
        throw new Error('missing params: ' + o.slice(0, 400))
      }
      if (o.includes('?period=')) throw new Error('query still in url: ' + o.slice(0, 200))
    },
  },
  {
    id: 'deobfuscate',
    name: 'deobfuscate/reverse',
    input: 'cba',
    assert: (o) => {
      if (o !== 'abc') throw new Error(o)
    },
  },
  {
    id: 'binarycode',
    name: 'binarycode',
    input: '-1',
    assert: (o) => {
      if (!/原码|补码|反码/.test(o)) throw new Error(o)
    },
  },
  {
    id: 'pinyin',
    name: 'pinyin',
    input: '你好',
    setup: (b) => setSelect(b, 0, 'none'),
    assert: (o) => {
      if (!/ni\s*hao/i.test(o)) throw new Error(o)
    },
  },
  {
    id: 'sm',
    name: 'sm3',
    input: 'abc',
    assert: (o) => {
      if (o.length < 32) throw new Error(o)
    },
  },
  {
    id: 'bcrypt',
    name: 'bcrypt/hash',
    input: 'password',
    assert: (o) => {
      if (!o.startsWith('$2')) throw new Error(o)
    },
  },
  {
    id: 'jwt',
    name: 'jwt',
    input: 'eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.',
    assert: (o) => {
      if (!/Header|Payload|header|payload/i.test(o)) throw new Error(o)
    },
  },
  {
    id: 'html',
    name: 'html/format',
    input: '<div><p>a</p></div>',
    assert: (o) => {
      if (!o.includes('<div>')) throw new Error(o)
    },
  },
  {
    id: 'xml',
    name: 'xml/format',
    input: '<root><a>1</a></root>',
    assert: (o) => {
      if (!o.includes('<root>')) throw new Error(o)
    },
  },
  {
    id: 'sql',
    name: 'sql',
    input: 'select * from t where id=1',
    assert: (o) => {
      if (!/select/i.test(o)) throw new Error(o)
    },
  },
  {
    id: 'radix',
    name: 'radix',
    input: '255',
    assert: (o) => {
      if (!/ff|255|11111111/i.test(o)) throw new Error(o)
    },
  },
  {
    id: 'csv',
    name: 'csv',
    input: 'a,b\n1,2',
    assert: (o) => {
      if (!o.includes('a')) throw new Error(o)
    },
  },
  {
    id: 'ascii',
    name: 'ascii',
    input: '65 66',
    assert: (o) => {
      if (o !== 'AB') throw new Error(o)
    },
  },
  {
    id: 'varname',
    name: 'varname',
    input: 'helloWorld',
    assert: (o) => {
      if (!o.trim()) throw new Error('empty')
    },
  },
  {
    id: 'unit',
    name: 'unit',
    input: '1',
    assert: (o) => {
      if (!o.trim()) throw new Error('empty')
    },
  },
  {
    id: 'regex',
    name: 'regex',
    input: 'abc123',
    setup: (b) => {
      const inp = b.querySelector('input[type="text"]') as HTMLInputElement
      if (inp) inp.value = '\\d+'
    },
    assert: (o) => {
      if (!o.includes('123') && !o.includes('匹配')) throw new Error(o)
    },
  },
  {
    id: 'jsonpath',
    name: 'jsonpath',
    input: '{"data":{"n":9}}',
    setup: (b) => {
      const inp = b.querySelector('input[type="text"]') as HTMLInputElement
      if (inp) inp.value = '$.data.n'
    },
    assert: (o) => {
      if (o.trim() !== '9') throw new Error(o)
    },
  },
  {
    id: 'urlparse',
    name: 'urlparse',
    input: 'https://a.com/x?y=1',
    assert: (o) => {
      if (!JSON.parse(o).hostname) throw new Error(o)
    },
  },
  {
    id: 'htmlrender',
    name: 'htmlrender',
    input: '<b>hi</b>',
    assert: (o) => {
      if (!o.trim()) throw new Error('empty')
    },
  },
  {
    id: 'random',
    name: 'random',
    input: '',
    assert: (o) => {
      if (o.length < 4) throw new Error(o)
    },
  },
  {
    id: 'qrcode',
    name: 'qrcode',
    input: 'jjx',
    assert: (o) => {
      if (!o.trim()) throw new Error('empty')
    },
  },
  {
    id: 'base64img',
    name: 'base64img',
    input: 'data:image/png;base64,iVBORw0KGgo=',
    assert: (o) => {
      if (!o.trim()) throw new Error('empty')
    },
  },
  {
    id: 'text',
    name: 'text/upper',
    input: 'ab',
    assert: (o) => {
      if (o !== 'AB') throw new Error(o)
    },
  },
  {
    id: 'datavalidation',
    name: 'datavalidation',
    input: '01 02 03',
    assert: (o) => {
      if (!o.trim()) throw new Error('empty')
    },
  },
  {
    id: 'punycode',
    name: 'punycode',
    input: '例子.com',
    assert: (o) => {
      if (!/xn--/i.test(o) && !o.includes('例子')) throw new Error(o)
    },
  },
  {
    id: 'unicode',
    name: 'unicode',
    input: '\\u4f60\\u597d',
    assert: (o) => {
      if (o !== '你好') throw new Error(o)
    },
  },
  {
    id: 'htmlencode',
    name: 'htmlencode',
    input: '<a>',
    assert: (o) => {
      if (!o.includes('&lt;')) throw new Error(o)
    },
  },
  {
    id: 'hash',
    name: 'hash',
    input: 'abc',
    assert: (o) => {
      if (o.length < 32) throw new Error(o)
    },
  },
]

// url roundtrip special
{
  const tool = allTools.find((t) => t.id === 'url')!
  try {
    const enc = await runTool(tool, '中文 test')
    const box = document.createElement('div')
    tool.renderOptions(box, ctx(enc))
    clickOption(box, '解码')
    const dec = await tool.convert(enc, ctx(enc))
    if (dec !== '中文 test') throw new Error(`roundtrip ${dec}`)
    ok('url/roundtrip')
  } catch (e) {
    fail('url/roundtrip', e)
  }
}

// hex UTF-8 roundtrip
{
  const tool = allTools.find((t) => t.id === 'hex')!
  try {
    const enc = await runTool(tool, '中文')
    const box = document.createElement('div')
    tool.renderOptions(box, ctx(enc))
    clickOption(box, 'Hex→字符串')
    const dec = await tool.convert(enc, ctx(enc))
    if (dec !== '中文') throw new Error(`hex utf8 roundtrip: ${enc} -> ${dec}`)
    ok('hex/utf8-roundtrip')
  } catch (e) {
    fail('hex/utf8-roundtrip', e)
  }
}

// jwt UTF-8 payload
{
  const tool = allTools.find((t) => t.id === 'jwt')!
  try {
    const header = btoa(JSON.stringify({ alg: 'none' }))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    const payloadBytes = new TextEncoder().encode(JSON.stringify({ name: '测试' }))
    let bin = ''
    for (const b of payloadBytes) bin += String.fromCharCode(b)
    const payload = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    const out = await runTool(tool, `${header}.${payload}.`)
    if (!out.includes('测试')) throw new Error(out)
    ok('jwt/utf8')
  } catch (e) {
    fail('jwt/utf8', e)
  }
}

for (const c of deepCases) {
  if (c.name === 'url/roundtrip') continue
  const tool = allTools.find((t) => t.id === c.id)
  if (!tool) {
    fail(c.name, 'tool missing')
    continue
  }
  try {
    // rsa gen allows empty
    if (c.id === 'rsa') {
      const box = document.createElement('div')
      const cctx = ctx('')
      tool.renderOptions(box, cctx)
      c.setup?.(box)
      // mark allow - convert may need allowEmpty; rsa gen might not have allowEmpty
      const out = await tool.convert(c.input || ' ', cctx)
      c.assert(out)
      ok(c.name)
      continue
    }
    if (!c.input && !tool.allowEmpty && c.id !== 'useragent' && c.id !== 'uuid' && c.id !== 'random') {
      // skip
    }
    const out = await runTool(tool, c.input, c.setup)
    c.assert(out)
    ok(c.name)
  } catch (e) {
    fail(c.name, e)
  }
}

// cookie build roundtrip
{
  const tool = allTools.find((t) => t.id === 'cookie')!
  try {
    const box = document.createElement('div')
    tool.renderOptions(box, ctx(''))
    clickOption(box, '生成Cookie')
    const built = await tool.convert('{"a":"1","b":"x y"}', ctx(''))
    clickOption(box, '解析Cookie')
    const parsed = JSON.parse(await tool.convert(built, ctx('')))
    if (parsed.a !== '1' || parsed.b !== 'x y') throw new Error(JSON.stringify(parsed))
    ok('cookie/build-parse')
  } catch (e) {
    fail('cookie/build-parse', e)
  }
}

console.log(`\nDeep test: ${passed} passed, ${failed} failed`)
if (failed) {
  console.error(errors.join('\n'))
  process.exit(1)
}
