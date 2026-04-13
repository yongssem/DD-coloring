import { useRef, useEffect, useState, useCallback } from 'react'
import { floodFill } from '../utils/floodFill'
import useCanvasHistory from '../hooks/useCanvasHistory'
import ToolPalette from './ToolPalette'

// 색칠 캔버스: 선 레이어(위) + 색칠 레이어(아래) 분리
// 선은 절대 지워지지 않고, 색칠만 아래에서 진행

export default function ColoringCanvas({ edgeData, canvasWidth, canvasHeight, onBack, onSaveToGallery }) {
  const colorRef = useRef(null)   // 색칠 레이어 (아래)
  const lineRef = useRef(null)    // 선 레이어 (위, 이벤트 수신)
  const isDrawing = useRef(false)
  const lastPos = useRef(null)

  const [tool, setTool] = useState('fill')
  const [color, setColor] = useState('#FF6B6B')
  const [brushSize, setBrushSize] = useState(10)
  const [, forceUpdate] = useState(0) // undo/redo 버튼 상태 갱신용

  const { pushSnapshot, undo, redo, canUndo, canRedo, clear } = useCanvasHistory()

  // 초기화: 선 레이어에 엣지 데이터 그리기, 색칠 레이어는 흰색
  useEffect(() => {
    const colorCanvas = colorRef.current
    const lineCanvas = lineRef.current
    if (!colorCanvas || !lineCanvas || !edgeData) return

    colorCanvas.width = canvasWidth
    colorCanvas.height = canvasHeight
    lineCanvas.width = canvasWidth
    lineCanvas.height = canvasHeight

    // 색칠 레이어: 흰색으로 초기화
    const colorCtx = colorCanvas.getContext('2d')
    colorCtx.fillStyle = '#FFFFFF'
    colorCtx.fillRect(0, 0, canvasWidth, canvasHeight)

    // 선 레이어: 엣지 데이터를 그리되, 흰색 부분은 투명하게
    const lineCtx = lineCanvas.getContext('2d')
    const lineData = lineCtx.createImageData(canvasWidth, canvasHeight)
    for (let i = 0; i < edgeData.data.length; i += 4) {
      const isBlack = edgeData.data[i] === 0 && edgeData.data[i + 1] === 0 && edgeData.data[i + 2] === 0
      if (isBlack) {
        lineData.data[i] = 0
        lineData.data[i + 1] = 0
        lineData.data[i + 2] = 0
        lineData.data[i + 3] = 255
      } else {
        // 흰색 부분은 투명
        lineData.data[i + 3] = 0
      }
    }
    lineCtx.putImageData(lineData, 0, 0)

    clear()
  }, [edgeData, canvasWidth, canvasHeight, clear])

  // 캔버스 좌표 계산 (CSS 크기 vs 실제 해상도 보정)
  const getCanvasPos = useCallback((e) => {
    const canvas = lineRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height

    let clientX, clientY
    if (e.touches) {
      clientX = e.touches[0].clientX
      clientY = e.touches[0].clientY
    } else {
      clientX = e.clientX
      clientY = e.clientY
    }

    return {
      x: Math.round((clientX - rect.left) * scaleX),
      y: Math.round((clientY - rect.top) * scaleY),
    }
  }, [])

  // 브러시/지우개 그리기
  const drawAt = useCallback((x, y) => {
    const ctx = colorRef.current?.getContext('2d')
    if (!ctx) return
    ctx.beginPath()
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2)
    ctx.fillStyle = tool === 'eraser' ? '#FFFFFF' : color
    ctx.fill()
  }, [brushSize, color, tool])

  // 두 점 사이를 보간해서 끊김 방지
  const drawLine = useCallback((from, to) => {
    const dx = to.x - from.x
    const dy = to.y - from.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    const steps = Math.max(1, Math.ceil(dist / (brushSize / 3)))
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      drawAt(from.x + dx * t, from.y + dy * t)
    }
  }, [drawAt, brushSize])

  // 포인터 시작
  const handleStart = useCallback((e) => {
    e.preventDefault()
    const pos = getCanvasPos(e)
    if (!pos) return

    if (tool === 'fill') {
      // 페인트 버킷: 색칠 레이어에서 flood fill
      const ctx = colorRef.current.getContext('2d')
      pushSnapshot(colorRef.current)
      const imgData = ctx.getImageData(0, 0, canvasWidth, canvasHeight)
      const hex = color
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      floodFill(imgData, pos.x, pos.y, [r, g, b, 255])
      ctx.putImageData(imgData, 0, 0)
      forceUpdate((n) => n + 1)
    } else {
      // 브러시/지우개 시작
      pushSnapshot(colorRef.current)
      isDrawing.current = true
      lastPos.current = pos
      drawAt(pos.x, pos.y)
    }
  }, [tool, color, getCanvasPos, pushSnapshot, drawAt, canvasWidth, canvasHeight])

  // 포인터 이동
  const handleMove = useCallback((e) => {
    e.preventDefault()
    if (!isDrawing.current) return
    const pos = getCanvasPos(e)
    if (!pos) return
    if (lastPos.current) {
      drawLine(lastPos.current, pos)
    }
    lastPos.current = pos
  }, [getCanvasPos, drawLine])

  // 포인터 끝
  const handleEnd = useCallback(() => {
    isDrawing.current = false
    lastPos.current = null
    forceUpdate((n) => n + 1)
  }, [])

  const handleUndo = () => {
    undo(colorRef.current)
    forceUpdate((n) => n + 1)
  }
  const handleRedo = () => {
    redo(colorRef.current)
    forceUpdate((n) => n + 1)
  }

  // 합성 이미지 반환 (저장용): 색칠 + 선 합치기
  const getMergedCanvas = useCallback(() => {
    const merged = document.createElement('canvas')
    merged.width = canvasWidth
    merged.height = canvasHeight
    const ctx = merged.getContext('2d')
    ctx.drawImage(colorRef.current, 0, 0)
    ctx.drawImage(lineRef.current, 0, 0)
    return merged
  }, [canvasWidth, canvasHeight])

  // 도안만(선만) 다운로드
  const downloadOutline = () => {
    const a = document.createElement('a')
    // 선 레이어를 흰 배경 위에 합성
    const tmp = document.createElement('canvas')
    tmp.width = canvasWidth
    tmp.height = canvasHeight
    const ctx = tmp.getContext('2d')
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)
    ctx.drawImage(lineRef.current, 0, 0)
    a.href = tmp.toDataURL('image/png')
    a.download = '뚝딱색칠공부_도안.png'
    a.click()
  }

  // 완성본 다운로드
  const downloadComplete = () => {
    const merged = getMergedCanvas()
    const a = document.createElement('a')
    a.href = merged.toDataURL('image/png')
    a.download = '뚝딱색칠공부_완성.png'
    a.click()
  }

  return (
    <div className="space-y-4">
      {/* 캔버스 영역 — 두 레이어 겹치기 */}
      <div className="relative bg-white rounded-3xl shadow-md overflow-hidden">
        {/* 색칠 레이어 (아래) */}
        <canvas
          ref={colorRef}
          className="w-full h-auto block"
        />
        {/* 선 레이어 (위, 이벤트 수신) */}
        <canvas
          ref={lineRef}
          className="absolute inset-0 w-full h-full"
          style={{ touchAction: 'none' }}
          onPointerDown={handleStart}
          onPointerMove={handleMove}
          onPointerUp={handleEnd}
          onPointerLeave={handleEnd}
        />
      </div>

      {/* 도구 팔레트 */}
      <ToolPalette
        tool={tool}
        onToolChange={setTool}
        color={color}
        onColorChange={setColor}
        brushSize={brushSize}
        onBrushSizeChange={setBrushSize}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={canUndo()}
        canRedo={canRedo()}
      />

      {/* 하단 버튼 */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onBack}
          className="py-3 bg-white text-ink rounded-2xl font-semibold
                     shadow-sm hover:shadow-md active:scale-95 transition-all"
        >
          ← 처음으로
        </button>
        <button
          onClick={downloadOutline}
          className="py-3 bg-white text-ink rounded-2xl font-semibold
                     shadow-sm hover:shadow-md active:scale-95 transition-all"
        >
          📄 도안 저장
        </button>
        <button
          onClick={downloadComplete}
          className="py-3 bg-mint text-ink rounded-2xl font-semibold
                     shadow-md hover:shadow-lg active:scale-95 transition-all"
        >
          💾 PNG 저장
        </button>
        <button
          onClick={() => onSaveToGallery?.(getMergedCanvas())}
          className="py-3 bg-coral text-white rounded-2xl font-semibold
                     shadow-md hover:shadow-lg hover:brightness-105
                     active:scale-95 transition-all"
        >
          🖼️ 갤러리 저장
        </button>
      </div>
    </div>
  )
}
