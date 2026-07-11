// Flood Fill (페인트 버킷) — BFS 방식
// 클릭 지점과 유사한 색의 연결 영역을 채움
// boundaryMask가 주어지면 도안의 선을 경계로 인식해 선 안쪽만 채움

/**
 * @param {ImageData} imageData - 색칠 레이어의 이미지 데이터 (직접 수정됨)
 * @param {number} startX - 클릭 X 좌표
 * @param {number} startY - 클릭 Y 좌표
 * @param {[number,number,number,number]} fillColor - [R, G, B, A]
 * @param {Object} options
 * @param {number} options.tolerance - 색 유사도 허용 범위 (0~255)
 * @param {Uint8Array|null} options.boundaryMask - 픽셀당 1이면 경계(선). 경계에서 확장을 멈춤
 */
export function floodFill(imageData, startX, startY, fillColor, options = {}) {
  const { tolerance = 32, boundaryMask = null } = options
  const { data, width, height } = imageData

  startX = Math.round(startX)
  startY = Math.round(startY)
  if (startX < 0 || startY < 0 || startX >= width || startY >= height) return

  const startPos = startY * width + startX
  // 선 위를 클릭하면 무시
  if (boundaryMask && boundaryMask[startPos]) return

  const startIdx = startPos * 4
  const startColor = [data[startIdx], data[startIdx + 1], data[startIdx + 2], data[startIdx + 3]]

  // 이미 같은 색이면 무시
  if (colorsMatch(startColor, fillColor, 0)) return

  const visited = new Uint8Array(width * height)
  const stack = [startPos]

  while (stack.length > 0) {
    const pos = stack.pop()
    if (visited[pos]) continue
    visited[pos] = 1

    const idx = pos * 4

    // 경계(선) 픽셀: 선 아래까지 칠해서 흰 테두리를 없애되, 더 확장하지 않음
    if (boundaryMask && boundaryMask[pos]) {
      data[idx] = fillColor[0]
      data[idx + 1] = fillColor[1]
      data[idx + 2] = fillColor[2]
      data[idx + 3] = fillColor[3]
      continue
    }

    const currentColor = [data[idx], data[idx + 1], data[idx + 2], data[idx + 3]]
    if (!colorsMatch(currentColor, startColor, tolerance)) continue

    // 채우기
    data[idx] = fillColor[0]
    data[idx + 1] = fillColor[1]
    data[idx + 2] = fillColor[2]
    data[idx + 3] = fillColor[3]

    const x = pos % width
    const y = (pos - x) / width

    // 상하좌우 이웃 추가
    if (x > 0) stack.push(pos - 1)
    if (x < width - 1) stack.push(pos + 1)
    if (y > 0) stack.push(pos - width)
    if (y < height - 1) stack.push(pos + width)
  }
}

// 두 색이 tolerance 이내로 유사한지 판별
function colorsMatch(a, b, tolerance) {
  return (
    Math.abs(a[0] - b[0]) <= tolerance &&
    Math.abs(a[1] - b[1]) <= tolerance &&
    Math.abs(a[2] - b[2]) <= tolerance &&
    Math.abs(a[3] - b[3]) <= tolerance
  )
}
