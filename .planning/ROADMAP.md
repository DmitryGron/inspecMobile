# Roadmap: inspecMobile

**Milestone:** v1
**Created:** 2026-04-09
**Granularity:** Standard
**Coverage:** 34/34 v1 requirements mapped

---

## Phases

- [ ] **Phase 1: Foundation & Infrastructure** — Bootstrapped Expo 52 project with nativewind, EAS, axios, zustand, and test harness all wired and verified
- [x] **Phase 2: Authentication** — Secure login, token persistence, cold-start restore, silent refresh, and role-aware tab routing (completed 2026-04-09)
- [x] **Phase 3: Inspector Core Flow** — Complete inspector workflow from object list through checklist item fill, photo capture, and inspection close (completed 2026-04-09)
- [x] **Phase 03.1: Mobile Lifecycle States** — Update InspectionCard and type definitions for 4-state inspection lifecycle (completed 2026-04-10)
- [ ] **Phase 4: Offline Queue** — FIFO mutation queue with NetInfo-triggered drain, localRef remapping, conflict handling, and sync status UI
- [ ] **Phase 5: Admin Panel** — Admin tab group with all-inspections list, object CRUD, and user CRUD

---

## Phase Details

### Phase 1: Foundation & Infrastructure

**Goal**: The project skeleton is running on a real device or simulator via EAS dev build, with nativewind styling proven, route groups scaffolded, axios wired to the backend URL, zustand stores initialized, ESLint/Prettier clean, and jest-expo producing a passing test run — so every subsequent phase can build features without revisiting setup.

**Depends on**: Nothing (first phase)

**Requirements**: FOUND-01, FOUND-02, FOUND-03, FOUND-04, FOUND-05, FOUND-06, FOUND-07

**Success Criteria** (what must be TRUE):
  1. Running the development EAS build on iOS simulator or Android emulator shows a placeholder screen with a nativewind-styled component (background color or text class applied visibly), confirming the full metro → babel → nativewind pipeline is live
  2. `npx expo lint` exits 0 with no ESLint or Prettier violations on all project files
  3. `npx jest` exits 0 with at least one passing test for the axios instance and one for the auth store slice
  4. The axios instance reads `EXPO_PUBLIC_API_URL` from the development EAS profile env block and attaches an `Authorization: Bearer` header when an access token is present in the zustand auth store
  5. The app directory contains `(auth)/`, `(inspector)/`, and `(admin)/` route group folders with stub `_layout.tsx` files, and the root layout navigates to `(auth)/login` when no tokens are present

**Plans**: 4 plans

Plans:
- [ ] 01-01-PLAN.md — Expo 52 bootstrap, all dependencies installed, four nativewind config files, EAS profiles, ESLint/Prettier
- [ ] 01-02-PLAN.md — App directory structure, route group layouts, placeholder screens, types and constants
- [ ] 01-03-PLAN.md — zustand auth store (SecureStore-backed), queue store scaffold, axios API client with 401 refresh interceptor
- [ ] 01-04-PLAN.md — jest-expo test suite: authStore and API client tests, full suite green

**UI hint**: yes

---

### Phase 2: Authentication

**Goal**: An inspector or admin can log in with email and password, stay logged in across app restarts (tokens restored from SecureStore), have their access token silently refreshed when it expires, and be routed to the correct tab group — inspector or admin — based on their JWT role. Logging out clears all credentials and returns to the login screen.

**Depends on**: Phase 1

**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05

**Success Criteria** (what must be TRUE):
  1. An inspector enters valid credentials on the login screen and is routed to the `(inspector)` tab group; an admin with valid credentials is routed to the `(admin)` tab group; wrong credentials show an error message without crashing
  2. After force-quitting and relaunching the app, an authenticated user lands directly on their correct tab group without seeing the login screen — tokens were restored from SecureStore
  3. When the access token expires mid-session, the next API call silently obtains a new access + refresh token pair and completes without any visible disruption to the user; concurrent in-flight requests all recover using the single `refreshPromise` rather than each firing a separate refresh
  4. Tapping Logout from the Profile tab clears both tokens from SecureStore, clears the zustand auth store, and returns the user to the login screen with no route-back possible
  5. An inspector navigating directly to an admin route (or vice versa) via deep link lands on a 404 screen rather than the unauthorized route group

