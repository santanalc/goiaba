const LADO = 1280 // chega para ver cor; mais que isso só pesa no envio

/** Reduz no próprio aparelho. Redesenhar também tira o que a câmera anexa ao arquivo, como o lugar e a hora. */
export async function reduzir(arquivo: File): Promise<string> {
  const url = URL.createObjectURL(arquivo)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const escala = Math.min(1, LADO / Math.max(img.naturalWidth, img.naturalHeight))
    const tela = document.createElement('canvas')
    tela.width = Math.max(1, Math.round(img.naturalWidth * escala))
    tela.height = Math.max(1, Math.round(img.naturalHeight * escala))
    const c = tela.getContext('2d')!
    c.fillStyle = '#fff' // um PNG transparente viraria preto
    c.fillRect(0, 0, tela.width, tela.height)
    c.drawImage(img, 0, 0, tela.width, tela.height)
    return tela.toDataURL('image/jpeg', 0.9)
  } finally { URL.revokeObjectURL(url) }
}
