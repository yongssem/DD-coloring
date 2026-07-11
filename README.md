# 🖍️ 뚝딱색칠공부 (DD-coloring)

사진을 올리면 색칠공부 도안으로 뚝딱 만들어주는 웹앱입니다.
아이 사진, 반려동물, 좋아하는 캐릭터… 어떤 사진이든 선만 뽑아내서 직접 색칠할 수 있어요.

## 사용 흐름

1. **사진 올리기** — 파일 선택 / 카메라 촬영 / 드래그앤드롭
2. **도안 만들기** — 선 강도·선 굵기·배경 제거를 슬라이더로 조절하며 실시간 미리보기
3. **색칠하기** — 채우기(🪣)·브러시(🖌️)·지우개(🧽), 12색 팔레트 + 커스텀 색, 되돌리기/다시 실행/전체 지우기
4. **저장** — 도안 PNG / 완성본 PNG 다운로드, 갤러리 저장(최대 10개)
5. **갤러리** — 썸네일 그리드, **이어서 색칠하기**, 다운로드, JSON 백업/복구

## 주요 기술 포인트

- **엣지 검출**: 외부 라이브러리 없이 Canvas에서 직접 처리
  (Grayscale → Gaussian Blur → Sobel → Threshold → Dilate → 반전)
- **2-레이어 캔버스**: 선 레이어(위) + 색칠 레이어(아래)를 분리 — 아무리 칠해도 선은 지워지지 않음
- **경계 인식 채우기**: flood fill이 도안의 선을 경계로 인식해서 선 안쪽만 채워짐 (선 아래까지 칠해 흰 테두리 방지)
- **이어서 색칠하기**: 갤러리에 선/색 레이어를 분리 저장해서 언제든 이어서 작업 가능
- **저장소**: localStorage (용량 초과 시 안내 토스트), JSON 백업/복구 지원

## 프로젝트 구조

```
src/
├── App.jsx                    # 앱 플로우(upload→extract→color) + 탭 + 토스트
├── components/
│   ├── ImageUploader.jsx      # 파일/카메라/드래그앤드롭 입력
│   ├── EdgeExtractor.jsx      # 엣지 검출 미리보기 + 슬라이더 조절
│   ├── ColoringCanvas.jsx     # 2-레이어 색칠 캔버스 + 저장/다운로드
│   ├── ToolPalette.jsx        # 도구·색상·브러시 크기·undo/redo·전체 지우기
│   ├── Gallery.jsx            # 저장 작품 그리드 + 이어 색칠 + 백업/복구
│   └── Footer.jsx
├── hooks/
│   ├── useCanvasHistory.js    # 캔버스 스냅샷 기반 undo/redo (최대 20단계)
│   └── useLocalStorage.js     # 갤러리 CRUD + 백업/복구 (localStorage)
└── utils/
    ├── edgeDetection.js       # Sobel 기반 엣지 검출 파이프라인
    ├── floodFill.js           # 경계 마스크 지원 BFS flood fill
    └── imageHelpers.js        # 이미지 로드/변환/레이어 합성
```

## 개발

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드
npm run lint     # ESLint
npm run preview  # 빌드 미리보기
```

## 기술 스택

- React 19 + Vite 8
- Tailwind CSS v4 (`@theme` 컬러 토큰: cream / coral / mint / ink)
- 순수 Canvas API — 이미지 처리 외부 의존성 없음
- Vercel 배포 (`vercel.json`)