**Plans**: 3 plans

Plans:
- [x] 02-01-PLAN.md — Auth service layer (login/refresh/logout API calls) and login screen UI with form, loading, error handling
- [x] 02-02-PLAN.md — Cold-start token restoration: JWT expiry check in initialize(), conditional silent refresh, tests
- [x] 02-03-PLAN.md — Profile screens (inspector + admin) with logout, 404 not-found screen, full flow verification checkpoint

**UI hint**: yes

---

### Phase 3: Inspector Core Flow

**Goal**: An inspector can browse active objects, create a new inspection (with date), fill all three checklist items with ratings, comments, and photos taken from device camera, view the penalty score on close, and close or reopen the inspection — entirely online, without any offline concern yet.

**Depends on**: Phase 2

**Requirements**: INSP-01, INSP-02, INSP-03, INSP-04, INSP-05, INSP-06, INSP-07, INSP-08

**Success Criteria** (what must be TRUE):
  1. An inspector opens the Objects tab, sees a paginated list of active restaurants and catering facilities, can type in a search field to filter by name, and taps an object to begin creating an inspection with a date picker defaulting to today
  2. Attempting to create a second inspection for an object that already has an open one surfaces a clear error message — "This object already has an open inspection" — without crashing, and the existing open inspection is surfaced as a navigation target
  3. The My Inspections screen shows the inspector's own inspections sorted by scheduled date descending, with object name, status badge (open / closed), and penalty score visible on closed inspections
  4. Opening an inspection shows three checklist item cards; tapping a card opens a detail screen where the inspector can select a rating (bad / good / cant_evaluate) via a 3-segment button, type a comment, and see a photo row — all changes are immediately PATCHed to the backend
  5. Tapping "Add Photo" on a checklist item detail shows an action sheet (Take Photo / Choose from Library / Cancel); choosing "Take Photo" opens the OS camera via `expo-image-picker` (with correct Android `CAMERA` permission declared, `aspect: [4, 3]`, `quality: 0.7`); the captured photo uploads and appears as a thumbnail
  6. An inspector can tap Close on an open inspection (with a confirmation dialog); the status updates to closed and the penalty score from the backend snapshot appears in the inspection header; tapping Reopen reverses this

**Plans**: 4 plans

Plans:
- [x] 03-01-PLAN.md — Types alignment, dependency install, service modules (objects/inspections/photos), useObjectsCache hook, app.json plugin, root layout route, Wave 0 service tests
- [x] 03-02-PLAN.md — Objects tab screen: paginated list, client-side search, create inspection modal with date picker, 409 conflict handling
- [x] 03-03-PLAN.md — My Inspections tab, inspection detail screen, checklist item cards with rating/comment PATCH, components (InspectionCard, ChecklistItemCard, RatingSegmentedButton)
- [x] 03-04-PLAN.md — PhotoRow component with camera/library capture, photo upload, close/reopen inspection with confirmation, human verification checkpoint

**UI hint**: yes

---

### Phase 03.1: Mobile Lifecycle States (INSERTED)

**Goal:** Update InspectionCard badge rendering and InspectionStatus type to reflect the backend's 4-state inspection lifecycle (scheduled/in_progress/paused/closed), removing the dead legacy 'open' value and adding test coverage for lifecycle service methods.

**Requirements**: LIFE-01, LIFE-02, LIFE-03

**Depends on:** Phase 3

**Success Criteria** (what must be TRUE):
  1. `InspectionStatus` type in `types/api.ts` is a 4-member union: `scheduled | in_progress | paused | closed` — the legacy `'open'` value is removed
  2. InspectionCard renders distinct colored badges for all 4 states using the same `statusStyles` map pattern established in the detail screen
  3. All test fixtures use real API status values (`scheduled`, not `open`); service tests cover `start()`, `pause()`, `resume()` methods
  4. `npx tsc --noEmit` and `npx jest --passWithNoTests` both exit 0

