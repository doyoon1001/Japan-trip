# 영역 2/4: API 클라이언트 & 데이터 계층 설계

## 1. 현황 분석

- **백엔드 엔드포인트 및 스키마 구조 (`backend/app/schemas.py`, `backend/app/routers/`)**:
  - `GET /trips`: 목록 조회 (`TripListItem` 리스트 반환, `place_count` 포함, 최신순 정렬).
  - `POST /trips`: 일정 생성 (`TripCreate` 페이로드, `places` 배열 포함, 201 Created).
  - `GET /trips/{id}`: 상세 조회 (`TripOut` 반환, `places` 전체 포함).
  - `PUT /trips/{id}`: 부분 수정 (`TripUpdate` 페이로드).
    - **places 3가지 의미 해석**:
      1. `places` 필드 생략 (`undefined` / `null`이아닌 키 자체 생략): 기존 장소 유지 (`exclude_unset=True`로 인해 백엔드에서 갱신 안 함).
      2. `places: []` (빈 배열): 기존 장소 전체 삭제 (`trip.places = []`).
      3. `places: [ ... ]` (값 존재): 기존 장소 전체 치환 (`trip.places = [Place(...) for p in places]`).
  - `DELETE /trips/{id}`: 일정 삭제 (CASCADE로 하위 장소 자동 삭제, 204 No Content).
  - `POST /generate-itinerary`: AI 일정 생성 (`ItineraryRequest` → `{"itinerary": string}`, OPENAI 미설정 시 503 반환).
  - Auth 관련 엔드포인트: `/auth/register`, `/auth/login`, `/auth/me` (기존 `frontend/src/api/auth.ts`에서 fetch로 구현됨).

- **프론트엔드 환경**:
  - React 19, Vite 8, TypeScript 7.
  - `@tanstack/react-query` 및 `axios` 설치 필요 (현재 `package.json`에는 아직 미포함 상태이므로, 의존성 설치 전 가정 및 타입/함수 설계 진행).

---

## 2. 수정 및 구현 계획 (생성/수정할 파일 목록)

### 2.1 타입 정의 파일: `frontend/src/types/api.ts`
백엔드 `schemas.py`의 모든 핵심 모델을 TypeScript 타입으로 정의합니다. 날짜/시간 필드는 ISO 8601 문자열(`string`)로 매핑합니다.

```typescript
export interface PlaceBase {
  name: string;
  day: number;
  visit_order: number;
  description?: string | null;
  latitude: number;
  longitude: number;
}

export interface PlaceCreate extends PlaceBase {}

export interface PlaceUpdate {
  name?: string | null;
  day?: number | null;
  visit_order?: number | null;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface PlaceOut extends PlaceBase {
  id: number;
  trip_id: number;
}

export interface TripBase {
  title: string;
  destination: string;
  start_date?: string | null; // ISO Date YYYY-MM-DD
  end_date?: string | null;   // ISO Date YYYY-MM-DD
  days: number;
  theme?: string | null;
  itinerary?: string | null;
}

export interface TripCreate extends TripBase {
  places?: PlaceCreate[];
}

export interface TripUpdate {
  title?: string | null;
  destination?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  days?: number | null;
  theme?: string | null;
  itinerary?: string | null;
  places?: PlaceCreate[] | null; // 생략(undefined), 빈배열([]), 전체교체(값)
}

export interface TripOut extends TripBase {
  id: number;
  created_at: string;
  updated_at: string;
  places: PlaceOut[];
}

export interface TripListItem {
  id: number;
  title: string;
  destination: string;
  start_date?: string | null;
  end_date?: string | null;
  days: number;
  theme?: string | null;
  created_at: string;
  place_count: number;
}

export interface ItineraryRequest {
  destination: string;
  days: number;
  theme: string;
}

export interface ItineraryResponse {
  itinerary: string;
}
```

### 2.2 Axios 클라이언트 설정: `frontend/src/api/client.ts`
- `baseURL`: `import.meta.env.VITE_API_URL ?? 'http://localhost:8000'`
- **에러 정규화 (Error Normalization)**:
  - FastAPI의 422 Unprocessable Entity 에러는 `detail`이 배열(Pydantic validation error) 또는 문자열(일반 HTTPException) 형태로 반환됩니다.
  - 이를 일관된 에러 객체 `ApiError`로 정규화하여 프론트엔드에서 쉽게 처리할 수 있도록 인터셉터를 구성합니다.

