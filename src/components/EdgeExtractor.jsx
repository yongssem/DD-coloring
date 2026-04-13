import { useState, useRef, useEffect, useCallback } from 'react'
import { extractEdges } from '../utils/edgeDetection'

// 선 추출 컴포넌트: 원본 → Canvas에서 엣지 검출 → 미리보기 + 슬라이더 조절
// MAX_SIZE: 캔버스 성능을 위해 이미지를 이 크기 이내로 리사이즈
const MAX_SIZE = 1024

export default function EdgeExtractor({ sourceImage, onExtracted, onBack }) {
  const canvasRef = useRef(null)
  const previewRef = useRef(null)
  const debounceRef = useRef(null)

  // 슬라이더 상태: 선 강도(threshold), 선 굵기(dilate), 배경 제거(bgRemove)
  const [threshold, setThreshold] = useState(80)
  const [dilateCount, setDilateCount] = useState(1)
  const [bgRemove, setBgRemove] = useState(30)
  const [processing, setProcessing] = useState(false)

  // 원본 이미지를 숨긴 canvas에 그려두기 (리사이즈 포함)
  const getSourceData = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !sourceImage) return null

    let { width, height } = sourceImage
    // 큰 이미지 리사이즈
    if (width > MAX_SIZE || height > MAX_SIZE) {
      const ratio = Math.min(MAX_SIZE / width, MAX_SIZE / height)
      width = Math.round(width * ratio)
      height = Math.round(height * ratio)
    }

    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(sourceImage, 0, 0, width, height)
    return ctx.getImageData(0, 0, width, height)
  }, [sourceImage])

  // 엣지 검출 실행 + 미리보기 업데이트
  const runExtraction = useCallback(() => {
    const imageData = getSourceData()
    if (!imageData) return

    setProcessing(true)

    // requestAnimationFrame으로 UI 블로킹 최소화
    requestAnimationFrame(() => {
      const result = extractEdges(imageData, {
        threshold,
        dilate: dilateCount,
        bgRemove,
      })

      const preview = previewRef.current
      if (preview) {
        preview.width = result.width
        preview.height = result.height
        preview.getContext('2d').putImageData(result, 0, 0)
      }
      setProcessing(false)
    })
  }, [getSourceData, threshold, dilateCount, bgRemove])

  // 슬라이더 변경 시 debounce 200ms로 재실행
  useEffect(() => {
    if (!sourceImage) return
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(runExtraction, 200)
    return () => clearTimeout(debounceRef.current)
  }, [runExtraction, sourceImage])

  // "이 도안으로 색칠하기" 버튼
  const handleConfirm = () => {
    const preview = previewRef.current
    if (!preview) return
    // 미리보기 캔버스의 ImageData를 부모에 전달
    const ctx = preview.getContext('2d')
    const data = ctx.getImageData(0, 0, preview.width, preview.height)
    onExtracted(data, preview.width, preview.height)
  }

  return (
    <div className="space-y-6">
      {/* 숨긴 원본 canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* 미리보기 */}
      <div className="relative bg-white rounded-3xl shadow-md overflow-hidden">
        <canvas
          ref={previewRef}
          className="w-full h-auto block"
        />
        {processing && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/60">
            <span className="text-2xl animate-spin">🖍️</span>
          </div>
        )}
      </div>

      {/* 슬라이더 3개 */}
      <div className="bg-white/70 rounded-3xl p-5 space-y-4 shadow-sm">
        <SliderRow
          label="✏️ 선 강도"
          value={threshold}
          onChange={setThreshold}
          min={20}
          max={200}
          helpMin="진하게"
          helpMax="약하게"
        />
        <SliderRow
          label="📏 선 굵기"
          value={dilateCount}
          onChange={setDilateCount}
          min={0}
          max={3}
          step={1}
          helpMin="얇게"
          helpMax="두껍게"
        />
        <SliderRow
          label="🧹 배경 제거"
          value={bgRemove}
          onChange={setBgRemove}
          min={0}
          max={100}
          helpMin="약하게"
          helpMax="강하게"
        />
      </div>

      {/* 버튼 */}
      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="flex-1 py-3 bg-white text-ink rounded-2xl text-lg font-semibold
                     shadow-sm hover:shadow-md active:scale-95 transition-all"
        >
          ← 다시 선택
        </button>
        <button
          onClick={handleConfirm}
          className="flex-1 py-3 bg-coral text-white rounded-2xl text-lg font-semibold
                     shadow-md hover:shadow-lg hover:brightness-105
                     active:scale-95 transition-all"
        >
          🖍️ 이 도안으로 색칠!
        </button>
      </div>
    </div>
  )
}

// 슬라이더 행 컴포넌트
function SliderRow({ label, value, onChange, min, max, step = 1, helpMin, helpMax }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="font-semibold text-ink">{label}</span>
        <span className="text-sm text-ink/50">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-coral"
      />
      <div className="flex justify-between text-xs text-ink/40">
        <span>{helpMin}</span>
        <span>{helpMax}</span>
      </div>
    </div>
  )
}
