# Auth Refactor Plan

## Phase 1: Plan (Current)
- [x] Analyze existing backend auth files (routers/auth.py, services/auth.py, dependencies.py)
- [x] Define frontend auth requirements (login, register, session persistence)
- [x] Create detailed task list for backend integration, UI implementation, and testing.

## Phase 2: Backend
- [x] Track backend auth files in git.
- [x] Ensure `main.py` integrates the new auth router.
- [x] Run backend tests to verify auth functionality.

## Phase 3: UI
- [x] Implement `LoginPage` and `RegisterPage` components in React.
- [x] Implement `AuthContext` or `useAuth` hook for JWT state management.
- [x] Protect private routes (e.g., `/trips`).

## Phase 4: Tests
- [ ] Write integration tests for auth flow (login, register, me).
- [ ] Write component tests for `LoginPage` and `RegisterPage`.
