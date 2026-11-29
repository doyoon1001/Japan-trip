# 여행 상세 지도 탭 구현 계획

## 1. 현황 분석
- 프론트엔드 환경: React 19, Vite 8, TypeScript 7, Tailwind CSS.
- 지도 라이브러리: `react-map-gl` (v8.1.3+), `maplibre-gl` (v6.20.0+).
- 데이터 모델: `TripOut`은 `places` 배열을 포함하며, 각 `PlaceOut`은 `latitude`, `longitude`, `day`, `visit_order` 정보를 가짐.
- 지도 탭의 목표: 일차별 장소 마커 표시, 일차 내 방문 순서 폴리라인 연결, 핀 클릭-장소 카드 하이라이트 인터랙션.

## 2. 구현 계획 (파일 경로 포함)

### 컴포넌트 목록
- `src/components/map/MapTab.tsx`: 지도 탭 메인 컨테이너. (데이터 fetching, fitBounds 제어, 컴포넌트 조합)
- `src/components/map/MapContainer.tsx`: `react-map-gl` Map 컴포넌트 래퍼.
- `src/components/map/Markers.tsx`: 일차별 색상 마커 렌더링.
- `src/components/map/PathLayer.tsx`: 같은 `day` 내 순서대로 폴리라인 연결.

### 단계별 작업
1. **의존성 설치(가정)**: 프로젝트에 `react-map-gl`과 `maplibre-gl`이 이미 설치되어 있다고 가정.
2. **지도 컴포넌트 구현 (`MapContainer.tsx`)**:
   - `import Map from 'react-map-gl/maplibre';`
   - `import 'maplibre-gl/dist/maplibre-gl.css';`
   - OpenFreeMap 스타일 URL 설정.
3. **데이터 처리 및 렌더링**:
   - `MapTab`에서 `TripOut` 데이터를 받아 `day`별로 그룹화.
   - 마커용 데이터를 생성하고 색상을 일차별로 할당 (Tailwind CSS 색상 클래스 활용).
   - `markers`를 `Marker` 컴포넌트로 렌더링.
   - `GeoJSON` 소스를 사용하여 같은 `day` 내 폴리라인 렌더링 (`LineLayer`).
4. **초기 뷰 및 인터랙션**:
   - `maplibre-gl`의 `LngLatBounds`를 사용하여 전체 장소를 포함하도록 `fitBounds` 계산.
   - 컴포넌트 props로 `selectedPlaceId`와 `onSelectPlace(id: number | null)` 핸들러 추가하여 일정 탭과 연동.

## 3. 다른 영역과의 인터페이스 (가정)
- `TripOut` 데이터 타입: `backend/app/schemas.py`의 `TripOut` 구조를 따름.
- 일정 탭(Tab 1)과의 연동: 공통 상태 관리(예: Zustand store `useTripStore`)를 통해 `selectedPlaceId`를 공유할 것으로 가정.
- API 경로: `/trips/{id}` API로 상세 정보를 가져온다고 가정.

## 4. 미결정 사항
- OpenFreeMap 스타일 URL의 구체적인 값 (예: `https://tiles.openfreemap.org/styles/liberty`).
- 마커 색상 팔레트 정의 (일차별 구분을 위한 5~10색 조합).
- 장소 0개일 때의 기본 위치(도쿄의 대략적인 좌표).
