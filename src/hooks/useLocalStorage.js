import { useState, useCallback } from 'react'

const STORAGE_KEY = 'ddalkak-coloring-gallery'
const MAX_ITEMS = 10

// localStorage 갤러리 CRUD 훅
export default function useLocalStorage() {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw).items || [] : []
    } catch {
      return []
    }
  })

  const save = useCallback((newItems) => {
    setItems(newItems)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: newItems }))
  }, [])

  // 새 작품 저장 (canvas → 썸네일 + 완성본)
  const addItem = useCallback((mergedCanvas, title = '') => {
    // 썸네일 생성 (200px 폭)
    const thumbCanvas = document.createElement('canvas')
    const scale = 200 / mergedCanvas.width
    thumbCanvas.width = 200
    thumbCanvas.height = Math.round(mergedCanvas.height * scale)
    thumbCanvas.getContext('2d').drawImage(mergedCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height)

    const newItem = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      thumbnail: thumbCanvas.toDataURL('image/jpeg', 0.6),
      fullImage: mergedCanvas.toDataURL('image/png'),
      title: title || `작품 ${new Date().toLocaleDateString('ko-KR')}`,
    }

    setItems((prev) => {
      let updated = [newItem, ...prev]
      // 최대 10개 — 초과 시 가장 오래된 것부터 삭제
      if (updated.length > MAX_ITEMS) {
        updated = updated.slice(0, MAX_ITEMS)
      }
      save(updated)
      return updated
    })

    return newItem
  }, [save])

  // 삭제
  const removeItem = useCallback((id) => {
    setItems((prev) => {
      const updated = prev.filter((item) => item.id !== id)
      save(updated)
      return updated
    })
  }, [save])

  // JSON 백업 내보내기
  const exportBackup = useCallback(() => {
    const blob = new Blob(
      [JSON.stringify({ items }, null, 2)],
      { type: 'application/json' }
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `뚝딱색칠공부_백업_${new Date().toLocaleDateString('ko-KR')}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }, [items])

  // JSON 백업 복구
  const importBackup = useCallback((file) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result)
        if (data.items && Array.isArray(data.items)) {
          save(data.items.slice(0, MAX_ITEMS))
        }
      } catch {
        // 파싱 실패 무시
      }
    }
    reader.readAsText(file)
  }, [save])

  return { items, addItem, removeItem, exportBackup, importBackup }
}
