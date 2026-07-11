// 색칠 도구 팔레트: 도구 선택 + 12색 팔레트 + 커스텀 색 + 브러시 크기

// 기본 12색 (파스텔 + 기본색 혼합 — 아이들 친화적)
const PALETTE = [
  '#FF6B6B', '#FF9A8B', '#FFC078', '#FFD93D',
  '#A8E6CF', '#6BCB77', '#4ECDC4', '#45B7D1',
  '#7C83FD', '#B983FF', '#F78FB3', '#95654A',
]

// 브러시 크기 옵션
const BRUSH_SIZES = [
  { label: '가늘게', size: 4 },
  { label: '보통', size: 10 },
  { label: '굵게', size: 20 },
]

export default function ToolPalette({
  tool,           // 'fill' | 'brush' | 'eraser'
  onToolChange,
  color,
  onColorChange,
  brushSize,
  onBrushSizeChange,
  onUndo,
  onRedo,
  onClearAll,
  canUndo,
  canRedo,
}) {
  return (
    <div className="bg-white/70 rounded-3xl p-4 space-y-4 shadow-sm">
      {/* 도구 선택 + Undo/Redo */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <ToolButton
            active={tool === 'fill'}
            onClick={() => onToolChange('fill')}
            label="🪣"
            title="채우기"
          />
          <ToolButton
            active={tool === 'brush'}
            onClick={() => onToolChange('brush')}
            label="🖌️"
            title="브러시"
          />
          <ToolButton
            active={tool === 'eraser'}
            onClick={() => onToolChange('eraser')}
            label="🧽"
            title="지우개"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={onUndo}
            title="되돌리기"
            className={`w-10 h-10 rounded-xl text-lg transition-all
              ${canUndo ? 'bg-white shadow-sm hover:shadow-md active:scale-95' : 'bg-gray-100 text-ink/30'}`}
          >
            ↩️
          </button>
          <button
            onClick={onRedo}
            title="다시 실행"
            className={`w-10 h-10 rounded-xl text-lg transition-all
              ${canRedo ? 'bg-white shadow-sm hover:shadow-md active:scale-95' : 'bg-gray-100 text-ink/30'}`}
          >
            ↪️
          </button>
          <button
            onClick={onClearAll}
            title="전체 지우기"
            className="w-10 h-10 rounded-xl text-lg bg-white shadow-sm
                       hover:shadow-md active:scale-95 transition-all"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* 브러시 크기 (brush/eraser일 때만) */}
      {(tool === 'brush' || tool === 'eraser') && (
        <div className="flex gap-2 justify-center">
          {BRUSH_SIZES.map((bs) => (
            <button
              key={bs.size}
              onClick={() => onBrushSizeChange(bs.size)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all
                ${brushSize === bs.size
                  ? 'bg-coral text-white shadow-md'
                  : 'bg-white text-ink/70 shadow-sm hover:shadow-md'
                }`}
            >
              {bs.label}
            </button>
          ))}
        </div>
      )}

      {/* 색상 팔레트 (eraser가 아닐 때) */}
      {tool !== 'eraser' && (
        <div className="flex flex-wrap gap-2 justify-center">
          {PALETTE.map((c) => (
            <button
              key={c}
              onClick={() => onColorChange(c)}
              className={`w-9 h-9 rounded-full transition-all border-2
                ${color === c
                  ? 'border-ink scale-110 shadow-md'
                  : 'border-transparent hover:scale-105'
                }`}
              style={{ backgroundColor: c }}
            />
          ))}
          {/* 커스텀 색 picker */}
          <label
            className={`w-9 h-9 rounded-full border-2 border-dashed border-ink/30
                        flex items-center justify-center cursor-pointer
                        hover:border-ink/50 transition-all overflow-hidden relative`}
          >
            <span className="text-sm">+</span>
            <input
              type="color"
              value={color}
              onChange={(e) => onColorChange(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
          </label>
        </div>
      )}
    </div>
  )
}

// 도구 버튼 (재사용)
function ToolButton({ active, onClick, label, title }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`w-12 h-12 rounded-xl text-xl transition-all
        ${active
          ? 'bg-coral text-white shadow-md scale-105'
          : 'bg-white text-ink shadow-sm hover:shadow-md hover:scale-105'
        } active:scale-95`}
    >
      {label}
    </button>
  )
}
