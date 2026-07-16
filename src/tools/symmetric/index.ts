import CryptoJS from 'crypto-js'
import type { ToolModule } from '@/core/types'
import { selectControl, textInput, syncPlaceholders } from '@/ui/options'

let type = 'AES'
let modeStr = 'encrypt'
let modeAlgo = 'CBC'
let keyInputEl: HTMLInputElement | null = null
let ivInputEl: HTMLInputElement | null = null

export default {
  id: 'symmetric',
  title: 'AES / DES 加密',
  category: 'crypto',
  keywords: ['aes', 'des', 'rc4'],
  renderOptions(el, ctx) {
    type = 'AES'
    modeStr = 'encrypt'
    modeAlgo = 'CBC'
    keyInputEl = null
    ivInputEl = null

    const typeSel = selectControl(el, [
      { value: 'AES', label: 'AES', selected: true },
      { value: 'DES', label: 'DES' },
      { value: 'RC4', label: 'RC4' },
    ])
    const modeSel = selectControl(el, [
      { value: 'encrypt', label: '加密', selected: true },
      { value: 'decrypt', label: '解密' },
    ])
    syncPlaceholders(ctx, 'symmetric', 'encrypt')
    const algoSel = selectControl(el, [
      { value: 'CBC', label: 'CBC', selected: true },
      { value: 'ECB', label: 'ECB' },
    ])
    keyInputEl = textInput(el, { placeholder: '密钥 (Key)' })
    ivInputEl = textInput(el, { placeholder: '偏移 (IV)' })

    const syncRc4 = () => {
      const isRc4 = typeSel.value === 'RC4'
      algoSel.style.display = isRc4 ? 'none' : ''
      if (ivInputEl) ivInputEl.style.display = isRc4 ? 'none' : ''
    }

    typeSel.addEventListener('change', () => {
      type = typeSel.value
      syncRc4()
    })
    modeSel.addEventListener('change', () => {
      modeStr = modeSel.value
      syncPlaceholders(ctx, 'symmetric', modeStr)
    })
    algoSel.addEventListener('change', () => {
      modeAlgo = algoSel.value
    })
  },
  convert(input) {
    const keyStr = keyInputEl?.value.trim() ?? ''
    const ivStr = ivInputEl?.value.trim() ?? ''
    if (!keyStr) throw new Error('请输入密钥 (Key)')

    const key = CryptoJS.enc.Utf8.parse(keyStr)
    const iv = ivStr ? CryptoJS.enc.Utf8.parse(ivStr) : CryptoJS.enc.Utf8.parse('')
    const modes = CryptoJS.mode as unknown as Record<string, unknown>
    const config: Record<string, unknown> = {
      mode: modes[modeAlgo],
      padding: CryptoJS.pad.Pkcs7,
    }
    if (modeAlgo !== 'ECB') config.iv = iv

    let result = ''
    try {
      if (type === 'AES') {
        result =
          modeStr === 'encrypt'
            ? CryptoJS.AES.encrypt(input, key, config).toString()
            : CryptoJS.AES.decrypt(input, key, config).toString(CryptoJS.enc.Utf8)
      } else if (type === 'DES') {
        result =
          modeStr === 'encrypt'
            ? CryptoJS.DES.encrypt(input, key, config).toString()
            : CryptoJS.DES.decrypt(input, key, config).toString(CryptoJS.enc.Utf8)
      } else if (type === 'RC4') {
        result =
          modeStr === 'encrypt'
            ? CryptoJS.RC4.encrypt(input, key).toString()
            : CryptoJS.RC4.decrypt(input, key).toString(CryptoJS.enc.Utf8)
      }
    } catch (e) {
      throw new Error('操作失败，请检查密钥/IV或密文格式。详细: ' + (e as Error).message)
    }

    if (!result) throw new Error('解密结果为空，可能是密钥错误')
    return result
  },
} satisfies ToolModule
