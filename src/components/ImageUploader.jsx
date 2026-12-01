import { useState, useRef, useCallback } from 'react'

// 이미지 입력 3가지: 파일 선택, 카메라 촬영, 드래그앤드롭
export default function ImageUploader({ onImageLoad }) {
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState('')
  const loadIdRef = useRef(0)
  const fileInputRef = useRef(null)
  const cameraInputRef = useRef(null)

  // 파일 → Image 객체로 변환 후 부모에 전달
  const handleFile = useCallback((file) => {
    if (!file) return
    const loadId = ++loadIdRef.current
    setError('')

    const showError = () => {
      if (loadId === loadIdRef.current) {
        setError('사진을 열 수 없어요. 다른 이미지 파일을 선택해 주세요.')
      }
    }

    if (!file.type.startsWith('image/')) {
      showError()
      return
    }

    const reader = new FileReader()
    reader.onerror = showError
    reader.onload = () => {
      if (loadId !== loadIdRef.current) return
      const img = new Image()
      img.onerror = showError
      img.onload = () => {
        if (loadId === loadIdRef.current) onImageLoad(img)
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  }, [onImageLoad])

  const handleFileChange = (e) => {
    handleFile(e.target.files[0])
    e.target.value = ''
  }

  // 드래그앤드롭 핸들러
  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }
  const handleDragLeave = () => setIsDragging(false)
  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        border-3 border-dashed rounded-3xl p-8 text-center
        transition-colors duration-200
        ${isDragging
          ? 'border-coral bg-coral/10'
          : 'border-ink/20 bg-white/50'
        }
      `}
    >
      <p className="text-5xl mb-4">📷</p>
      <p className="text-ink/70 mb-6 text-lg">
        사진을 여기에 끌어다 놓거나
      </p>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        {/* 파일 선택 버튼 */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-6 py-3 bg-coral text-white rounded-2xl text-lg font-semibold
                     shadow-md hover:shadow-lg hover:brightness-105
                     active:scale-95 transition-all"
        >
          📁 사진 선택
        </button>

        {/* 카메라 촬영 버튼 (모바일) */}
        <button
          onClick={() => cameraInputRef.current?.click()}
          className="px-6 py-3 bg-mint text-ink rounded-2xl text-lg font-semibold
                     shadow-md hover:shadow-lg hover:brightness-105
                     active:scale-95 transition-all"
        >
          📸 카메라 촬영
        </button>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-semibold text-ink">{error}</p>}

      {/* 숨겨진 file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  )
}
