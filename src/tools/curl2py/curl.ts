import { parseFlexibleJson, tryParseFlexibleJson } from '@/core/flexibleJson'

export interface CurlParsed {
  method: string
  url: string
  headers: Record<string, string>
  data: string | null
  cookies: Record<string, string>
  isJson: boolean
  dataDict?: Record<string, string>
  /** URL 查询参数（从 ?a=1&b=2 拆出，供 params= 使用） */
  params?: Record<string, string>
}

function unescapeQuoted(s: string): string {
  return s.replace(/\\'/g, "'").replace(/\\"/g, '"')
}

/** 提取 curl URL，支持 --url / 引号包裹 / 裸 https，避免把 --url 本身当成 URL */
function extractCurlUrl(curlStr: string): string {
  // --url='...' / --url="..."
  let m = curlStr.match(/--url=(['"])((?:(?!\1).|\\\1)*?)\1/i)
  if (m?.[2]) return unescapeQuoted(m[2])

  // --url=https://...（无引号）
  m = curlStr.match(/--url=(https?:\/\/\S+)/i)
  if (m?.[1]) return m[1].replace(/['"]+$/, '')

  // --url '...' / --url "..."
  m = curlStr.match(/--url\s+(['"])((?:(?!\1).|\\\1)*?)\1/i)
  if (m?.[2]) return unescapeQuoted(m[2])

  // 任意引号包裹的 https URL
  m = curlStr.match(/(['"])(https?:\/\/(?:(?!\1).)+)\1/i)
  if (m?.[2]) return m[2]

  // 裸 https URL（到空白或行尾）
  m = curlStr.match(/(https?:\/\/[^\s'\\"]+)/i)
  if (m?.[1]) return m[1]

  // curl 后第一个非 flag 参数（兼容 curl https://...）
  m = curlStr.match(/^\s*curl\s+(?:(?:-[^\s=]+)(?:=[^\s]+)?\s+)*(['"]?)(?!-)([^\s'"]+)\1/i)
  if (m?.[2] && !m[2].startsWith('-')) return m[2]

  return ''
}

function extractQueryParams(url: string): Record<string, string> {
  const params: Record<string, string> = {}
  const q = url.indexOf('?')
  if (q < 0) return params
  try {
    new URLSearchParams(url.slice(q + 1)).forEach((value, key) => {
      params[key] = value
    })
  } catch {
    // ignore
  }
  return params
}

function urlWithoutQuery(url: string): string {
  const q = url.indexOf('?')
  return q >= 0 ? url.slice(0, q) : url
}

function escapePyStr(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

function formatPyStrDict(obj: Record<string, string>, indent = ''): string {
  const entries = Object.entries(obj)
  let code = '{\n'
  entries.forEach(([key, value], index) => {
    const comma = index < entries.length - 1 ? ',' : ''
    code += `${indent}    "${key}": "${escapePyStr(value)}"${comma}\n`
  })
  code += `${indent}}`
  return code
}

export function parseCurlCommand(curlStr: string): CurlParsed {
    const result: CurlParsed = {
        method: 'GET',
        url: '',
        headers: {},
        data: null,
        cookies: {},
        isJson: false
    };
    
    // 清理输入 - 保留换行符以便更好地解析多行数据
    curlStr = curlStr.replace(/\\\n/g, '\n').trim();
    
    result.url = extractCurlUrl(curlStr)
    const params = extractQueryParams(result.url)
    if (Object.keys(params).length > 0) {
      result.params = params
    }
    
    // 提取方法
    const methodMatch = curlStr.match(/-X\s+['"]?(\w+)['"]?/i);
    if (methodMatch) {
        result.method = methodMatch[1].toUpperCase();
    }
    
    // 提取Cookie - 处理 -b 或 --cookie 参数
    const cookieRegex = /(?:-b|--cookie)\s+(['"])((?:(?!\1).|\\\1)*?)\1/gi;
    let cookieMatch;
    while ((cookieMatch = cookieRegex.exec(curlStr)) !== null) {
        const cookieValue = cookieMatch[2].replace(/\\'/g, "'").replace(/\\"/g, '"');
        // 解析Cookie字符串，格式为 key1=value1; key2=value2
        cookieValue.split(';').forEach(c => {
            const trimmed = c.trim();
            if (trimmed) {
                const equalIndex = trimmed.indexOf('=');
                if (equalIndex > 0) {
                    const key = trimmed.substring(0, equalIndex).trim();
                    const value = trimmed.substring(equalIndex + 1).trim();
                    if (key) {
                        result.cookies[key] = value || '';
                    }
                }
            }
        });
    }
    
    // 提取Headers - 改进正则以处理嵌套引号
    // 匹配 -H 'key: value' 或 -H "key: value"，正确处理值中的引号
    const headerRegex = /-H\s+(['"])((?:(?!\1).|\\\1)*?)\1/gi;
    let headerMatch;
    while ((headerMatch = headerRegex.exec(curlStr)) !== null) {
        const headerValue = headerMatch[2].replace(/\\'/g, "'").replace(/\\"/g, '"');
        const colonIndex = headerValue.indexOf(':');
        if (colonIndex > 0) {
            const key = headerValue.substring(0, colonIndex).trim();
            const value = headerValue.substring(colonIndex + 1).trim();
            if (key.toLowerCase() === 'cookie') {
                // 解析Cookie（如果通过Header传递）
                value.split(';').forEach(c => {
                    const trimmed = c.trim();
                    if (trimmed) {
                        const equalIndex = trimmed.indexOf('=');
                        if (equalIndex > 0) {
                            const k = trimmed.substring(0, equalIndex).trim();
                            const v = trimmed.substring(equalIndex + 1).trim();
                            if (k) result.cookies[k] = v || '';
                        }
                    }
                });
            } else {
                result.headers[key] = value;
            }
        }
    }
    
    // 提取数据 - 改进正则以正确处理包含引号的JSON数据
    // 使用更智能的方法：找到数据参数后，提取引号内的所有内容
    const dataParamRegex = /(?:-d|--data|--data-raw|--data-binary)\s+/i;
    const dataParamMatch = curlStr.search(dataParamRegex);
    
    if (dataParamMatch !== -1) {
        // 找到数据参数的开始位置
        const afterParam = curlStr.substring(dataParamMatch).replace(/(?:-d|--data|--data-raw|--data-binary)\s+/i, '');
        
        // 检查是否以引号开始
        if (afterParam.startsWith("'")) {
            // 单引号包裹：找到匹配的结束单引号（考虑转义）
            let endQuote = -1;
            for (let i = 1; i < afterParam.length; i++) {
                if (afterParam[i] === "'" && (i === 1 || afterParam[i-1] !== '\\')) {
                    endQuote = i;
                    break;
                }
            }
            if (endQuote > 0) {
                result.data = afterParam.substring(1, endQuote);
            }
        } else if (afterParam.startsWith('"')) {
            // 双引号包裹：找到匹配的结束双引号（考虑转义）
            let endQuote = -1;
            for (let i = 1; i < afterParam.length; i++) {
                if (afterParam[i] === '"' && (i === 1 || afterParam[i-1] !== '\\')) {
                    endQuote = i;
                    break;
                }
            }
            if (endQuote > 0) {
                result.data = afterParam.substring(1, endQuote);
            }
        } else {
            // 没有引号：提取到下一个空格或行尾
            const spaceIndex = afterParam.search(/\s/);
            if (spaceIndex > 0) {
                result.data = afterParam.substring(0, spaceIndex);
            } else {
                result.data = afterParam.trim();
            }
        }
        
        // 如果提取到数据，检查数据格式并设置方法
        if (result.data) {
            // 检查 Content-Type 是否为 application/x-www-form-urlencoded
            const contentTypeEntry = Object.entries(result.headers).find(([k]) => 
                k.toLowerCase() === 'content-type'
            );
            const contentType = contentTypeEntry ? contentTypeEntry[1] : null;
            
            const isFormUrlEncoded = contentType && 
                contentType.toLowerCase().includes('application/x-www-form-urlencoded');
            
            if (isFormUrlEncoded) {
                // 解析为字典格式：key1=value1&key2=value2 -> {key1: value1, key2: value2}
                const dataDict: Record<string, string> = {}
                result.data.split('&').forEach(pair => {
                    const equalIndex = pair.indexOf('=');
                    if (equalIndex > 0) {
                        const key = decodeURIComponent(pair.substring(0, equalIndex));
                        const value = decodeURIComponent(pair.substring(equalIndex + 1));
                        dataDict[key] = value;
                    } else if (pair.trim()) {
                        // 处理没有值的键
                        dataDict[decodeURIComponent(pair.trim())] = '';
                    }
                });
                result.dataDict = dataDict;
                result.isJson = false;
            } else {
                // 尝试解析为 JSON / Python 字典
                result.isJson = tryParseFlexibleJson(result.data) !== undefined
            }
            
            if (result.method === 'GET') {
                result.method = 'POST';
            }
        }
    }
    
    return result;
}

export function generateRequestsCode(curl: CurlParsed): string {
    let code = `import requests\n`;
    
    // 检查是否需要导入json模块
    if (curl.data && curl.isJson) {
        code += `import json\n`;
    }
    code += `\n`;

    const hasParams = !!(curl.params && Object.keys(curl.params).length > 0)
    const reqUrl = hasParams ? urlWithoutQuery(curl.url) : curl.url
    code += `url = "${escapePyStr(reqUrl)}"\n\n`;

    if (hasParams) {
        code += `params = ${formatPyStrDict(curl.params!)}\n\n`
    }
    
    if (Object.keys(curl.headers).length > 0) {
        code += `headers = ${formatPyStrDict(curl.headers)}\n\n`;
    }
    
    if (Object.keys(curl.cookies).length > 0) {
        code += `cookies = ${formatPyStrDict(curl.cookies)}\n\n`;
    }
    
    // 判断是否使用json参数
    const contentTypeEntry = Object.entries(curl.headers).find(([k]) => 
        k.toLowerCase() === 'content-type'
    );
    const contentType = contentTypeEntry ? contentTypeEntry[1] : '';
    const isJsonContentType = contentType.toLowerCase().includes('application/json');
    
    if (curl.data) {
        // 检查是否有 dataDict（form-urlencoded 格式）
        if (curl.dataDict && Object.keys(curl.dataDict).length > 0) {
            // 使用字典格式
            code += `data = {\n`;
            const entries = Object.entries(curl.dataDict);
            entries.forEach(([key, value], index) => {
                const comma = index < entries.length - 1 ? ',' : '';
                code += `    "${key}": "${value}"${comma}\n`;
            });
            code += `}\n\n`;
        } else if (curl.isJson) {
            // 数据本身是JSON对象
            try {
                const jsonObj = parseFlexibleJson(curl.data!) as Record<string, unknown>;
                // 如果Content-Type是application/json，使用json参数
                if (isJsonContentType) {
                    code += `json_data = {\n`;
                    const entries = Object.entries(jsonObj);
                    entries.forEach(([key, value], index) => {
                        const comma = index < entries.length - 1 ? ',' : '';
                        if (typeof value === 'string') {
                            const escapedValue = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                            code += `    "${key}": "${escapedValue}"${comma}\n`;
                        } else if (typeof value === 'number') {
                            code += `    "${key}": ${value}${comma}\n`;
                        } else if (typeof value === 'boolean') {
                            code += `    "${key}": ${value ? 'True' : 'False'}${comma}\n`;
                        } else if (value === null) {
                            code += `    "${key}": None${comma}\n`;
                        } else if (Array.isArray(value)) {
                            code += `    "${key}": ${JSON.stringify(value)}${comma}\n`;
                        } else {
                            code += `    "${key}": ${JSON.stringify(value)}${comma}\n`;
                        }
                    });
                    code += `}\n\n`;
                } else {
                    code += `data = {\n`;
                    const entries = Object.entries(jsonObj);
                    entries.forEach(([key, value], index) => {
                        const comma = index < entries.length - 1 ? ',' : '';
                        if (typeof value === 'string') {
                            const escapedValue = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                            code += `    "${key}": "${escapedValue}"${comma}\n`;
                        } else if (typeof value === 'number') {
                            code += `    "${key}": ${value}${comma}\n`;
                        } else if (typeof value === 'boolean') {
                            code += `    "${key}": ${value ? 'True' : 'False'}${comma}\n`;
                        } else if (value === null) {
                            code += `    "${key}": None${comma}\n`;
                        } else if (Array.isArray(value)) {
                            code += `    "${key}": ${JSON.stringify(value)}${comma}\n`;
                        } else {
                            code += `    "${key}": ${JSON.stringify(value)}${comma}\n`;
                        }
                    });
                    code += `}\n\n`;
                    code += `data = json.dumps(data, separators=(',', ':'))\n\n`;
                }
            } catch (e) {
                // 如果JSON解析失败，作为普通字符串处理
                const escapedData = curl.data.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                if (isJsonContentType) {
                    code += `json_data = "${escapedData}"\n\n`;
                } else {
                    code += `data = "${escapedData}"\n\n`;
                }
            }
        } else {
            // 非JSON数据，作为字符串处理
            const escapedData = curl.data.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
            if (isJsonContentType) {
                // Content-Type是application/json，使用json参数
                code += `json_data = "${escapedData}"\n\n`;
            } else {
                code += `data = "${escapedData}"\n\n`;
            }
        }
    }
    
    code += `response = requests.${curl.method.toLowerCase()}(\n`;
    code += `    url`;
    if (hasParams) {
        code += `,\n    params=params`;
    }
    if (Object.keys(curl.headers).length > 0) {
        code += `,\n    headers=headers`;
    }
    if (Object.keys(curl.cookies).length > 0) {
        code += `,\n    cookies=cookies`;
    }
    if (curl.data) {
        // 根据是否有json_data来决定使用哪个参数
        if (isJsonContentType && !curl.dataDict) {
            code += `,\n    json=json_data`;
        } else {
            code += `,\n    data=data`;
        }
    }
    code += `\n)\n\n`;
    
    code += `print(response.status_code)\n`;
    code += `print(response.text)\n`;
    
    return code;
}

export function generateHttpxCode(curl: CurlParsed): string {
    let code = `import httpx\n`;
    
    if (curl.data && curl.isJson) {
        code += `import json\n`;
    }
    code += `\n`;

    const hasParams = !!(curl.params && Object.keys(curl.params).length > 0)
    const reqUrl = hasParams ? urlWithoutQuery(curl.url) : curl.url
    code += `url = "${escapePyStr(reqUrl)}"\n\n`;

    if (hasParams) {
        code += `params = ${formatPyStrDict(curl.params!)}\n\n`
    }
    
    if (Object.keys(curl.headers).length > 0) {
        code += `headers = ${formatPyStrDict(curl.headers)}\n\n`;
    }
    
    if (Object.keys(curl.cookies).length > 0) {
        code += `cookies = ${formatPyStrDict(curl.cookies)}\n\n`;
    }
    
    // 判断是否使用json参数
    const contentTypeEntry = Object.entries(curl.headers).find(([k]) => 
        k.toLowerCase() === 'content-type'
    );
    const contentType = contentTypeEntry ? contentTypeEntry[1] : '';
    const isJsonContentType = contentType.toLowerCase().includes('application/json');
    
    if (curl.data) {
        // 检查是否有 dataDict（form-urlencoded 格式）
        if (curl.dataDict && Object.keys(curl.dataDict).length > 0) {
            // 使用字典格式
            code += `data = {\n`;
            const entries = Object.entries(curl.dataDict);
            entries.forEach(([key, value], index) => {
                const comma = index < entries.length - 1 ? ',' : '';
                code += `    "${key}": "${value}"${comma}\n`;
            });
            code += `}\n\n`;
        } else if (curl.isJson) {
            try {
                const jsonObj = parseFlexibleJson(curl.data!) as Record<string, unknown>;
                if (isJsonContentType) {
                    code += `json_data = {\n`;
                } else {
                    code += `data = {\n`;
                }
                const entries = Object.entries(jsonObj);
                entries.forEach(([key, value], index) => {
                    const comma = index < entries.length - 1 ? ',' : '';
                    if (typeof value === 'string') {
                        const escapedValue = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                        code += `    "${key}": "${escapedValue}"${comma}\n`;
                    } else if (typeof value === 'number') {
                        code += `    "${key}": ${value}${comma}\n`;
                    } else if (typeof value === 'boolean') {
                        code += `    "${key}": ${value ? 'True' : 'False'}${comma}\n`;
                    } else if (value === null) {
                        code += `    "${key}": None${comma}\n`;
                    } else {
                        code += `    "${key}": ${JSON.stringify(value)}${comma}\n`;
                    }
                });
                code += `}\n\n`;
                if (!isJsonContentType) {
                    code += `data = json.dumps(data, separators=(',', ':'))\n\n`;
                }
            } catch (e) {
                const escapedData = curl.data.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                if (isJsonContentType) {
                    code += `json_data = "${escapedData}"\n\n`;
                } else {
                    code += `data = "${escapedData}"\n\n`;
                }
            }
        } else {
            const escapedData = curl.data.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
            if (isJsonContentType) {
                code += `json_data = "${escapedData}"\n\n`;
            } else {
                code += `data = "${escapedData}"\n\n`;
            }
        }
    }
    
    code += `with httpx.Client() as client:\n`;
    code += `    response = client.${curl.method.toLowerCase()}(\n`;
    code += `        url`;
    if (hasParams) {
        code += `,\n        params=params`;
    }
    if (Object.keys(curl.headers).length > 0) {
        code += `,\n        headers=headers`;
    }
    if (Object.keys(curl.cookies).length > 0) {
        code += `,\n        cookies=cookies`;
    }
    if (curl.data) {
        if (isJsonContentType && !curl.dataDict) {
            code += `,\n        json=json_data`;
        } else {
            code += `,\n        data=data`;
        }
    }
    code += `\n    )\n\n`;
    
    code += `    print(response.status_code)\n`;
    code += `    print(response.text)\n`;
    
    return code;
}

export function generateAiohttpCode(curl: CurlParsed): string {
    let code = `import aiohttp\nimport asyncio\n`;
    
    if (curl.data && curl.isJson) {
        code += `import json\n`;
    }
    code += `\n`;

    const hasParams = !!(curl.params && Object.keys(curl.params).length > 0)
    const reqUrl = hasParams ? urlWithoutQuery(curl.url) : curl.url
    
    code += `async def main():\n`;
    code += `    url = "${escapePyStr(reqUrl)}"\n\n`;

    if (hasParams) {
        code += `    params = ${formatPyStrDict(curl.params!, '    ')}\n\n`
    }
    
    if (Object.keys(curl.headers).length > 0) {
        code += `    headers = ${formatPyStrDict(curl.headers, '    ')}\n\n`;
    }
    
    if (Object.keys(curl.cookies).length > 0) {
        code += `    cookies = ${formatPyStrDict(curl.cookies, '    ')}\n\n`;
    }
    
    // 判断是否使用json参数
    const contentTypeEntry = Object.entries(curl.headers).find(([k]) => 
        k.toLowerCase() === 'content-type'
    );
    const contentType = contentTypeEntry ? contentTypeEntry[1] : '';
    const isJsonContentType = contentType.toLowerCase().includes('application/json');
    
    if (curl.data) {
        // 检查是否有 dataDict（form-urlencoded 格式）
        if (curl.dataDict && Object.keys(curl.dataDict).length > 0) {
            // 使用字典格式
            code += `    data = {\n`;
            const entries = Object.entries(curl.dataDict);
            entries.forEach(([key, value], index) => {
                const comma = index < entries.length - 1 ? ',' : '';
                code += `        "${key}": "${value}"${comma}\n`;
            });
            code += `    }\n\n`;
        } else if (curl.isJson) {
            try {
                const jsonObj = parseFlexibleJson(curl.data!) as Record<string, unknown>;
                if (isJsonContentType) {
                    code += `    json_data = {\n`;
                } else {
                    code += `    data = {\n`;
                }
                const entries = Object.entries(jsonObj);
                entries.forEach(([key, value], index) => {
                    const comma = index < entries.length - 1 ? ',' : '';
                    if (typeof value === 'string') {
                        const escapedValue = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                        code += `        "${key}": "${escapedValue}"${comma}\n`;
                    } else if (typeof value === 'number') {
                        code += `        "${key}": ${value}${comma}\n`;
                    } else if (typeof value === 'boolean') {
                        code += `        "${key}": ${value ? 'True' : 'False'}${comma}\n`;
                    } else if (value === null) {
                        code += `        "${key}": None${comma}\n`;
                    } else {
                        code += `        "${key}": ${JSON.stringify(value)}${comma}\n`;
                    }
                });
                code += `    }\n\n`;
                if (!isJsonContentType) {
                    code += `    data = json.dumps(data, separators=(',', ':'))\n\n`;
                }
            } catch (e) {
                const escapedData = curl.data.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                if (isJsonContentType) {
                    code += `    json_data = "${escapedData}"\n\n`;
                } else {
                    code += `    data = "${escapedData}"\n\n`;
                }
            }
        } else {
            const escapedData = curl.data.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
            if (isJsonContentType) {
                code += `    json_data = "${escapedData}"\n\n`;
            } else {
                code += `    data = "${escapedData}"\n\n`;
            }
        }
    }
    
    code += `    async with aiohttp.ClientSession() as session:\n`;
    code += `        async with session.${curl.method.toLowerCase()}(\n`;
    code += `            url`;
    if (hasParams) {
        code += `,\n            params=params`;
    }
    if (Object.keys(curl.headers).length > 0) {
        code += `,\n            headers=headers`;
    }
    if (Object.keys(curl.cookies).length > 0) {
        code += `,\n            cookies=cookies`;
    }
    if (curl.data) {
        if (isJsonContentType && !curl.dataDict) {
            code += `,\n            json=json_data`;
        } else {
            code += `,\n            data=data`;
        }
    }
    code += `\n        ) as response:\n`;
    code += `            print(response.status)\n`;
    code += `            text = await response.text()\n`;
    code += `            print(text)\n\n`;
    
    code += `asyncio.run(main())\n`;
    
    return code;
}

