import { useRef } from 'react'
import { mergeToDataURL } from '../utils/imageHelpers'

// 갤러리: 저장된 색칠 작품 썸네일 그리드 + 이어 색칠 + 삭제 + 다운로드 + JSON 백업/복구
export default function Gallery({ items, onRemove, onResume, onExport, onImport }) {
  const importRef = useRef(null)

  const handleDownload = async (item) => {
    let href
    if (item.lineImage && item.colorImage) {
      // 저장된 두 레이어를 합성해서 완성본 생성
      href = await mergeToDataURL(item.colorImage, item.lineImage)
    } else if (item.fullImage) {
      // 구버전 저장 형식 호환
      href = item.fullImage
    } else {
      return
    }
    const a = document.createElement('a')
    a.href = href
    a.download = `${item.title}.png`
    a.click()
  }

  const handleImportFile = (e) => {
    const file = e.target.files[0]
    if (file) onImport(file)
    e.target.value = ''
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-5xl mb-4">🖼️</p>
        <p className="text-ink/50 text-lg">아직 저장한 작품이 없어요</p>
        <p className="text-ink/40 text-sm mt-1">색칠 완성 후 "갤러리에 저장"을 눌러보세요</p>

        {/* 백업 복구 버튼 */}
        <button
          onClick={() => importRef.current?.click()}
          className="mt-6 px-5 py-2 bg-white text-ink/70 rounded-2xl text-sm
                     shadow-sm hover:shadow-md active:scale-95 transition-all"
        >
          📥 백업 불러오기
        </button>
        <input
          ref={importRef}
          type="file"
          accept=".json"
          onChange={handleImportFile}
          className="hidden"
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 썸네일 그리드 */}
      <div className="grid grid-cols-2 gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl shadow-sm overflow-hidden group"
          >
            <img
              src={item.thumbnail}
              alt={item.title}
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="p-2">
              <p className="text-sm font-semibold text-ink truncate">{item.title}</p>
              <p className="text-xs text-ink/40">
                {new Date(item.createdAt).toLocaleDateString('ko-KR')}
              </p>
              <div className="flex gap-1 mt-2">
                {/* 이어서 색칠 (레이어가 저장된 작품만) */}
                {item.lineImage && item.colorImage && (
                  <button
                    onClick={() => onResume(item)}
                    className="flex-1 py-1.5 bg-coral/80 text-white rounded-xl text-xs font-semibold
                               hover:bg-coral active:scale-95 transition-all"
                  >
                    🖍️ 이어서
                  </button>
                )}
                <button
                  onClick={() => handleDownload(item)}
                  className="flex-1 py-1.5 bg-mint/50 text-ink rounded-xl text-xs font-semibold
                             hover:bg-mint active:scale-95 transition-all"
                >
                  💾 저장
                </button>
                <button
                  onClick={() => onRemove(item.id)}
                  className="py-1.5 px-3 bg-red-100 text-red-500 rounded-xl text-xs font-semibold
                             hover:bg-red-200 active:scale-95 transition-all"
                >
                  🗑️
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 백업/복구 버튼 */}
      <div className="flex gap-3">
        <button
          onClick={onExport}
          className="flex-1 py-3 bg-white text-ink rounded-2xl text-sm font-semibold
                     shadow-sm hover:shadow-md active:scale-95 transition-all"
        >
          📤 백업 내보내기
        </button>
        <button
          onClick={() => importRef.current?.click()}
          className="flex-1 py-3 bg-white text-ink rounded-2xl text-sm font-semibold
                     shadow-sm hover:shadow-md active:scale-95 transition-all"
        >
          📥 백업 불러오기
        </button>
        <input
          ref={importRef}
          type="file"
          accept=".json"
          onChange={handleImportFile}
          className="hidden"
        />
      </div>
    </div>
  )
}
