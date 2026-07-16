import type { ToolModule } from '@/core/types'
import { selectControl } from '@/ui/options'

type Category = 'length' | 'data' | 'weight'

let category: Category = 'length'
let fromUnit = 'm'
let toUnit = 'km'

const UNITS: Record<Category, { value: string; label: string; toBase: number }[]> = {
  length: [
    { value: 'm', label: '米 (m)', toBase: 1 },
    { value: 'km', label: '千米 (km)', toBase: 1000 },
    { value: 'cm', label: '厘米 (cm)', toBase: 0.01 },
    { value: 'mm', label: '毫米 (mm)', toBase: 0.001 },
    { value: 'mi', label: '英里 (mi)', toBase: 1609.344 },
    { value: 'ft', label: '英尺 (ft)', toBase: 0.3048 },
    { value: 'in', label: '英寸 (in)', toBase: 0.0254 },
  ],
  data: [
    { value: 'B', label: 'B', toBase: 1 },
    { value: 'KB', label: 'KB', toBase: 1024 },
    { value: 'MB', label: 'MB', toBase: 1024 ** 2 },
    { value: 'GB', label: 'GB', toBase: 1024 ** 3 },
    { value: 'TB', label: 'TB', toBase: 1024 ** 4 },
  ],
  weight: [
    { value: 'g', label: '克 (g)', toBase: 1 },
    { value: 'kg', label: '千克 (kg)', toBase: 1000 },
    { value: 'lb', label: '磅 (lb)', toBase: 453.59237 },
    { value: 'oz', label: '盎司 (oz)', toBase: 28.349523125 },
  ],
}

function refillUnits(
  fromSel: HTMLSelectElement,
  toSel: HTMLSelectElement,
  cat: Category,
): void {
  const list = UNITS[cat]
  fromSel.innerHTML = ''
  toSel.innerHTML = ''
  for (const u of list) {
    const fo = document.createElement('option')
    fo.value = u.value
    fo.textContent = u.label
    fromSel.append(fo)
    const to = document.createElement('option')
    to.value = u.value
    to.textContent = u.label
    toSel.append(to)
  }
  fromUnit = list[0]!.value
  toUnit = list[1]?.value ?? list[0]!.value
  fromSel.value = fromUnit
  toSel.value = toUnit
}

export default {
  id: 'unit',
  title: '单位换算',
  category: 'convert',
  keywords: ['单位', '换算', '长度', '重量', '存储'],
  renderOptions(el, ctx) {
    category = 'length'
    fromUnit = 'm'
    toUnit = 'km'

    const catSel = selectControl(el, [
      { value: 'length', label: '长度', selected: true },
      { value: 'data', label: '数据', selected: false },
      { value: 'weight', label: '重量', selected: false },
    ])
    const fromSel = selectControl(el, [])
    const toSel = selectControl(el, [])
    refillUnits(fromSel, toSel, 'length')

    catSel.addEventListener('change', () => {
      category = catSel.value as Category
      refillUnits(fromSel, toSel, category)
    })
    fromSel.addEventListener('change', () => {
      fromUnit = fromSel.value
    })
    toSel.addEventListener('change', () => {
      toUnit = toSel.value
    })
  },
  convert(input) {
    try {
      const n = Number(input.trim())
      if (!Number.isFinite(n)) throw new Error('请输入数字')
      const list = UNITS[category]
      const from = list.find((u) => u.value === fromUnit)
      const to = list.find((u) => u.value === toUnit)
      if (!from || !to) throw new Error('未知单位')
      const base = n * from.toBase
      const result = base / to.toBase
      const formatted = Number.isInteger(result)
        ? String(result)
        : parseFloat(result.toPrecision(12)).toString()
      return `${n} ${fromUnit} = ${formatted} ${toUnit}`
    } catch (e) {
      throw new Error('单位换算失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