**Plans:** 1/1 plans complete

Plans:
- [x] 03.1-01-PLAN.md — Type cleanup, InspectionCard badge update, test extensions for lifecycle service methods and badge rendering

### Phase 4: Offline Queue

**Goal**: Every mutation an inspector makes while offline — creating an inspection, rating or commenting on checklist items, and uploading photos — is queued locally, survives an app restart, replays in correct FIFO order when connectivity returns (with `CREATE_INSPECTION` resolving before dependent `UPDATE_CHECKLIST_ITEM` and `UPLOAD_PHOTO` entries via `localRef` remapping), and the queue state is communicated clearly through a sync status banner.

**Depends on**: Phase 3

**Requirements**: OFFQ-01, OFFQ-02, OFFQ-03, OFFQ-04, OFFQ-05, OFFQ-06, OFFQ-07

**Success Criteria** (what must be TRUE):
  1. An inspector starts an inspection and fills checklist items while the device is in airplane mode; killing and relaunching the app in airplane mode shows the same pending state with a "Offline — X changes pending" yellow banner, confirming per-item AsyncStorage persistence survived the restart
  2. Restoring connectivity causes the queue to drain in FIFO order: the `CREATE_INSPECTION` entry resolves first and its returned server inspection ID is used to replay all subsequent `UPDATE_CHECKLIST_ITEM` and `UPLOAD_PHOTO` entries that were enqueued with a `localRef` pointing to it
  3. During active queue drain, a "Syncing..." banner is visible; when the queue empties and the device is online, the banner disappears (silent clean state); when offline with an empty queue, no banner is shown
  4. If the backend returns a 409 on `CREATE_INSPECTION` during sync (duplicate open inspection), the failed entry is marked with an actionable error message visible to the user — not silently dropped — and the queue processor stops to await user action
  5. Calling `processQueue()` concurrently (e.g., from two rapid reconnect events) results in only one drain running at a time; a second call while draining is a no-op

**Plans**: TBD

---

### Phase 5: Admin Panel

**Goal**: An admin user can view and filter all inspections across all objects and inspectors, access any inspection detail in read-only mode, and fully manage objects (create, edit, deactivate) and users (create, change role, deactivate) — all within the `(admin)` route group.

**Depends on**: Phase 2 (auth + routing), Phase 3 (inspection detail screen reuse)

**Requirements**: ADMN-01, ADMN-02, ADMN-03, ADMN-04

**Success Criteria** (what must be TRUE):
  1. The admin Inspections tab shows all inspections across all objects and all inspectors; the admin can filter by status (open / closed), object, and date range; the list is paginated and loads more on scroll
  2. An admin can tap any inspection in the list and view the full inspection detail — all 3 checklist items with ratings, comments, and photo thumbnails — in read-only mode, with the ability to close or reopen any inspection regardless of inspector ownership
  3. The Objects tab lists all objects (active and inactive) with type badge and active status indicator; the admin can create a new object (name, address, type), edit any existing object's fields, and toggle an object's active status — changes are reflected immediately in the list
  4. The Users tab lists all users with role badge and active status; the admin can create a new user (email, password, role), change a user's role, and deactivate a user — all without a page reload or app restart

**Plans**: TBD

**UI hint**: yes

---

## Progress Table

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Infrastructure | 4/4 | Complete | 2026-04-09 |
| 2. Authentication | 3/3 | Complete   | 2026-04-09 |
| 3. Inspector Core Flow | 4/4 | Complete   | 2026-04-09 |
| 3.1 Mobile Lifecycle States | 0/1 | Not started | - |
| 4. Offline Queue | 0/? | Not started | - |
| 5. Admin Panel | 0/? | Not started | - |

---

## Coverage Map

