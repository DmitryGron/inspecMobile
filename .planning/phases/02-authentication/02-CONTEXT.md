# Phase 2: Authentication - Context

**Gathered:** 2026-04-09
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the login screen UI, wire it to the backend auth API, implement cold-start token restoration with expiry validation, and add minimal Profile screens with logout. The auth store, axios interceptor, route groups, and root layout routing are all already implemented in Phase 1 — Phase 2 fills in the UI and the API call layer on top of that infrastructure.

</domain>

<decisions>
## Implementation Decisions

### Login Screen UI
- **D-01:** Branded centered card layout — app name/logo at top, white card with email + password fields, primary-colored submit button, dark/neutral background
- **D-02:** Password field includes a show/hide toggle (eye icon)
- **D-03:** Submit button shows ActivityIndicator (spinner) while request is in flight; inputs disabled during loading

### Error Display
- **D-04:** Errors appear as inline text below the submit button — no toast library required
- **D-05:** Error messages are contextual: 401 → "Invalid email or password." | network/5xx → "Couldn't reach the server — check your connection."
- **D-06:** Error clears automatically when the user starts typing again

### Cold-Start Token Handling
- **D-07:** `initialize()` in authSlice must be updated: decode the `exp` claim from the access token JWT; if not expired, use it directly (skip network call); if expired, call `POST /auth/refresh` before routing
- **D-08:** If `POST /auth/refresh` fails during cold start → `clearTokens()` + route to login (no retry)

### Profile Screen
- **D-09:** Both inspector and admin Profile tabs show: logged-in email, role label ("Inspector" or "Admin"), and a Logout button
- **D-10:** Logout is immediate — no confirmation dialog; calls `POST /auth/logout` (fire-and-forget on failure) then `clearTokens()`

### Claude's Discretion
- Exact nativewind class choices for colors, spacing, and typography on the login card
- Whether to extract a shared `ProfileScreen` component for reuse across both route groups or duplicate minimal code
- Keyboard handling (KeyboardAvoidingView behavior per platform)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Auth Infrastructure (already built — read before touching)
- `app/_layout.tsx` — root layout: reads `useAuthStore`, routes based on `status` + `role`; do NOT change routing logic
- `store/auth/authSlice.ts` — auth slice: `initialize()`, `setTokens()`, `clearTokens()`, `updateAccessToken()`; Phase 2 updates `initialize()` for expiry check
- `lib/api.ts` — axios instance with request interceptor (attaches token) and response interceptor (singleton refreshPromise for 401 storms)

### Backend API Contract
- `inspecBE/src/modules/auth/auth.controller.ts` — login, refresh, logout handlers
- `inspecBE/src/modules/auth/auth.schemas.ts` — `LoginBodySchema` (`{email, password}`), `AuthTokensSchema` (`{accessToken, refreshToken}`), `RefreshBodySchema` (`{refreshToken}`)
- Backend routes: `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout` (204)

### Architecture & Pitfalls
- `.planning/research/ARCHITECTURE.md` — three-layer architecture; folder structure guidance
- `.planning/research/PITFALLS.md` — known gotchas for this stack

### Route Groups (stubs already exist)
- `app/(auth)/login.tsx` — stub to replace with real form
- `app/(inspector)/profile.tsx` — stub to build out
- `app/(admin)/profile.tsx` — stub to build out

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `useAuthStore` — exposes `status`, `role`, `accessToken`, `refreshToken`, `userId`, `initialize`, `setTokens`, `clearTokens`, `updateAccessToken`
- `apiClient` (`lib/api.ts`) — pre-configured axios instance; use for `POST /auth/login`, `POST /auth/logout`
- `app/(inspector)/_layout.tsx` and `app/(admin)/_layout.tsx` — Tabs already scaffolded with correct screen names including `profile`

### Established Patterns
- nativewind v4 with Tailwind classes — `className` prop on RN primitives; global.css already wired
- Zustand v5 slices pattern — `createAuthSlice` in `store/auth/authSlice.ts`; no persist middleware (tokens in SecureStore)
- JWT decode pattern: `JSON.parse(atob(token.split('.')[1]))` — already used in `initialize()` and `setTokens()`; reuse for `exp` check
- `expo-secure-store` — already imported and used in authSlice

### Integration Points
- Root layout `_layout.tsx` reacts to `status` state changes — login calls `setTokens()` which updates status → triggers routing automatically
- Axios interceptor already handles 401 mid-session; `initialize()` cold-start is the only new refresh path to add

</code_context>

<specifics>
## Specific Ideas

- Login screen should feel like a professional field tool — branded but not consumer-flashy; inspectors use it in the field
- Profile screen is minimal in Phase 2; richer features (edit profile, settings) deferred

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-authentication*
*Context gathered: 2026-04-09*
