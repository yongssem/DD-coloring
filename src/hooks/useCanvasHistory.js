import { useRef, useCallback } from 'react'

// Undo/Redo 훅 — 캔버스 ImageData 스냅샷을 최대 MAX_HISTORY개 보관
const MAX_HISTORY = 20

export default function useCanvasHistory() {
  const undoStack = useRef([])
  const redoStack = useRef([])

  // 현재 상태를 스냅샷으로 저장 (액션 직전 호출)
  const pushSnapshot = useCallback((canvas) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height)
    undoStack.current.push(snapshot)
    if (undoStack.current.length > MAX_HISTORY) {
      undoStack.current.shift()
    }
    // 새 액션이 들어오면 redo 스택 초기화
    redoStack.current = []
  }, [])

  // Undo: 직전 스냅샷 복원
  const undo = useCallback((canvas) => {
    if (!canvas || undoStack.current.length === 0) return false
    const ctx = canvas.getContext('2d')
    // 현재 상태를 redo에 저장
    redoStack.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
    // 이전 상태 복원
    const snapshot = undoStack.current.pop()
    ctx.putImageData(snapshot, 0, 0)
    return true
  }, [])

  // Redo: undo한 것 되돌리기
  const redo = useCallback((canvas) => {
    if (!canvas || redoStack.current.length === 0) return false
    const ctx = canvas.getContext('2d')
    // 현재 상태를 undo에 저장
    undoStack.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
    // redo 상태 복원
    const snapshot = redoStack.current.pop()
    ctx.putImageData(snapshot, 0, 0)
    return true
  }, [])

  const canUndo = useCallback(() => undoStack.current.length > 0, [])
  const canRedo = useCallback(() => redoStack.current.length > 0, [])

  // 히스토리 초기화 (새 도안 시작 시)
  const clear = useCallback(() => {
    undoStack.current = []
    redoStack.current = []
  }, [])

  return { pushSnapshot, undo, redo, canUndo, canRedo, clear }
}