| Requirement | Phase |
|-------------|-------|
| FOUND-01 | Phase 1 |
| FOUND-02 | Phase 1 |
| FOUND-03 | Phase 1 |
| FOUND-04 | Phase 1 |
| FOUND-05 | Phase 1 |
| FOUND-06 | Phase 1 |
| FOUND-07 | Phase 1 |
| AUTH-01 | Phase 2 |
| AUTH-02 | Phase 2 |
| AUTH-03 | Phase 2 |
| AUTH-04 | Phase 2 |
| AUTH-05 | Phase 2 |
| INSP-01 | Phase 3 |
| INSP-02 | Phase 3 |
| INSP-03 | Phase 3 |
| INSP-04 | Phase 3 |
| INSP-05 | Phase 3 |
| INSP-06 | Phase 3 |
| INSP-07 | Phase 3 |
| INSP-08 | Phase 3 |
| LIFE-01 | Phase 03.1 |
| LIFE-02 | Phase 03.1 |
| LIFE-03 | Phase 03.1 |
| OFFQ-01 | Phase 4 |
| OFFQ-02 | Phase 4 |
| OFFQ-03 | Phase 4 |
| OFFQ-04 | Phase 4 |
| OFFQ-05 | Phase 4 |
| OFFQ-06 | Phase 4 |
| OFFQ-07 | Phase 4 |
| ADMN-01 | Phase 5 |
| ADMN-02 | Phase 5 |
| ADMN-03 | Phase 5 |
| ADMN-04 | Phase 5 |

**Total mapped:** 34/34 — no orphans

---

## Key Architectural Constraints (enforced across all phases)

These decisions are locked and must not be revisited during plan execution:

| Constraint | Decision | Pitfall Avoided |
|------------|----------|-----------------|
| Token storage | `expo-secure-store` only — never AsyncStorage for tokens | Pitfall 11 (2KB limit — tokens are <1KB), Pitfall 12 (null on reset) |
| babel.config.js | Do NOT include `expo-router/babel` — it is deprecated and present in petHub | Pitfall 1 (deprecated plugin warning, log pollution) |
| tailwind.config.js content | Must cover `./app/**/*` AND `./components/**/*` | Pitfall 15 (classes outside app/ render unstyled) |
| tailwindcss version | Stay on v3.x — do NOT upgrade to v4/Oxide | STACK.md: v4 breaks nativewind v4 peer dependency |
| reanimated/plugin | Must be last entry in babel plugins array | Pitfall 17 (worklet errors) |
| zustand persist | Always pass `createJSONStorage(() => AsyncStorage)` explicitly | Pitfall 4 (localStorage crash on React Native) |
| Photo capture | `expo-image-picker` (not `expo-camera`); `aspect: [4, 3]`; `quality: 0.7` | Pitfall 9 (deprecated MediaTypeOptions), Pitfall 10 (Android silent cancel), Pitfall 20 (aspect ratio) |
| EAS env vars | `EXPO_PUBLIC_API_URL` in `env` block per eas.json profile | Pitfall 6 (process.env undefined at runtime) |
| EAS dev build | Must use `expo-dev-client` from Phase 2 onward — Expo Go will not work | Pitfall 7 (SecureStore / image-picker native modules) |
| Offline queue storage | One AsyncStorage key per queue item — not a single serialized array | Pitfall 13 (non-atomic writes corrupt queue on crash) |
| Route params | Always `Number(id)` before passing to service calls | Pitfall 14 (useLocalSearchParams returns strings) |
| Role isolation | Separate `(inspector)` and `(admin)` route groups — not hidden tabs | ARCHITECTURE.md Anti-Pattern 5 |
| Offline queue | Custom FIFO zustand queue — not TanStack Query | ARCHITECTURE.md (ordered replay required; react-query offline mode does not preserve mutation order) |
| nativewind-env.d.ts | Must exist and be listed in tsconfig.json `include` | Pitfall 2D (TypeScript errors on className) |

---
*Roadmap created: 2026-04-09*
*Last updated: 2026-04-10 — Phase 03.1 planned (1 plan, 1 wave)*
