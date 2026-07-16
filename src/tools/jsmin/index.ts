import type { ToolModule } from '@/core/types'
import { checkbox, selectControl, toggleGroup } from '@/ui/options'

let mode = 'format'
let tabWidth = 2
let singleQuote = false
let semi = true
let mangle = false

async function formatJs(code: string): Promise<string> {
  const prettier = (await import('prettier/standalone')).default
  const babelPlugin = await import('prettier/plugins/babel')
  const estreePlugin = await import('prettier/plugins/estree')
  try {
    return await prettier.format(code, {
      parser: 'babel',
      plugins: [babelPlugin, estreePlugin as never],
      tabWidth,
      useTabs: false,
      printWidth: 80,
      singleQuote,
      semi,
      trailingComma: 'es5',
      bracketSpacing: true,
      arrowParens: 'always',
      endOfLine: 'lf',
    })
  } catch (e) {
    const msg = (e as Error).message || String(e)
    const short = msg.split('\n').slice(0, 3).join('\n')
    throw new Error('JS 格式化失败（请检查语法）:\n' + short)
  }
}

async function compressJs(code: string): Promise<string> {
  const { minify } = await import('terser')
  try {
    const result = await minify(code, {
      compress: {
        defaults: true,
        drop_console: false,
        drop_debugger: false,
        passes: 1,
      },
      mangle,
      format: {
        comments: false,
        beautify: false,
      },
      parse: {
        bare_returns: true,
      },
    })
    if (result.code == null) {
      throw new Error('压缩结果为空，请检查输入是否为合法 JavaScript')
    }
    return result.code
  } catch (e) {
    const msg = (e as Error).message || String(e)
    throw new Error('JS 压缩失败（请检查语法）:\n' + msg)
  }
}

function setVisible(node: HTMLElement | null, visible: boolean): void {
  if (node) node.style.display = visible ? '' : 'none'
}

export default {
  id: 'jsmin',
  title: 'JS 格式化',
  category: 'format',
  keywords: ['javascript', 'js', 'prettier', 'beautify', '格式化', 'minify', '压缩'],
  renderOptions(el, ctx) {
    mode = 'format'
    tabWidth = 2
    singleQuote = false
    semi = true
    mangle = false

    let indentSel!: HTMLSelectElement
    let quoteSel!: HTMLSelectElement
    let semiLabel!: HTMLElement
    let mangleLabel!: HTMLElement

    toggleGroup(
      el,
      [
        { id: 'format', label: '格式化', active: true },
        { id: 'compress', label: '压缩', active: false },
      ],
      (id) => {
        mode = id
        const isFormat = id === 'format'
        setVisible(indentSel, isFormat)
        setVisible(quoteSel, isFormat)
        setVisible(semiLabel, isFormat)
        setVisible(mangleLabel, !isFormat)
      },
      { ctx, toolId: 'jsmin' },
    )

    indentSel = selectControl(el, [
      { value: '2', label: '缩进 2 空格', selected: true },
      { value: '4', label: '缩进 4 空格', selected: false },
    ])
    indentSel.addEventListener('change', () => {
      tabWidth = parseInt(indentSel.value, 10) || 2
    })

    quoteSel = selectControl(el, [
      { value: 'double', label: '双引号', selected: true },
      { value: 'single', label: '单引号', selected: false },
    ])
    quoteSel.addEventListener('change', () => {
      singleQuote = quoteSel.value === 'single'
    })

    const semiBox = checkbox(el, '分号', true)
    semiLabel = semiBox.parentElement as HTMLElement
    semiBox.addEventListener('change', () => {
      semi = semiBox.checked
    })

    const mangleBox = checkbox(el, '压缩时混淆变量名', false)
    mangleLabel = mangleBox.parentElement as HTMLElement
    setVisible(mangleLabel, false)
    mangleBox.addEventListener('change', () => {
      mangle = mangleBox.checked
    })
  },
  async convert(input) {
    const code = input.trim()
    if (!code) throw new Error('请输入 JavaScript 代码')
    return mode === 'format' ? formatJs(code) : compressJs(code)
  },
} satisfies ToolModule
