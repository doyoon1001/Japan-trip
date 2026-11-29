# Frontend 프로젝트 셋업 및 툴링 계획

## 1. 현황 분석
- **기술 스택**: React 19, Vite 8, TypeScript 7
- **현재 구조**: 일부 초기 구조 생성됨 (`src/api`, `src/components`, `src/contexts`, `src/pages`, `src/auth` 등)
- **백엔드**: FastAPI (localhost:8000), CORS 미설정 상태
- **문제점**:
    - Tailwind CSS 미설치
    - API 요청용 Proxy 설정 필요
    - 초기 Vite 템플릿 파일(`App.css`, `assets/` 등) 정리 필요

## 2. 수정/구현 계획

### 2.1 패키지 설치
- **Tailwind CSS (Vite 8 최신 방식)**:
    - `npm install -D tailwindcss postcss autoprefixer @tailwindcss/vite`
- **기타 의존성**:
    - `npm install axios @tanstack/react-query`
    - `react-router-dom`은 이미 `package.json`에 포함됨.

### 2.2 설정 파일 수정
- **`vite.config.ts`**:
    - `@tailwindcss/vite` 플러그인 추가.
    - `server.proxy` 설정 추가하여 `/api` 요청을 `http://localhost:8000`으로 프록싱. (백엔드 CORS 해결)
- **환경 변수 (`.env`)**:
    - `VITE_API_BASE_URL=/api`
- **`src/index.css`**:
    - Tailwind directives (`@import "tailwindcss";`) 추가.

### 2.3 디렉토리 정리 및 구조화
- **삭제 대상**:
    - `src/App.css` (Tailwind 사용으로 삭제)
    - `src/assets/*` (초기 템플릿 이미지 삭제)
- **표준 구조안**:
    - `src/api/`: `axios` 인스턴스 및 API 엔드포인트 정의
    - `src/components/`: 공통 UI 컴포넌트
    - `src/contexts/`: 전역 상태 관리 (Auth, Theme 등)
    - `src/features/`: 기능별 도메인 로직 (예: `map/`, `itinerary/`)
    - `src/pages/`: 라우팅 페이지
    - `src/hooks/`: 공통 커스텀 훅

## 3. 다른 영역과의 인터페이스
- **백엔드 (API)**:
    - 프론트엔드는 `/api` 경로로 요청을 보내며, 프록시를 통해 백엔드(`http://localhost:8000`)에 도달한다고 가정.
- **지도 (MapLibre)**:
    - 지도 렌더링은 `src/features/map/` 하위에 구현할 예정.
- **인증 (Auth)**:
    - 현재 워킹 트리에 존재하는 `src/auth` 관련 파일들을 활용하여 `AuthContext` 등을 구성할 예정 (이번 범위 아님).

## 4. 미결정 사항
- Vite 8 환경에서 Tailwind CSS의 `@tailwindcss/vite` 적용이 성공적인지 초기 빌드 테스트 필요.
- 백엔드 API prefix (`/api`) 적용 여부 (현재 백엔드 `main.py`에는 별도 prefix가 없음. 프록시 설정 시 백엔드 경로도 `/api`를 포함하도록 리라이트 설정이 필요할 수 있음).
