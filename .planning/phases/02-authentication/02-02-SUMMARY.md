---
phase: 02-authentication
plan: 02
subsystem: auth-store
tags: [auth, jwt, cold-start, expiry, refresh, testing]
dependency_graph:
  requires:
    - 02-01 (authService.refreshTokens, auth service layer)
  provides:
    - JWT expiry-aware cold-start initialization
    - Silent refresh on cold start for expired tokens
    - Test coverage for all three cold-start paths
  affects:
    - store/auth/authSlice.ts (initialize() behavior changed)
    - __tests__/store/authStore.test.ts (expanded coverage)
tech_stack:
  added: []
  patterns:
    - JWT exp claim check on cold start (payload.exp < Date.now() / 1000)
    - Silent refresh via authService.refreshTokens() on cold start
    - TDD-style coverage: non-expired path, expired+refresh-success path, expired+refresh-failure path
key_files:
  modified:
    - store/auth/authSlice.ts
    - __tests__/store/authStore.test.ts
decisions:
  - "initialize() checks JWT exp before trusting stored tokens to prevent 401s on first API call after long background period"
  - "Non-expired tokens used directly (zero network calls) per D-07"
  - "Failed refresh on cold start clears tokens and sets unauthenticated per D-08"
metrics:
  duration: ~2 min
  completed: "2026-04-09"
  tasks: 2
  files: 2
---

# Phase 02 Plan 02: JWT Cold-Start Expiry Check Summary

JWT expiry-aware cold start in `initialize()` — checks `payload.exp`, uses tokens directly if valid, silently refreshes if expired, clears and routes to login on refresh failure.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Update initialize() with JWT expiry check and conditional refresh | 232d0d3 | store/auth/authSlice.ts |
| 2 | Add cold-start expiry tests to authStore test suite | 1bc68fe | __tests__/store/authStore.test.ts |

## What Was Built

### Task 1: Updated initialize() in authSlice.ts

Added JWT `exp` claim check to `initialize()`:

1. Added `import { authService } from '@/services/auth'` at the top of `authSlice.ts`
2. After loading tokens from SecureStore, decode the JWT payload and compute `isExpired = payload.exp < Date.now() / 1000`
3. If not expired: set state directly, no network call (per D-07)
4. If expired: attempt silent refresh via `authService.refreshTokens(refresh)`, update SecureStore and state on success
5. On refresh failure: delete both tokens from SecureStore, set `status: 'unauthenticated'` (per D-08)

### Task 2: Cold-start expiry tests in authStore.test.ts

Added to `__tests__/store/authStore.test.ts`:

- `jest.mock('@/services/auth')` mock block with `refreshTokens: jest.fn()`
- `btoa` polyfill and `makeToken()` helper to build JWTs with specific `exp` values
- New `describe('initialize() with expiry check')` block with 3 tests:
  - Non-expired token: `refreshTokens` not called, `status === 'authenticated'`
  - Expired token + refresh success: `refreshTokens` called, new tokens stored, authenticated
  - Expired token + refresh failure: `status === 'unauthenticated'`, both SecureStore entries deleted

**Final test count: 9 passing (6 existing + 3 new)**

## Verification

```
npx jest __tests__/store/authStore.test.ts
Tests: 9 passed, 9 total

grep "payload.exp" store/auth/authSlice.ts  → confirmed
grep "authService.refreshTokens" store/auth/authSlice.ts  → confirmed
```

## Deviations from Plan

None — plan executed exactly as written. The TypeScript error in `app/+not-found.tsx` is a pre-existing issue unrelated to this plan's changes.

## Known Stubs

None.

## Self-Check: PASSED

Files exist:
- store/auth/authSlice.ts — FOUND
- __tests__/store/authStore.test.ts — FOUND

Commits exist:
- 232d0d3 — FOUND
- 1bc68fe — FOUND
