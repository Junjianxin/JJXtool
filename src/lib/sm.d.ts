declare module 'sm-crypto' {
  export const sm2: {
    generateKeyPairHex: () => { publicKey: string; privateKey: string }
    doEncrypt: (msg: string, publicKey: string, cipherMode?: number) => string
    doDecrypt: (encryptData: string, privateKey: string, cipherMode?: number) => string
  }
  export function sm3(msg: string): string
  export const sm4: {
    encrypt: (
      msg: string,
      key: string,
      options?: { mode?: string; iv?: string; padding?: string; output?: string },
    ) => string
    decrypt: (
      encryptData: string,
      key: string,
      options?: { mode?: string; iv?: string; padding?: string; output?: string },
    ) => string
  }
}
