/** 各工具（含子模式）输入/输出示例 placeholder */

export interface ToolPlaceholders {
  input: string
  output: string
}

const DEFAULT: ToolPlaceholders = {
  input: '在此粘贴或输入内容',
  output: '结果会出现在这里',
}

/** 单模式，或 mode → 示例 的映射 */
export type ToolPlaceholderConfig = ToolPlaceholders | Record<string, ToolPlaceholders>

export const toolPlaceholders: Record<string, ToolPlaceholderConfig> = {
  json: {
    format: {
      input: '示例：{\'name\': \'JJX\', \'ok\': True, \'x\': None}  或  {"name":"JJX"}',
      output: '示例输出：\n{\n  "name": "JJX",\n  "ok": true,\n  "x": null\n}',
    },
    compress: {
      input: '示例：{\'name\': \'JJX\', \'list\': [1, 2, 3]}',
      output: '示例输出：{"name":"JJX","list":[1,2,3]}',
    },
    toPython: {
      input: '示例：{"name":"JJX","ok":true,"x":null}',
      output: "示例输出：{\n  'name': 'JJX',\n  'ok': True,\n  'x': None\n}",
    },
  },
  base64: {
    encode: {
      input: '示例：Hello JJXtool',
      output: '示例输出：SGVsbG8gSkpYdG9vbA==',
    },
    decode: {
      input: '示例：SGVsbG8gSkpYdG9vbA==',
      output: '示例输出：Hello JJXtool',
    },
  },
  url: {
    encode: {
      input: '示例：https://example.com?q=中文&x=1',
      output: '示例输出：https%3A%2F%2Fexample.com%3Fq%3D%E4%B8%AD%E6%96%87%26x%3D1',
    },
    decode: {
      input: '示例：https%3A%2F%2Fexample.com%3Fq%3D%E4%B8%AD%E6%96%87',
      output: '示例输出：https://example.com?q=中文',
    },
  },
  unicode: {
    toNative: {
      input: '示例：\\u4f60\\u597d\\u4e16\\u754c',
      output: '示例输出：你好世界',
    },
    toUnicode: {
      input: '示例：你好世界',
      output: '示例输出：\\u4f60\\u597d\\u4e16\\u754c',
    },
    decodeURI: {
      input: '示例：%E4%BD%A0%E5%A5%BD',
      output: '示例输出：你好',
    },
  },
  hex: {
    encode: {
      input: '示例：JJX',
      output: '示例输出：4a4a58',
    },
    decode: {
      input: '示例：4a4a58',
      output: '示例输出：JJX',
    },
  },
  jwt: {
    input: '示例：eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMifQ.xxx',
    output: '示例输出：{\n  "header": {...},\n  "payload": {...}\n}',
  },
  htmlencode: {
    encode: {
      input: '示例：<div class="a">A & B</div>',
      output: '示例输出：&lt;div class=&quot;a&quot;&gt;A &amp; B&lt;/div&gt;',
    },
    decode: {
      input: '示例：&lt;div class=&quot;a&quot;&gt;A &amp; B&lt;/div&gt;',
      output: '示例输出：<div class="a">A & B</div>',
    },
  },
  gzip: {
    encode: {
      input: '示例：一段需要 Gzip 压缩的文本',
      output: '示例输出：压缩后的 Base64 字符串',
    },
    decode: {
      input: '示例：H4sIAAAAAAAA/...（Gzip 的 Base64）',
      output: '示例输出：解压后的明文',
    },
  },
  punycode: {
    encode: {
      input: '示例：中文.中国',
      output: '示例输出：xn--fiq228c.xn--fiqs8s',
    },
    decode: {
      input: '示例：xn--fiq228c.xn--fiqs8s',
      output: '示例输出：中文.中国',
    },
  },

  md5: {
    input: '示例：password123',
    output: '示例输出：482c811da5d5b4bc6d497ffa98491e38',
  },
  hash: {
    input: '示例：hello world（算法/密钥在上方选择）',
    output: '示例输出：对应算法的十六进制摘要',
  },
  symmetric: {
    encrypt: {
      input: '示例：待加密明文（密钥/IV 在上方填写）',
      output: '示例输出：Base64 或 Hex 密文',
    },
    decrypt: {
      input: '示例：Base64/Hex 密文（密钥/IV 在上方填写）',
      output: '示例输出：解密后的明文',
    },
  },
  rsa: {
    encrypt: {
      input: '示例：待加密文本（公钥在上方粘贴）',
      output: '示例输出：Base64 密文',
    },
    decrypt: {
      input: '示例：Base64 密文（私钥在上方粘贴）',
      output: '示例输出：解密后的明文',
    },
    gen: {
      input: '无需输入，选择密钥长度后点转换生成密钥对',
      output: '示例输出：公钥 + 私钥 PEM',
    },
  },
  sm: {
    encrypt: {
      input: '示例：待加密明文 / 待哈希文本（按上方 SM 类型）',
      output: '示例输出：密文或 SM3 摘要',
    },
    decrypt: {
      input: '示例：密文（密钥在上方填写）',
      output: '示例输出：解密明文',
    },
    genkey: {
      input: '无需输入，直接点转换生成 SM2 密钥对',
      output: '示例输出：公钥 / 私钥 hex',
    },
  },
  bcrypt: {
    hash: {
      input: '示例：myPassword',
      output: '示例输出：$2a$10$N9qo8uLOickgx2ZMRZoMye...',
    },
    verify: {
      input: '示例：myPassword（hash 在上方选项填写）',
      output: '示例输出：true  或  false',
    },
  },

  html: {
    format: {
      input: '示例：<div><p>hello</p><span>world</span></div>',
      output: '示例输出：缩进美化后的 HTML',
    },
    compress: {
      input: '示例：\n<div>\n  <p>hello</p>\n</div>',
      output: '示例输出：<div><p>hello</p></div>',
    },
  },
  xml: {
    format: {
      input: '示例：<root><item id="1">a</item></root>',
      output: '示例输出：缩进美化后的 XML',
    },
    compress: {
      input: '示例：\n<root>\n  <item id="1">a</item>\n</root>',
      output: '示例输出：<root><item id="1">a</item></root>',
    },
  },
  sql: {
    input: '示例：select id,name from users where id=1 and status=\'ok\'',
    output: '示例输出：格式化后的 SQL',
  },
  jsmin: {
    format: {
      input: '示例：function hello(name){if(name){console.log("hi "+name)}}',
      output: '示例输出：\nfunction hello(name) {\n  if (name) {\n    console.log("hi " + name);\n  }\n}\n',
    },
    compress: {
      input: '示例：\nfunction hello(name) {\n  if (name) {\n    console.log("hi " + name);\n  }\n}\n',
      output: '示例输出：function hello(name){name&&console.log("hi "+name)}',
    },
  },

  timestamp: {
    toDate: {
      input: '示例：1710000000  或  1710000000000',
      output: '示例输出：2024-03-10 00:00:00',
    },
    toTimestamp: {
      input: '示例：2024-03-10 00:00:00',
      output: '示例输出：1710000000',
    },
    now: {
      input: '无需输入，直接点转换获取当前时间',
      output: '示例输出：当前时间戳与日期时间',
    },
  },
  radix: {
    input: '示例：255（在上方选择源进制与目标进制）',
    output: '示例输出：转换后的数值',
  },
  csv: {
    input: '示例：name,age\nAlice,20\nBob,21',
    output: '示例输出：[{"name":"Alice","age":"20"},{"name":"Bob","age":"21"}]',
  },
  ascii: {
    toChar: {
      input: '示例：65 66 67',
      output: '示例输出：ABC',
    },
    toAscii: {
      input: '示例：ABC',
      output: '示例输出：65 66 67',
    },
  },
  varname: {
    input: '示例：user_name  或  userName（在上方选择风格）',
    output: '示例输出：转换后的变量名',
  },
  serialize: {
    input: '示例：{\'a\': 1, \'b\': [True, \'x\']}  或  {"a":1}（上方选源/目标格式）',
    output: '示例输出：转换后的 JSON / YAML / XML',
  },
  sqlfill: {
    input: "示例：SELECT * FROM t WHERE id=? AND ok=?\n---\n[1, True]\n（也可用逗号分隔）",
    output: '示例输出：SELECT * FROM t WHERE id=1 AND ok=TRUE',
  },
  binarycode: {
    fromInt: {
      input: '示例：-5',
      output: '示例输出：原码 / 反码 / 补码',
    },
    describe: {
      input: '示例：11111011',
      output: '示例输出：按补码解释的整数与码制说明',
    },
  },
  pinyin: {
    input: '示例：你好世界',
    output: '示例输出：ni hao shi jie',
  },
  unit: {
    input: '示例：1024（在上方选择单位类别与换算方向）',
    output: '示例输出：换算后的数值',
  },

  cookie: {
    parse: {
      input: '示例：session=abc123; path=/; uid=42',
      output: '示例输出：{\n  "session": "abc123",\n  "uid": "42"\n}',
    },
    build: {
      input: "示例：{'session': 'abc123', 'uid': '42'}  或 JSON 对象",
      output: '示例输出：session=abc123; uid=42',
    },
  },
  headers: {
    parse: {
      input: '示例：Content-Type: application/json\nAuthorization: Bearer xxx',
      output: '示例输出：{\n  "Content-Type": "application/json",\n  ...\n}',
    },
    build: {
      input: "示例：{'Content-Type': 'application/json', 'Authorization': 'Bearer xxx'}",
      output: '示例输出：Content-Type: application/json\nAuthorization: Bearer xxx',
    },
    curl: {
      input: '示例：Content-Type: application/json\nAuthorization: Bearer xxx',
      output: '示例输出：curl \\\n  -H \'Content-Type: application/json\' \\\n  "https://example.com/api"',
    },
  },
  useragent: {
    'chrome-win': {
      input: '无需输入，直接点转换生成 Chrome Windows UA',
      output: '示例输出：Mozilla/5.0 (Windows NT 10.0; Win64; x64) ... Chrome/131.0.0.0 ...',
    },
    'chrome-mac': {
      input: '无需输入，直接点转换生成 Chrome Mac UA',
      output: '示例输出：Mozilla/5.0 (Macintosh; Intel Mac OS X ...) Chrome/...',
    },
    'firefox-win': {
      input: '无需输入，直接点转换生成 Firefox UA',
      output: '示例输出：Mozilla/5.0 ... Firefox/133.0',
    },
    safari: {
      input: '无需输入，直接点转换生成 Safari UA',
      output: '示例输出：Mozilla/5.0 ... Version/18.1 Safari/...',
    },
    'edge-win': {
      input: '无需输入，直接点转换生成 Edge UA',
      output: '示例输出：Mozilla/5.0 ... Edg/131.0.0.0',
    },
    'android-chrome': {
      input: '无需输入，直接点转换生成 Android Chrome UA',
      output: '示例输出：Mozilla/5.0 (Linux; Android 14; ...) Mobile Safari/...',
    },
    'ios-safari': {
      input: '无需输入，直接点转换生成 iOS Safari UA',
      output: '示例输出：Mozilla/5.0 (iPhone; CPU iPhone OS ...) Safari/...',
    },
    wechat: {
      input: '无需输入，直接点转换生成微信 UA',
      output: '示例输出：... MicroMessenger/8.0.x ...',
    },
    curl: {
      input: '无需输入，直接点转换生成 curl UA',
      output: '示例输出：curl/8.11.0',
    },
    python: {
      input: '无需输入，直接点转换生成 requests UA',
      output: '示例输出：python-requests/2.32.3',
    },
    parse: {
      input: '示例：Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ...',
      output: '示例输出：{\n  "browser": "Chrome ...",\n  "os": "Windows 10/11",\n  ...\n}',
    },
  },
  formdata: {
    form2json: {
      input: '示例：name=alice&age=20&tag=a&tag=b',
      output: '示例输出：{\n  "name": "alice",\n  "age": "20",\n  "tag": ["a", "b"]\n}',
    },
    json2form: {
      input: "示例：{'name': 'alice', 'age': 20}  或 JSON 对象",
      output: '示例输出：name=alice&age=20',
    },
    query2json: {
      input: '示例：?name=alice&age=20  或  name=alice&age=20',
      output: '示例输出：{\n  "name": "alice",\n  "age": "20"\n}',
    },
    json2query: {
      input: "示例：{'name': 'alice', 'age': 20}",
      output: '示例输出：?name=alice&age=20',
    },
  },
  charset: {
    'latin1-utf8': {
      input: '示例：å¥½（UTF-8 被当成 Latin-1 的乱码）',
      output: '示例输出：好',
    },
    'latin1-gbk': {
      input: '示例：GBK 字节被当成 Latin-1 后的乱码文本',
      output: '示例输出：修复后的中文',
    },
    'latin1-gb18030': {
      input: '示例：GB18030 被误解码后的乱码文本',
      output: '示例输出：修复后的中文',
    },
    'utf8-latin1': {
      input: '示例：你好（用于预览错误解码效果）',
      output: '示例输出：错误解码后的乱码形态',
    },
  },
  htmlextract: {
    links: {
      input: '示例：<a href="/a">首页</a><a href="https://x.com">外链</a>',
      output: '示例输出：/a\t首页\nhttps://x.com\t外链',
    },
    images: {
      input: '示例：<img src="/logo.png" alt="logo"><img data-src="/a.jpg">',
      output: '示例输出：/logo.png\tlogo\n/a.jpg',
    },
    scripts: {
      input: '示例：<script src="/app.js"></script><script>var a=1</script>',
      output: '示例输出：/app.js\n[inline#2] var a=1',
    },
    forms: {
      input: '示例：<form action="/login" method="post"><input name="user"></form>',
      output: '示例输出：表单 action / method / 字段 JSON',
    },
    meta: {
      input: '示例：<title>页标题</title><meta name="description" content="简介">',
      output: '示例输出：{\n  "title": "页标题",\n  "metas": [...]\n}',
    },
    text: {
      input: '示例：<div>你好 <b>世界</b></div>',
      output: '示例输出：你好 世界',
    },
    selector: {
      input: '示例：完整 HTML（上方填写 CSS，如 a.item）',
      output: '示例输出：选择器匹配到的节点文本/链接',
    },
    summary: {
      input: '示例：粘贴整页 HTML',
      output: '示例输出：链接/图片/脚本/表单数量汇总 JSON',
    },
  },
  regex: {
    input: '示例：待匹配文本（正则在上方填写，如 \\d+）',
    output: '示例输出：匹配到的结果列表',
  },
  jsonpath: {
    input: "示例：{'data': [{'name': 'a'}, {'name': 'b'}]}（表达式在上方填写）",
    output: '示例输出：["a","b"]',
  },
  deobfuscate: {
    reverse: {
      input: '示例：loothXJJ',
      output: '示例输出：JJXtool',
    },
    charcode: {
      input: '示例：72,101,108,108,111  或  String.fromCharCode(72,101,108,108,111)',
      output: '示例输出：Hello',
    },
    atob: {
      input: '示例：SGVsbG8=',
      output: '示例输出：Hello',
    },
    unescape: {
      input: '示例：%48%65%6C%6C%6F',
      output: '示例输出：Hello',
    },
    eval: {
      input: '示例：eval("console.log(1)")',
      output: '示例输出：console.log(1)',
    },
    aaencode: {
      input: '示例：粘贴 AAEncode 混淆代码（含 ﾟωﾟ 等）',
      output: '示例输出：尝试提取的可读片段',
    },
    jjencode: {
      input: '示例：粘贴 JJEncode 混淆代码（含 $=~[] 等）',
      output: '示例输出：识别结果或提示',
    },
  },
  htmlrender: {
    input: '示例：<h1 style="color:teal">Hello</h1><p>预览这段 HTML</p>',
    output: '右侧将渲染预览效果',
  },
  urlparse: {
    input: '示例：https://api.example.com/v1/user?id=1&name=%E5%BC%A0%E4%B8%89#tab',
    output: '示例输出：{\n  "host": "...",\n  "query": {...}\n}',
  },
  httpsnippet: {
    input: '示例：curl \'https://api.example.com/v1\' -H \'Authorization: Bearer x\' -d \'{"a":1}\'',
    output: '示例输出：Python requests / fetch 等请求代码',
  },

  uuid: {
    input: '无需输入，直接点转换即可生成',
    output: '示例输出：550e8400-e29b-41d4-a716-446655440000',
  },
  random: {
    input: '无需输入，在上方选择长度与字符集后点转换',
    output: '示例输出：aB3xK9mQ2pL7',
  },
  qrcode: {
    input: '示例：https://github.com/Junjianxin/JJXtool',
    output: '示例输出：二维码图片地址或相关结果',
  },
  base64img: {
    input: '示例：data:image/png;base64,iVBORw0KGgoAAAANSUhEUg...',
    output: '示例输出：可预览/下载的图片',
  },
  ipcalc: {
    input: '示例：192.168.1.10/24  或  10.0.0.1 255.255.255.0',
    output: '示例输出：网络地址、广播、可用主机范围等',
  },
  color: {
    input: '示例：#3b82f6  或  rgb(59,130,246)',
    output: '示例输出：Hex / RGB / HSL 互转结果',
  },

  textdiff: {
    input: '示例：第一段文本\n===分隔符===\n第二段文本',
    output: '示例输出：逐行差异（- 删除 / + 新增）',
  },
  crontab: {
    toDesc: {
      input: '示例：0 0/30 * * * ? *\n或：*/5 * * * *',
      output: '示例输出：每 30 分钟执行\n接下来5次执行时间：…',
    },
    toCron: {
      input: '示例：每周五3点\n或：每30分钟、每天9:30、工作日9点',
      output: '示例输出：0 3 * * 5',
    },
    auto: {
      input: '示例：粘贴 Cron 表达式或中文描述，自动识别方向',
      output: '示例输出：解析结果或生成的表达式',
    },
  },
  text: {
    upper: {
      input: '示例：Hello World',
      output: '示例输出：HELLO WORLD',
    },
    lower: {
      input: '示例：Hello World',
      output: '示例输出：hello world',
    },
    trim: {
      input: '示例：  hello world  ',
      output: '示例输出：hello world',
    },
    dedupe: {
      input: '示例：apple\nbanana\napple',
      output: '示例输出：apple\nbanana',
    },
    sort: {
      input: '示例：banana\napple\ncherry',
      output: '示例输出：apple\nbanana\ncherry',
    },
    addlineno: {
      input: '示例：第一行\n第二行',
      output: '示例输出：1\t第一行\n2\t第二行',
    },
    rmempty: {
      input: '示例：a\n\nb\n  \nc',
      output: '示例输出：a\nb\nc',
    },
    stats: {
      input: '示例：任意文本',
      output: '示例输出：字符数 / 行数 / 词数',
    },
  },
  datavalidation: {
    input: '示例：01 02 03 04（十六进制字节，空格分隔）',
    output: '示例输出：CRC / BCC / LRC 校验结果',
  },
}

function isModeMap(config: ToolPlaceholderConfig): config is Record<string, ToolPlaceholders> {
  return !('input' in config && 'output' in config && typeof (config as ToolPlaceholders).input === 'string')
}

export function getToolPlaceholders(toolId: string, mode?: string): ToolPlaceholders {
  const config = toolPlaceholders[toolId]
  if (!config) return DEFAULT

  if (!isModeMap(config)) return config

  if (mode && config[mode]) return config[mode]!
  const first = Object.values(config)[0]
  return first ?? DEFAULT
}
