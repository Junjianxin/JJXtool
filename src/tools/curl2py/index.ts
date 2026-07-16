import type { ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'
import {
  generateAiohttpCode,
  generateHttpxCode,
  generateRequestsCode,
  parseCurlCommand,
} from './curl'

let library = 'requests'

export default {
  id: 'curl2py',
  title: 'cURL 转 Python',
  category: 'convert',
  keywords: ['curl', 'requests'],
  renderOptions(el, ctx) {
    library = 'requests'
    const sel = selectControl(el, [
      { value: 'requests', label: 'requests', selected: true },
      { value: 'httpx', label: 'httpx' },
      { value: 'aiohttp', label: 'aiohttp' },
    ])
    sel.addEventListener('change', () => {
      library = sel.value
    })
  },
  convert(input) {
    const curl = parseCurlCommand(input)
    if (library === 'httpx') return generateHttpxCode(curl)
    if (library === 'aiohttp') return generateAiohttpCode(curl)
    return generateRequestsCode(curl)
  },
} satisfies ToolModule