```typescript
import axios, { AxiosError } from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 요청 인터셉터: 인증 토큰 자동 주입 (localStorage)
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 응답 인터셉터: FastAPI 에러 정규화
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: string | Array<{ loc: string[]; msg: string }> }>) => {
    if (error.response) {
      const data = error.response.data;
      let message = `HTTP Error ${error.response.status}`;
      
      if (data?.detail) {
        if (typeof data.detail === 'string') {
          message = data.detail;
        } else if (Array.isArray(data.detail)) {
          message = data.detail.map((err) => `${err.loc.join('.')}: ${err.msg}`).join(', ');
        }
      }
      return Promise.reject(new Error(message));
    }
    return Promise.reject(new Error(error.message || 'Network error'));
  }
);
```

### 2.3 TanStack Query API 함수 및 훅 목록: `frontend/src/hooks/api/useTrips.ts`
TanStack Query를 활용한 선언적 데이터 관리 및 Mutation 이후 캐시 무효화(Invalidation) 전략을 수립합니다.

- **Query Keys 규칙**:
  - 전체 목록: `['trips']`
  - 단건 상세: `['trips', id]`
- **Hooks**:
  - `useTrips()`: `GET /trips` 쿼리 훅.
  - `useTrip(id: number)`: `GET /trips/{id}` 쿼리 훅 (`enabled: !!id`).
  - `useCreateTrip()`: `POST /trips` 뮤테이션. 성공 시 `['trips']` 무효화.
  - `useUpdateTrip()`: `PUT /trips/{id}` 뮤테이션. 성공 시 `['trips']`, `['trips', id]` 무효화.
  - `useDeleteTrip()`: `DELETE /trips/{id}` 뮤테이션. 성공 시 `['trips']` 무효화.
  - `useGenerateItinerary()`: `POST /generate-itinerary` 뮤테이션 (AI 생성 호출용).

### 2.4 QueryClientProvider 배치 위치: `frontend/src/main.tsx`
React 루트 컴포넌트 최상단에 `QueryClientProvider`를 배치하여 애플리케이션 전역에서 TanStack Query 캐시와 상태를 공유할 수 있도록 설정합니다.

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App.tsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5분
      retry: 1,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
```

---

## 3. 다른 영역과의 인터페이스 (가정)

1. **지도 영역 (영역 3)**:
   - `TripOut` 및 `PlaceOut` 모델의 `latitude`, `longitude` (Float) 필드를 MapLibre GL JS 마커 좌표계로 직접 전달합니다.
   - 일자별(`day`) 그룹핑 및 방문 순서(`visit_order`) 정렬을 통해 폴리라인 경로를 렌더링합니다.
2. **화면 영역 (영역 4)**:
   - 여행 상세 화면(`/trips/:id`) 진입 시 `useTrip(id)` 훅으로 데이터를 가져오고, 장소 순서 변경이나 삭제 시 `useUpdateTrip` 뮤테이션을 호출합니다.
   - 특히 `PUT /trips/{id}` 호출 시 장소 변경이 없는 경우 `places` 필드를 생략(`undefined`)하여 기존 장소가 유지되도록 합니다. 전체 삭제의 경우 `places: []`를 명시적으로 전달합니다.
3. **인증 영역 (영역 1)**:
   - `localStorage`의 `'access_token'` 키를 통해 Axios 요청 인터셉터가 인증 헤더를 자동으로 주입합니다.

---

## 4. 미결정 사항 및 고려사항

- **Optimistic Updates (낙관적 업데이트)**: 드래그 앤 드롭으로 장소 순서를 변경하거나 삭제할 때 UI 반응성을 높이기 위해 TanStack Query의 `onMutate`를 통한 낙관적 업데이트 적용 여부 (v1.1 고도화 시 검토).
- **에러 핸들링 사용자 피드백**: 422 유효성 검증 실패 시 폼 필드별 에러 매핑을 전역 토스트나 인라인 폼 에러 중 어떤 방식으로 처리할지 UI 팀과의 협의 필요.
