import { useState } from 'react'
import Footer from './components/Footer'
import ImageUploader from './components/ImageUploader'
import EdgeExtractor from './components/EdgeExtractor'
import ColoringCanvas from './components/ColoringCanvas'
import Gallery from './components/Gallery'
import useLocalStorage from './hooks/useLocalStorage'

const updates = [
  { date: '2026-12-02', items: ['첫 화면에서 업데이트 날짜와 내역을 볼 수 있어요.', '열 수 없는 사진을 선택하면 다른 사진을 고르도록 안내해요.', '앱에 쓰는 라이브러리에 보안 패치를 적용했어요.'] },
  { date: '2026-04-14', items: ['사진을 색칠 도안으로 바꾸고, 완성한 작품을 갤러리에 저장할 수 있게 됐어요.'] },
]

// 앱 플로우: upload → extract → color, 별도 갤러리 탭
function App() {
  const [step, setStep] = useState('upload')
  const [tab, setTab] = useState('create') // create | gallery
  const [sourceImage, setSourceImage] = useState(null)
  const [edgeData, setEdgeData] = useState(null)
  const [saveMsg, setSaveMsg] = useState('')

  const { items, addItem, removeItem, exportBackup, importBackup } = useLocalStorage()

  const handleImageLoad = (img) => {
    setSourceImage(img)
    setStep('extract')
  }

  const handleExtracted = (imageData, width, height) => {
    setEdgeData({ imageData, width, height })
    setStep('color')
  }

  const handleBack = () => {
    setStep('upload')
    setSourceImage(null)
    setEdgeData(null)
  }

  // 갤러리에 저장
  const handleSaveToGallery = (mergedCanvas) => {
    addItem(mergedCanvas)
    setSaveMsg('🖼️ 갤러리에 저장했어요!')
    setTimeout(() => setSaveMsg(''), 2000)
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
        {showCreate && step === 'upload' && (
          <details className="mx-auto mt-3 w-fit max-w-[calc(100%-2rem)] rounded-2xl border border-ink/15 bg-white/70 px-3 text-sm text-ink">
            <summary className="cursor-pointer rounded-lg py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
              업데이트 내역 · <time dateTime={updates[0].date}>{updates[0].date}</time>
            </summary>
            <ol className="space-y-3 border-t border-ink/15 py-2 text-left">
              {updates.map(({ date, items }, index) => (
                <li key={date}>
                  {index > 0 && <time className="font-semibold" dateTime={date}>{date}</time>}
                  <ul className="ml-4 list-disc space-y-1">
                    {items.map(item => <li key={item}>{item}</li>)}
                  </ul>
                </li>
              ))}
            </ol>
          </details>
        )}
      </header>

      {/* 저장 알림 토스트 */}
      {saveMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50
                        bg-ink text-white px-6 py-3 rounded-2xl shadow-lg
                        text-sm font-semibold animate-bounce">
          {saveMsg}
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
