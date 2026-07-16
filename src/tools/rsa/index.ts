import JSEncrypt from 'jsencrypt'
import type { ToolModule } from '@/core/types'
import { el, selectControl, syncPlaceholders } from '@/ui/options'

let action = 'encrypt'
let keySize = '2048'
let rsaKey = ''

export default {
  id: 'rsa',
  title: 'RSA 非对称',
  category: 'crypto',
  keywords: ['rsa'],
  allowEmpty: true,
  renderOptions(container, ctx) {
    action = 'encrypt'
    keySize = '2048'
    rsaKey = ''

    const actionSel = selectControl(container, [
      { value: 'encrypt', label: '公钥加密', selected: true },
      { value: 'decrypt', label: '私钥解密' },
      { value: 'gen', label: '生成密钥对' },
    ])
    syncPlaceholders(ctx, 'rsa', 'encrypt')
    const sizeSel = selectControl(container, [
      { value: '1024', label: '1024 bit (快)' },
      { value: '2048', label: '2048 bit (标准)', selected: true },
    ])
    sizeSel.style.display = 'none'

    const keyArea = el('textarea', {
      className: 'rsa-key-input',
      placeholder: '-----BEGIN PUBLIC KEY-----\n在此粘贴密钥...',
      spellcheck: 'false',
    }) as HTMLTextAreaElement
    keyArea.rows = 4
    keyArea.style.width = '100%'
    keyArea.style.minHeight = '80px'
    container.append(keyArea)

    const syncUi = () => {
      action = actionSel.value
      syncPlaceholders(ctx, 'rsa', action)
      if (action === 'gen') {
        keyArea.style.display = 'none'
        sizeSel.style.display = ''
      } else {
        keyArea.style.display = ''
        sizeSel.style.display = 'none'
        keyArea.placeholder =
          action === 'encrypt'
            ? '请粘贴 公钥 (Public Key):\n-----BEGIN PUBLIC KEY-----\n...'
            : '请粘贴 私钥 (Private Key):\n-----BEGIN PRIVATE KEY-----\n...'
      }
    }

    actionSel.addEventListener('change', syncUi)
    sizeSel.addEventListener('change', () => {
      keySize = sizeSel.value
    })
    keyArea.addEventListener('input', () => {
      rsaKey = keyArea.value.trim()
    })
  },
  convert(input) {
    if (action === 'gen') {
      const size = parseInt(keySize, 10) || 2048
      const crypt = new JSEncrypt({ default_key_size: String(size) })
      crypt.getKey()
      const pub = crypt.getPublicKey()
      const priv = crypt.getPrivateKey()
      return `[公钥 Public Key]\n${pub}\n\n[私钥 Private Key]\n${priv}`
    }

    if (!input.trim()) throw new Error('请输入要加解密的内容')
    if (!rsaKey) throw new Error('请在选项栏的文本框中输入 PEM 格式的密钥')

    const encrypt = new JSEncrypt()
    if (action === 'encrypt') {
      encrypt.setPublicKey(rsaKey)
      const encrypted = encrypt.encrypt(input)
      if (!encrypted) throw new Error('加密失败，请检查公钥是否正确')
      return encrypted
    }

    encrypt.setPrivateKey(rsaKey)
    const decrypted = encrypt.decrypt(input)
    if (!decrypted) throw new Error('解密失败，请检查私钥或密文')
    return decrypted
  },
} satisfies ToolModule
