---
phase: 02-authentication
plan: 03
subsystem: auth
tags: [profile, logout, jwt-decode, not-found, expo-router, zustand, nativewind]

# Dependency graph
requires:
  - phase: 02-authentication
    plan: 01
    provides: "authService.logout(), useAuthStore() with accessToken/refreshToken/clearTokens"
  - phase: 01-foundation
    provides: "expo-router file-based routing, nativewind styling, zustand authStore"
provides:
  - "app/(inspector)/profile.tsx — Inspector profile screen with email, role label, logout"
  - "app/(admin)/profile.tsx — Admin profile screen with email, role label, logout"
  - "app/+not-found.tsx — 404 screen for invalid deep links and cross-role navigation"
affects: [auth-lifecycle, inspector-flow, admin-flow]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "JWT email decode: atob(accessToken.split('.')[1]) to extract email from payload client-side"
    - "Fire-and-forget logout: authService.logout(refreshToken).catch(() => {}) per D-10"
    - "Auth-aware 404 redirect: reads status and role to route to appropriate home screen"

key-files:
  created:
    - app/+not-found.tsx
  modified:
    - app/(inspector)/profile.tsx
    - app/(admin)/profile.tsx

key-decisions:
  - "Duplicate minimal code across inspector/admin profile screens (not shared component) — only difference is role label string, 2x40 lines, no meaningful DRY benefit"
  - "No confirmation dialog on logout per D-10 — immediate clearTokens() call"
  - "404 screen reads auth status and role for smart redirect — unauthenticated to login, admin to admin/inspections, inspector to inspector/objects"

requirements-completed: [AUTH-03, AUTH-05]

# Metrics
duration: ~10min
completed: 2026-04-09
---

# Phase 2 Plan 03: Profile Screens and 404 Not-Found Summary

**Inspector and admin profile screens with JWT email decode, role labels, and immediate logout; plus a 404 screen with auth-aware smart redirect for invalid routes and cross-role deep links**

## Performance

- **Duration:** ~10 min
- **Completed:** 2026-04-09
- **Tasks:** 2 (of 3 — Task 3 is human-verify checkpoint)
- **Files modified:** 3

## Accomplishments

- Inspector profile screen (`app/(inspector)/profile.tsx`) — email decoded from JWT, "Inspector" role label, immediate logout button
- Admin profile screen (`app/(admin)/profile.tsx`) — identical structure with "Admin" role label
- Both: fire-and-forget `authService.logout(refreshToken).catch(() => {})` + `await clearTokens()` — root layout auto-routes to login
- 404 screen (`app/+not-found.tsx`) — "Page Not Found" with smart redirect based on auth status and role; catches cross-role deep links per AUTH-05

## Task Commits

Each task was committed atomically:

1. **Task 1: Build profile screens with logout for inspector and admin** - `763b42e` (feat)
2. **Task 2: Create 404 not-found screen for invalid deep links** - `1bf2df9` (feat)

## Files Created/Modified

- `app/(inspector)/profile.tsx` — Inspector profile screen (replaced stub)
- `app/(admin)/profile.tsx` — Admin profile screen (replaced stub)
- `app/+not-found.tsx` — 404 not-found screen (replaced basic stub)

## Decisions Made

- Profile screens duplicate minimal code (not shared component) — the role label string is the only difference; extracting a shared component adds indirection without DRY benefit at ~40 lines each
- Logout is immediate with no confirmation dialog per D-10 — `clearTokens()` triggers status change to `unauthenticated`, root layout routes to login automatically
- 404 screen uses `useAuthStore` to read `status` and `role` for contextual redirect — unauthenticated users go to `/(auth)/login`; admins go to `/(admin)/inspections`; inspectors go to `/(inspector)/objects`

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None — all three screens are fully wired with real data sources. Profile screens decode email from live JWT access token. Logout calls live auth service endpoint.

## Awaiting Human Verification

Task 3 is a `checkpoint:human-verify` — the complete auth flow requires device/simulator verification:

1. Start dev server: `npx expo start`
2. Open in iOS simulator or Android emulator (dev client build)
3. Login with valid inspector credentials — verify routing to (inspector) tab group
4. Tap Profile tab — verify email and "Inspector" role label displayed
5. Tap Logout — verify immediate return to login screen (no confirmation dialog)
6. Enter wrong password — verify "Invalid email or password." appears below button
7. Submit valid credentials — verify spinner appears, fields disabled during loading
8. Login with admin credentials — verify routing to (admin) tab group
9. Force-quit and relaunch — verify landing on correct tab group (no login flash)
10. Deep-link to invalid route — verify 404 page with "Go Home" button

## Self-Check: PASSED

- app/(inspector)/profile.tsx: FOUND
- app/(admin)/profile.tsx: FOUND
- app/+not-found.tsx: FOUND
- Commit 763b42e (Task 1): FOUND
- Commit 1bf2df9 (Task 2): FOUND

---
*Phase: 02-authentication*
*Completed: 2026-04-09*
