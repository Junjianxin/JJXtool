import type { CategoryId } from './categories'

export interface ToolMeta {
  id: string
  title: string
  category: CategoryId
  keywords?: string[]
}

/** 单一事实来源：工具元数据 */
export const toolCatalog: ToolMeta[] = [
  { id: 'base64', title: 'Base64 编解码', category: 'codec', keywords: ['base64'] },
  { id: 'url', title: 'URL 编解码', category: 'codec', keywords: ['url', 'encode'] },
  { id: 'unicode', title: 'Unicode 转义', category: 'codec', keywords: ['unicode', '\\u'] },
  { id: 'hex', title: 'Hex 编解码', category: 'codec', keywords: ['hex', '十六进制'] },
  { id: 'jwt', title: 'JWT 解码', category: 'codec', keywords: ['jwt', 'token'] },
  { id: 'htmlencode', title: 'HTML 编码', category: 'codec', keywords: ['html', 'entity'] },
  { id: 'gzip', title: 'Gzip 编解码', category: 'codec', keywords: ['gzip', '压缩'] },
  { id: 'punycode', title: 'Punycode', category: 'codec', keywords: ['punycode', '域名', 'idn'] },

  { id: 'md5', title: 'MD5 加密', category: 'crypto', keywords: ['md5', '哈希'] },
  { id: 'hash', title: 'SHA / HMAC', category: 'crypto', keywords: ['sha', 'hmac'] },
  { id: 'symmetric', title: 'AES / DES 加密', category: 'crypto', keywords: ['aes', 'des', 'rc4'] },
  { id: 'rsa', title: 'RSA 非对称', category: 'crypto', keywords: ['rsa'] },
  { id: 'sm', title: 'SM2 / SM3 / SM4', category: 'crypto', keywords: ['国密', 'sm2', 'sm3', 'sm4'] },
  { id: 'bcrypt', title: 'Bcrypt', category: 'crypto', keywords: ['bcrypt', '密码'] },

  { id: 'json', title: 'JSON 格式化', category: 'format', keywords: ['json', '美化', '压缩', 'python', 'dict', '字典'] },
  { id: 'html', title: 'HTML 格式化', category: 'format', keywords: ['html'] },
  { id: 'xml', title: 'XML 格式化', category: 'format', keywords: ['xml'] },
  { id: 'sql', title: 'SQL 格式化', category: 'format', keywords: ['sql'] },
  { id: 'jsmin', title: 'JS 格式化', category: 'format', keywords: ['javascript', 'js', 'prettier', 'beautify', '格式化', 'minify', '压缩'] },

  { id: 'timestamp', title: '时间戳转换', category: 'convert', keywords: ['时间', 'timestamp'] },
  { id: 'radix', title: '进制转换', category: 'convert', keywords: ['进制', 'binary'] },
  { id: 'csv', title: 'CSV 转 JSON', category: 'convert', keywords: ['csv'] },
  { id: 'ascii', title: 'ASCII 转换', category: 'convert', keywords: ['ascii'] },
  { id: 'varname', title: '变量名转换', category: 'convert', keywords: ['camel', 'snake'] },
  { id: 'serialize', title: '序列化转换', category: 'convert', keywords: ['yaml', 'xml', 'json', '序列化'] },
  { id: 'sqlfill', title: 'SQL 参数填充', category: 'convert', keywords: ['sql', '占位符'] },
  { id: 'binarycode', title: '原码/反码/补码', category: 'convert', keywords: ['原码', '补码', 'binary'] },
  { id: 'pinyin', title: '汉字转拼音', category: 'convert', keywords: ['拼音', 'pinyin'] },
  { id: 'unit', title: '单位换算', category: 'convert', keywords: ['单位', '换算'] },

  { id: 'cookie', title: 'Cookie 解析', category: 'crawler', keywords: ['cookie'] },
  { id: 'headers', title: 'Headers 解析', category: 'crawler', keywords: ['headers', 'http'] },
  { id: 'useragent', title: 'User-Agent', category: 'crawler', keywords: ['ua', 'user-agent', '浏览器'] },
  { id: 'formdata', title: '表单 / Query 转换', category: 'crawler', keywords: ['form', 'query', 'urlencoded', '表单'] },
  { id: 'charset', title: '乱码修复', category: 'crawler', keywords: ['乱码', 'gbk', 'utf8', 'charset'] },
  { id: 'htmlextract', title: 'HTML 提取', category: 'crawler', keywords: ['html', 'extract', '链接', 'selector'] },
  { id: 'regex', title: '正则测试', category: 'crawler', keywords: ['regex', '正则'] },
  { id: 'jsonpath', title: 'JSON Path', category: 'crawler', keywords: ['jsonpath'] },
  { id: 'deobfuscate', title: '代码反混淆', category: 'crawler', keywords: ['反混淆', 'obfuscate'] },
  { id: 'htmlrender', title: 'HTML 渲染', category: 'crawler', keywords: ['preview', '渲染'] },
  { id: 'urlparse', title: 'URL 解析', category: 'crawler', keywords: ['url', 'query', '解析'] },
  { id: 'httpsnippet', title: 'HTTP / cURL 转代码', category: 'crawler', keywords: ['http', 'curl', 'fetch', 'requests', 'httpx', 'aiohttp'] },

  { id: 'uuid', title: 'UUID 生成', category: 'generate', keywords: ['uuid'] },
  { id: 'random', title: '随机字符串', category: 'generate', keywords: ['random'] },
  { id: 'qrcode', title: '二维码生成', category: 'generate', keywords: ['qrcode', '二维码'] },
  { id: 'base64img', title: 'Base64 转图片', category: 'generate', keywords: ['image', '图片'] },
  { id: 'ipcalc', title: 'IP 网络计算', category: 'generate', keywords: ['ip', 'cidr', '子网'] },
  { id: 'color', title: '颜色转换', category: 'generate', keywords: ['color', 'hex', 'rgb'] },

  { id: 'textdiff', title: '文本比对', category: 'other', keywords: ['diff', '比对'] },
  { id: 'crontab', title: 'Crontab 解析', category: 'other', keywords: ['cron'] },
  { id: 'text', title: '文本处理', category: 'other', keywords: ['大小写', '去重', '排序'] },
  { id: 'datavalidation', title: '校验码', category: 'other', keywords: ['crc', 'bcc', 'lrc'] },
]

export function getToolMeta(id: string): ToolMeta | undefined {
  return toolCatalog.find((t) => t.id === id)
}
