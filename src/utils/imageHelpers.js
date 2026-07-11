// 이미지 로드/변환 헬퍼 — 갤러리 저장본 복원과 다운로드 합성에 사용

/** data URL → HTMLImageElement */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('이미지 로드 실패'))
    img.src = src
  })
}

/** HTMLImageElement → ImageData */
export function imageToImageData(img) {
  const canvas = document.createElement('canvas')
  canvas.width = img.width
  canvas.height = img.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)
  return ctx.getImageData(0, 0, img.width, img.height)
}

/** 색칠 레이어 + 선 레이어를 합성한 PNG data URL 반환 */
export async function mergeToDataURL(colorSrc, lineSrc) {
  const [colorImg, lineImg] = await Promise.all([loadImage(colorSrc), loadImage(lineSrc)])
  const canvas = document.createElement('canvas')
  canvas.width = colorImg.width
  canvas.height = colorImg.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(colorImg, 0, 0)
  ctx.drawImage(lineImg, 0, 0)
  return canvas.toDataURL('image/png')
}
