import { useState, useCallback } from 'react'

const STORAGE_KEY = 'ddalkak-coloring-gallery'
const MAX_ITEMS = 10

// localStorage 갤러리 CRUD 훅
// 작품은 선 레이어(lineImage) + 색칠 레이어(colorImage)를 분리 저장 → 이어서 색칠 가능
// 완성본은 다운로드 시점에 두 레이어를 합성해서 생성 (저장 공간 절약)
export default function useLocalStorage() {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw).items || [] : []
    } catch {
      return []
    }
  })

  // localStorage에 기록 — 용량 초과 등 실패 시 false 반환
  const persist = useCallback((newItems) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: newItems }))
      return true
    } catch {
      return false
    }
  }, [])

  /**
   * 새 작품 저장
   * @param {{merged: HTMLCanvasElement, lineCanvas: HTMLCanvasElement, colorCanvas: HTMLCanvasElement}} canvases
   * @returns {{ok: boolean, trimmed: boolean}} ok=false면 저장 공간 부족
   */
  const addItem = useCallback(({ merged, lineCanvas, colorCanvas }, title = '') => {
    // 썸네일 생성 (200px 폭)
    const thumbCanvas = document.createElement('canvas')
    const scale = 200 / merged.width
    thumbCanvas.width = 200
    thumbCanvas.height = Math.round(merged.height * scale)
    thumbCanvas.getContext('2d').drawImage(merged, 0, 0, thumbCanvas.width, thumbCanvas.height)

    const newItem = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      title: title || `작품 ${new Date().toLocaleDateString('ko-KR')}`,
      thumbnail: thumbCanvas.toDataURL('image/jpeg', 0.6),
      lineImage: lineCanvas.toDataURL('image/png'),   // 투명 배경 + 검은 선
      colorImage: colorCanvas.toDataURL('image/png'), // 색칠 레이어
    }

    const trimmed = items.length >= MAX_ITEMS
    const updated = [newItem, ...items].slice(0, MAX_ITEMS)

    if (!persist(updated)) {
      return { ok: false, trimmed: false }
    }
    setItems(updated)
    return { ok: true, trimmed }
  }, [items, persist])

  // 삭제
  const removeItem = useCallback((id) => {
    const updated = items.filter((item) => item.id !== id)
    persist(updated)
    setItems(updated)
  }, [items, persist])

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
          const restored = data.items.slice(0, MAX_ITEMS)
          persist(restored)
          setItems(restored)
        }
      } catch {
        // 파싱 실패 무시
      }
    }
    reader.readAsText(file)
  }, [persist])

  return { items, addItem, removeItem, exportBackup, importBackup }
}
