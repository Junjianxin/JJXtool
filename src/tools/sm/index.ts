import { sm2, sm3, sm4 } from 'sm-crypto'
import type { ToolModule } from '@/core/types'
import { selectControl, textInput, syncPlaceholders } from '@/ui/options'

let smType = 'SM3'
let smMode = 'encrypt'
let keyStr = ''
let ivStr = ''

function toHex16(str: string, label: string): string {
  if (str.length === 16 && !/^[0-9a-fA-F]+$/.test(str)) {
    return Array.from(str)
      .map((c) => c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  }
  if (str.length === 32 && /^[0-9a-fA-F]+$/.test(str)) return str
  throw new Error(`${label} 必须为 16 字节的字符串或 32 位十六进制字符串`)
}

export default {
  id: 'sm',
  title: 'SM2 / SM3 / SM4',
  category: 'crypto',
  keywords: ['国密', 'sm2', 'sm3', 'sm4'],
  allowEmpty: true,
  renderOptions(el, ctx) {
    smType = 'SM3'
    smMode = 'encrypt'
    keyStr = ''
    ivStr = ''

    const typeSel = selectControl(el, [
      { value: 'SM3', label: 'SM3 (密码杂凑)', selected: true },
      { value: 'SM4', label: 'SM4 (分组密码)' },
      { value: 'SM2', label: 'SM2 (椭圆曲线公钥)' },
    ])
    const modeSel = selectControl(el, [{ value: 'encrypt', label: '哈希计算', selected: true }])
    const keyInput = textInput(el, { placeholder: '密钥(16字节或32位hex)' })
    const ivInput = textInput(el, { placeholder: 'IV(16字节或32位hex)' })
    keyInput.style.display = 'none'
    ivInput.style.display = 'none'

    const syncModeOptions = () => {
      smType = typeSel.value
      modeSel.innerHTML = ''
      if (smType === 'SM3') {
        modeSel.append(new Option('哈希计算', 'encrypt', true, true))
        keyInput.style.display = 'none'
        ivInput.style.display = 'none'
      } else if (smType === 'SM2') {
        ;[
          ['加密', 'encrypt'],
          ['解密', 'decrypt'],
          ['生成密钥对', 'genkey'],
        ].forEach(([label, value], i) => {
          modeSel.append(new Option(label!, value!, i === 0, i === 0))
        })
        keyInput.placeholder = '公钥/私钥(hex)'
        keyInput.style.display = ''
        ivInput.style.display = 'none'
      } else {
        ;[
          ['加密', 'encrypt'],
          ['解密', 'decrypt'],
        ].forEach(([label, value], i) => {
          modeSel.append(new Option(label!, value!, i === 0, i === 0))
        })
        keyInput.placeholder = '密钥(16字节或32位hex)'
        keyInput.style.display = ''
        ivInput.style.display = ''
      }
      smMode = modeSel.value
      syncPlaceholders(ctx, 'sm', smMode === 'encrypt' && smType === 'SM3' ? 'encrypt' : smMode)
    }

    typeSel.addEventListener('change', syncModeOptions)
    modeSel.addEventListener('change', () => {
      smMode = modeSel.value
      syncPlaceholders(ctx, 'sm', smMode)
    })
    keyInput.addEventListener('input', () => {
      keyStr = keyInput.value.trim()
    })
    ivInput.addEventListener('input', () => {
      ivStr = ivInput.value.trim()
    })
    syncPlaceholders(ctx, 'sm', 'encrypt')
  },
  convert(input) {
    try {
      if (smType === 'SM2' && smMode === 'genkey') {
        const keypair = sm2.generateKeyPairHex()
        return `公钥 (Public Key):\n${keypair.publicKey}\n\n私钥 (Private Key):\n${keypair.privateKey}\n\n说明：\n- 公钥用于加密，可以公开\n- 私钥用于解密，必须严格保密\n- 请妥善保存密钥对`
      }

      if (smType === 'SM3') {
        if (!input) throw new Error('请输入要哈希的内容')
        return sm3(input)
      }

      if (smType === 'SM2') {
        if (!keyStr) throw new Error('请输入公钥或私钥')
        if (smMode === 'encrypt') {
          if (!input) throw new Error('请输入要加密的内容')
          return sm2.doEncrypt(input, keyStr, 1)
        }
        if (!input) throw new Error('请输入要解密的密文')
        return sm2.doDecrypt(input, keyStr, 1)
      }

      if (smType === 'SM4') {
        if (!keyStr) throw new Error('请输入密钥 (Key)')
        const keyHex =
          keyStr.length === 16 && !/^[0-9a-fA-F]+$/.test(keyStr)
            ? Array.from(keyStr)
                .map((c) => c.charCodeAt(0).toString(16).padStart(2, '0'))
                .join('')
            : keyStr.length === 32 && /^[0-9a-fA-F]+$/.test(keyStr)
              ? keyStr
              : (() => {
                  throw new Error('SM4 密钥必须为 16 字节的字符串或 32 位十六进制字符串')
                })()

        let ivHex = '00000000000000000000000000000000'
        if (ivStr) ivHex = toHex16(ivStr, 'SM4 IV')

        if (smMode === 'encrypt') {
          if (!input) throw new Error('请输入要加密的内容')
          return sm4.encrypt(input, keyHex, {
            mode: 'cbc',
            iv: ivHex,
            padding: 'pkcs#5',
            output: 'string',
          })
        }
        if (!input) throw new Error('请输入要解密的密文')
        return sm4.decrypt(input, keyHex, {
          mode: 'cbc',
          iv: ivHex,
          padding: 'pkcs#5',
          output: 'string',
        })
      }

      return input
    } catch (e) {
      throw new Error('SM算法操作失败: ' + (e as Error).message)
    }
  },
} satisfies ToolModule
