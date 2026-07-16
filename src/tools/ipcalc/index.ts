import type { ToolModule } from '@/core/types'
import { hint } from '@/ui/options'

function ipToInt(ip: string): number {
  const parts = ip.split('.').map((p) => parseInt(p, 10))
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    throw new Error('无效的 IPv4 地址')
  }
  return ((parts[0]! << 24) | (parts[1]! << 16) | (parts[2]! << 8) | parts[3]!) >>> 0
}

function intToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.')
}

function intToBinary(n: number): string {
  return [
    ((n >>> 24) & 255).toString(2).padStart(8, '0'),
    ((n >>> 16) & 255).toString(2).padStart(8, '0'),
    ((n >>> 8) & 255).toString(2).padStart(8, '0'),
    (n & 255).toString(2).padStart(8, '0'),
  ].join('.')
}

function prefixToMask(prefix: number): number {
  if (prefix < 0 || prefix > 32) throw new Error('前缀长度须在 0-32')
  if (prefix === 0) return 0
  return (0xffffffff << (32 - prefix)) >>> 0
}

function maskToPrefix(mask: number): number {
  let n = 0
  let m = mask
  for (let i = 0; i < 32; i++) {
    if (m & 0x80000000) n++
    else break
    m = (m << 1) >>> 0
  }
  if (prefixToMask(n) !== mask) throw new Error('无效的子网掩码')
  return n
}

function parseInput(input: string): { ip: number; mask: number; prefix: number } {
  const s = input.trim()
  const cidr = s.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*\/\s*(\d{1,2})$/)
  if (cidr) {
    const prefix = parseInt(cidr[2]!, 10)
    const mask = prefixToMask(prefix)
    return { ip: ipToInt(cidr[1]!), mask, prefix }
  }
  const spaced = s.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s+(\d{1,3}(?:\.\d{1,3}){3})$/)
  if (spaced) {
    const mask = ipToInt(spaced[2]!)
    return { ip: ipToInt(spaced[1]!), mask, prefix: maskToPrefix(mask) }
  }
  throw new Error('格式: 192.168.1.10/24 或 192.168.1.10 255.255.255.0')
}

export default {
  id: 'ipcalc',
  title: 'IP 网络计算',
  category: 'generate',
  keywords: ['ip', 'cidr', '子网', '网络'],
  renderOptions(el, ctx) {
    hint(el, '例如 192.168.1.10/24 或 192.168.1.10 255.255.255.0')
  },
  convert(input) {
    try {
      const { ip, mask, prefix } = parseInput(input)
      const network = (ip & mask) >>> 0
      const wildcard = (~mask) >>> 0
      const broadcast = (network | wildcard) >>> 0
      const hostCount = prefix >= 31 ? (prefix === 32 ? 1 : 2) : wildcard - 1
      const hostMin = prefix >= 31 ? network : (network + 1) >>> 0
      const hostMax = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0

      return [
        `Address:     ${intToIp(ip)}`,
        `Netmask:     ${intToIp(mask)} = /${prefix}`,
        `Wildcard:    ${intToIp(wildcard)}`,
        `Network:     ${intToIp(network)}/${prefix}`,
        `Broadcast:   ${intToIp(broadcast)}`,
        `HostMin:     ${intToIp(hostMin)}`,
        `HostMax:     ${intToIp(hostMax)}`,
        `Hosts:       ${hostCount}`,
        '',
        `Address bin: ${intToBinary(ip)}`,
        `Netmask bin: ${intToBinary(mask)}`,
        `Network bin: ${intToBinary(network)}`,
        `Broadcast bin: ${intToBinary(broadcast)}`,
      ].join('\n')
    } catch (e) {
      throw new Error('IP 计算失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
