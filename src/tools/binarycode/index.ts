import type { ToolModule } from '@/core/types'
import { selectControl, toggleGroup } from '@/ui/options'

let bits = 8
let mode = 'fromInt'

function maskOf(width: number): number {
  return width === 32 ? 0xffffffff : (1 << width) - 1
}

function toBin(n: number, width: number): string {
  return (n >>> 0).toString(2).padStart(width, '0').slice(-width)
}

function fromInt(
  value: number,
  width: number,
): { original: string; ones: string; twos: string; note: string } {
  const maxPos = 2 ** (width - 1) - 1
  const minNeg = -(2 ** (width - 1))
  if (value > maxPos || value < minNeg) {
    throw new Error(`${width} 位有符号范围: ${minNeg} ~ ${maxPos}`)
  }

  const abs = Math.abs(value)
  const magWidth = width - 1
  const mag = abs.toString(2).padStart(magWidth, '0').slice(-magWidth)
  const original = (value < 0 ? '1' : '0') + mag

  let ones: string
  let twos: string
  if (value >= 0) {
    ones = original
    twos = original
  } else {
    ones = '1' + mag.split('').map((c) => (c === '0' ? '1' : '0')).join('')
    const flipped = parseInt(ones, 2)
    twos = toBin((flipped + 1) & maskOf(width), width)
  }

  return {
    original,
    ones,
    twos,
    note: value >= 0 ? '正数：原码=反码=补码' : '负数：反码=原码数值位取反；补码=反码+1',
  }
}

function describe(bin: string, width: number): string {
  const cleaned = bin.replace(/[\s_]/g, '')
  if (!/^[01]+$/.test(cleaned)) throw new Error('请输入二进制串')
  const padded = cleaned.padStart(width, '0').slice(-width)
  const twosVal = parseInt(padded, 2) >>> 0
  const signed =
    padded[0] === '1' ? twosVal - (width === 32 ? 0x100000000 : 1 << width) : twosVal
  const info = fromInt(signed, width)

  return [
    `二进制输入: ${padded}`,
    `按补码解释: ${signed}`,
    `原码: ${info.original}`,
    `反码: ${info.ones}`,
    `补码: ${info.twos}`,
  ].join('\n')
}

export default {
  id: 'binarycode',
  title: '原码/反码/补码',
  category: 'convert',
  keywords: ['原码', '反码', '补码', '二进制'],
  renderOptions(el, ctx) {
    bits = 8
    mode = 'fromInt'
    toggleGroup(
      el,
      [
        { id: 'fromInt', label: '整数→码', active: true },
        { id: 'describe', label: '二进制→解释' },
      ],
      (id) => {
        mode = id
      },
      { ctx, toolId: 'binarycode' },
    )
    const sel = selectControl(el, [
      { value: '8', label: '8 位', selected: true },
      { value: '16', label: '16 位' },
      { value: '32', label: '32 位' },
    ])
    sel.addEventListener('change', () => {
      bits = parseInt(sel.value, 10)
    })
  },
  convert(input) {
    try {
      const width = bits
      if (mode === 'describe') {
        return describe(input.trim(), width)
      }
      const n = parseInt(input.trim(), 10)
      if (isNaN(n)) throw new Error('请输入整数')
      const r = fromInt(n, width)
      return [
        `十进制: ${n}`,
        `位数: ${width}`,
        `原码: ${r.original}`,
        `反码: ${r.ones}`,
        `补码: ${r.twos}`,
        r.note,
      ].join('\n')
    } catch (e) {
      throw new Error('码制转换失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
