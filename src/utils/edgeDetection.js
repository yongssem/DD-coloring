// Canvas 기반 엣지 검출 파이프라인
// Grayscale → Gaussian Blur → Sobel → Threshold → Dilate → 반전(흰 배경 + 검은 선)

/**
 * 메인 함수: 이미지 데이터를 받아 선 추출 결과를 반환
 * @param {ImageData} imageData - 원본 이미지 데이터
 * @param {Object} options
 * @param {number} options.threshold - 선 강도 (0~255, 낮을수록 더 많은 선 검출)
 * @param {number} options.dilate - 선 굵기 (0~3, dilate 반복 횟수)
 * @param {number} options.bgRemove - 배경 제거 강도 (0~255)
 * @returns {ImageData} 선 추출 결과
 */
export function extractEdges(imageData, { threshold = 80, dilate = 1, bgRemove = 30 } = {}) {
  const { width, height } = imageData
  const src = imageData.data

  // 1단계: 그레이스케일 변환
  const gray = toGrayscale(src, width, height)

  // 2단계: 가우시안 블러 (노이즈 제거)
  const blurred = gaussianBlur(gray, width, height)

  // 3단계: Sobel 엣지 검출
  const edges = sobelEdge(blurred, width, height)

  // 4단계: threshold 이진화 + 배경 제거
  const binary = applyThreshold(edges, threshold, bgRemove, blurred, width, height)

  // 5단계: dilate (선 굵기 조절)
  const dilated = applyDilate(binary, width, height, dilate)

  // 6단계: 반전 — 흰 배경 + 검은 선 (색칠공부 스타일)
  const result = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    const isEdge = dilated[i] === 255
    const idx = i * 4
    result[idx] = isEdge ? 0 : 255     // R
    result[idx + 1] = isEdge ? 0 : 255 // G
    result[idx + 2] = isEdge ? 0 : 255 // B
    result[idx + 3] = 255              // A
  }

  return new ImageData(result, width, height)
}

// 그레이스케일 변환 (luminance 공식)
function toGrayscale(data, width, height) {
  const gray = new Float32Array(width * height)
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4
    gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]
  }
  return gray
}

// 3x3 가우시안 블러
function gaussianBlur(gray, width, height) {
  const kernel = [1, 2, 1, 2, 4, 2, 1, 2, 1]
  const kernelSum = 16
  const result = new Float32Array(width * height)

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let sum = 0
      let ki = 0
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          sum += gray[(y + ky) * width + (x + kx)] * kernel[ki++]
        }
      }
      result[y * width + x] = sum / kernelSum
    }
  }
  return result
}

// Sobel 엣지 검출 — X/Y 방향 gradient 합산
function sobelEdge(gray, width, height) {
  const gx = [-1, 0, 1, -2, 0, 2, -1, 0, 1]
  const gy = [-1, -2, -1, 0, 0, 0, 1, 2, 1]
  const edges = new Float32Array(width * height)

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let sumX = 0
      let sumY = 0
      let ki = 0
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const val = gray[(y + ky) * width + (x + kx)]
          sumX += val * gx[ki]
          sumY += val * gy[ki]
          ki++
        }
      }
      edges[y * width + x] = Math.sqrt(sumX * sumX + sumY * sumY)
    }
  }
  return edges
}

// threshold 이진화 + 배경 제거 (밝은 영역 약화)
function applyThreshold(edges, threshold, bgRemove, gray, width, height) {
  const binary = new Uint8Array(width * height)
  for (let i = 0; i < width * height; i++) {
    // 배경 제거: 원본이 너무 밝으면(배경) 엣지 약화
    const brightness = gray[i]
    const edgeVal = edges[i]
    const adjusted = brightness > (255 - bgRemove) ? edgeVal * 0.3 : edgeVal
    binary[i] = adjusted > threshold ? 255 : 0
  }
  return binary
}

// Dilate — 선 굵기 확장 (iterations만큼 반복)
function applyDilate(binary, width, height, iterations) {
  let current = binary
  for (let iter = 0; iter < iterations; iter++) {
    const next = new Uint8Array(width * height)
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x
        if (
          current[idx] === 255 ||
          current[idx - 1] === 255 ||
          current[idx + 1] === 255 ||
          current[(y - 1) * width + x] === 255 ||
          current[(y + 1) * width + x] === 255
        ) {
          next[idx] = 255
        }
      }
    }
    current = next
  }
  return current
}
