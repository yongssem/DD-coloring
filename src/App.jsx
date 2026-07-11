import { useState, useRef } from 'react'
import Footer from './components/Footer'
import ImageUploader from './components/ImageUploader'
import EdgeExtractor from './components/EdgeExtractor'
import ColoringCanvas from './components/ColoringCanvas'
import Gallery from './components/Gallery'
import useLocalStorage from './hooks/useLocalStorage'
import { loadImage, imageToImageData } from './utils/imageHelpers'

// 앱 플로우: upload → extract → color, 별도 갤러리 탭
// 갤러리에서 "이어서" 선택 시 저장된 레이어를 복원해 color 단계로 진입
function App() {
  const [step, setStep] = useState('upload')
  const [tab, setTab] = useState('create') // create | gallery
  const [sourceImage, setSourceImage] = useState(null)
  const [edgeData, setEdgeData] = useState(null)
  const [resumeColorData, setResumeColorData] = useState(null) // 이어서 색칠용 색칠 레이어
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const { items, addItem, removeItem, exportBackup, importBackup } = useLocalStorage()

  const showToast = (msg) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 2500)
  }

  const handleImageLoad = (img) => {
    setSourceImage(img)
    setStep('extract')
  }

  const handleExtracted = (imageData, width, height) => {
    setEdgeData({ imageData, width, height })
    setResumeColorData(null) // 새 도안은 흰 캔버스에서 시작
    setStep('color')
  }

  const handleBack = () => {
    setStep('upload')
    setSourceImage(null)
    setEdgeData(null)
    setResumeColorData(null)
  }

  // 갤러리에 저장 (선/색 레이어 분리 저장)
  const handleSaveToGallery = (canvases) => {
    const result = addItem(canvases)
    if (!result.ok) {
      showToast('😢 저장 공간이 부족해요. 갤러리에서 오래된 작품을 지워주세요')
    } else if (result.trimmed) {
      showToast('🖼️ 저장했어요! (가장 오래된 작품은 지워졌어요)')
    } else {
      showToast('🖼️ 갤러리에 저장했어요!')
    }
  }

  // 갤러리에서 이어서 색칠하기 — 저장된 두 레이어를 복원
  const handleResume = async (item) => {
    try {
      const [lineImg, colorImg] = await Promise.all([
        loadImage(item.lineImage),
        loadImage(item.colorImage),
      ])
      setEdgeData({
        imageData: imageToImageData(lineImg),
        width: lineImg.width,
        height: lineImg.height,
      })
      setResumeColorData(imageToImageData(colorImg))
      setSourceImage(null)
      setStep('color')
      setTab('create')
    } catch {
      showToast('😢 작품을 불러오지 못했어요')
    }
  }

  // 탭 전환 시 색칠 중이면 경고 없이 유지 (돌아올 수 있도록)
  const showCreate = tab === 'create'
  const showGallery = tab === 'gallery'

  return (
    <div className="flex flex-col min-h-svh bg-cream">
      {/* 헤더 */}
      <header className="pt-6 pb-2 text-center">
        <h1 className="text-3xl font-bold text-ink">
          🖍️ 뚝딱색칠공부
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          사진을 올리면 색칠공부 도안으로 만들어줘요
        </p>

        {/* 탭 네비게이션 */}
        <div className="flex gap-2 justify-center mt-4">
          <button
            onClick={() => setTab('create')}
            className={`px-5 py-2 rounded-2xl font-semibold text-sm transition-all
              ${showCreate
                ? 'bg-coral text-white shadow-md'
                : 'bg-white/70 text-ink/60 hover:bg-white'
              }`}
          >
            🖍️ 색칠하기
          </button>
          <button
            onClick={() => setTab('gallery')}
            className={`px-5 py-2 rounded-2xl font-semibold text-sm transition-all
              ${showGallery
                ? 'bg-coral text-white shadow-md'
                : 'bg-white/70 text-ink/60 hover:bg-white'
              }`}
          >
            🖼️ 갤러리 {items.length > 0 && `(${items.length})`}
          </button>
        </div>
      </header>

      {/* 알림 토스트 */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50
                        bg-ink text-white px-6 py-3 rounded-2xl shadow-lg
                        text-sm font-semibold animate-bounce">
          {toast}
        </div>
      )}

      {/* 메인 콘텐츠 */}
      <main className="flex-1 px-4 pb-4 max-w-lg mx-auto w-full">
        {showCreate && (
          <>
            {step === 'upload' && (
              <ImageUploader onImageLoad={handleImageLoad} />
            )}

            {step === 'extract' && sourceImage && (
              <EdgeExtractor
                sourceImage={sourceImage}
                onExtracted={handleExtracted}
                onBack={handleBack}
              />
            )}

            {step === 'color' && edgeData && (
              <ColoringCanvas
                edgeData={edgeData.imageData}
                canvasWidth={edgeData.width}
                canvasHeight={edgeData.height}
                initialColorData={resumeColorData}
                onBack={handleBack}
                onSaveToGallery={handleSaveToGallery}
              />
            )}
          </>
        )}

        {showGallery && (
          <Gallery
            items={items}
            onRemove={removeItem}
            onResume={handleResume}
            onExport={exportBackup}
            onImport={importBackup}
          />
        )}
      </main>

      <Footer />
    </div>
  )
}

export default App
