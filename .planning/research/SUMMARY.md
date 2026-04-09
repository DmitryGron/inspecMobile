# Project Research Summary

**Project:** inspecMobile
**Domain:** Field inspection mobile app (restaurant/catering hygiene)
**Researched:** 2026-04-09
**Confidence:** HIGH

## Executive Summary

inspecMobile is a field-first React Native app that wraps an existing, fully-built backend (inspecBE). The product is a role-differentiated inspection tool: inspectors create and fill inspection records with ratings, comments, and photos in the field; admins manage objects, users, and review all inspections. Because the backend API contract is completely known and the tech stack is constrained to match a working reference app (petHub — Expo 52 / expo-router v4 / nativewind v4 / zustand v5), nearly all technology decisions are settled before development starts. The primary design challenge is the offline requirement: inspectors work in low-signal environments and mutations must be queued locally and replayed reliably when connectivity returns.

The recommended architecture is a three-layer design — a file-based navigation layer using expo-router v4 route groups for role separation, a custom zustand-based state layer owning auth tokens and the offline mutation queue, and a thin axios HTTP layer with interceptor-driven token refresh. TanStack Query was considered as an alternative for the offline queue but rejected in favor of a custom FIFO queue in the queue store; the custom queue is mandatory because photo-upload chaining (createInspection must resolve before uploadPhoto runs) requires ordered replay semantics that react-query's offline mode does not provide. This adds moderate complexity to Phase 4 (offline queue), but the queue processor design is well-specified in ARCHITECTURE.md and implementation risk is manageable.

The single greatest configuration risk in this project is setup: nativewind v4 requires four config files to be correct simultaneously, and copying the petHub reference config verbatim introduces at least two known issues (the deprecated `expo-router/babel` plugin and a `tailwind.config.js` content glob that omits the `./components/` directory). Every pitfall documented in PITFALLS.md has a clear prevention step. If setup is done carefully with PITFALLS.md open, the risk drops to low. Post-setup, the most consequential open decisions are around offline conflict handling (409 from backend when an inspection already exists for an object) and the exact UX for failed sync items — both need product decisions during Phase 4 planning.

---

## Key Findings

### Recommended Stack

The stack is fully determined by PROJECT.md constraints and validated against the petHub reference app. All core library versions are confirmed from the petHub `node_modules` and Expo 52 `bundledNativeModules.json`. The one additive recommendation from research — TanStack Query v5 for server state — was explicitly evaluated and rejected in favor of a custom zustand queue once the ordered-replay requirement was understood. This means the entire data layer (fetching, caching, mutations, offline queue) is owned by zustand + axios with no additional abstraction library.

**Core technologies:**
- **Expo 52 + React Native 0.76 (New Architecture):** Runtime. Non-negotiable. `newArchEnabled: true` ships by default; all libraries in the stack are confirmed New Arch compatible.
- **expo-router v4:** File-based routing with typed routes. Separate `(inspector)` and `(admin)` route groups enforce role isolation at the routing level — not just via hidden tabs.
- **nativewind v4 + tailwindcss 3.x:** Styling. Requires four config files; tailwindcss must stay on v3 (v4/Oxide breaks nativewind v4).
- **zustand v5:** Owns auth state (tokens, role) and offline mutation queue. Uses `expo-secure-store` for token persistence and AsyncStorage (via `persist` middleware) for queue persistence.
- **axios ^1.7 + singleton interceptor chain:** HTTP client. Request interceptor attaches JWT; response interceptor handles silent token refresh with a `refreshPromise` singleton to prevent concurrent 401 thundering-herd.
- **expo-secure-store ~14.0.1:** Secure token storage. Both tokens go here, never to AsyncStorage.
- **expo-image-picker ~16.0.5:** Photo capture. Delegates to OS camera app — no custom camera UI required. Library access as secondary option.
- **jest-expo ~52.0.3 + @testing-library/react-native:** Testing. Both mandated or standard.
- **EAS Build:** All builds (development / preview / production profiles). `expo-dev-client` required in the development profile because `expo-secure-store` and `expo-image-picker` (camera) require native modules unavailable in Expo Go.

### Expected Features

The feature surface is fully defined by the backend API schema — there are no ambiguous domain requirements. The backend enforces the most complex constraint (one open inspection per object), so the app only needs to surface that constraint gracefully.

**Must have (table stakes):**
- Login with JWT token storage and auto-refresh — entry requirement, gates everything
- Inspector: object list, start inspection, fill 3 checklist items (rating + comment + photos), close/reopen
- Admin: all inspections, object CRUD, user CRUD
- Role-aware tab navigation (2 tabs for inspector, 4 for admin)
- Offline mutation queue (create inspection, update checklist item, upload photo, delete photo) — essential for field use
- Sync status indicator — inspectors need confidence their data is safe
- One-open-inspection guard — backend returns 409; app must surface it, not just crash
- Camera capture + photo gallery per checklist item — photo evidence is core job output

**Should have (differentiators):**
- Optimistic UI for checklist item updates — instant feedback offline
- Inline per-item sync failure recovery with retry UI — field users are not technical
- Gallery source action sheet (camera vs. library) — flexibility without context switching
- Pull-to-refresh on all lists — standard mobile convention
- Empty state illustrations — avoids blank screens for new inspectors
- Pagination for admin inspection/object lists — backend supports it; admin datasets grow

**Defer (v2+):**
- Full-screen photo viewer (thumbnails sufficient for v1)
- Character counter on comment field (nice-to-have quality)
- Password change screen (backend doesn't expose it)
- Push notifications (assignment workflow not yet defined)

### Architecture Approach

The architecture is three-layer with clear boundaries between navigation, state, and HTTP. The most structurally important decision is using separate `(inspector)` and `(admin)` expo-router route groups rather than a single tab group with conditionally hidden screens — this makes role isolation a routing property, not a UI property, so deep links to unauthorized routes return 404 rather than reaching a hidden-but-accessible screen. The offline queue is a custom FIFO array in a persisted zustand store, drained by a `processQueue()` function triggered on NetInfo reconnect events. A `localRef` UUID on `CREATE_INSPECTION` queue entries allows downstream `UPDATE_CHECKLIST_ITEM` and `UPLOAD_PHOTO` entries to resolve the server-assigned inspection ID after the create syncs.

**Major components:**
1. **Navigation layer** (`app/`) — expo-router v4 route groups; root layout drives auth/role redirect via `useEffect` on auth store status
2. **Auth store** (`store/auth/`) — zustand slice holding tokens, userId, role; reads/writes expo-secure-store; drives root layout redirect
3. **Queue store** (`store/queue/`) — zustand slice with `persist` middleware backed by AsyncStorage; holds ordered array of `QueuedMutation` entries
4. **HTTP layer** (`lib/axios.ts`) — singleton axios instance; request interceptor attaches Bearer token; response interceptor handles 401 silent refresh with concurrent-request serialization
5. **Services** (`services/`) — one function per API endpoint; pure axios calls; no store dependency
6. **Queue processor** (`services/queue.processor.ts`) — FIFO drain on reconnect; maps `localRef` to server IDs; stops on first failure to preserve ordering
7. **Shared components** (`components/`) — `SyncStatusBar`, `InspectionCard`, `ChecklistItem`, `PhotoCapture`

### Critical Pitfalls

1. **nativewind v4 requires four config files correct simultaneously** — `babel.config.js` (`jsxImportSource` + `nativewind/babel`), `metro.config.js` (`withNativeWind` as outermost wrapper), `tailwind.config.js` (`nativewind/preset` + content covering all component dirs), and `nativewind-env.d.ts` in `tsconfig.json` includes. Any one wrong = silent styling failure with no error.
2. **`expo-router/babel` plugin in `babel.config.js` is deprecated and present in petHub** — remove it; it is a no-op that only pollutes build logs. Do not copy petHub's babel config verbatim.
3. **`tailwind.config.js` content glob in petHub only covers `./app/`** — widen to `./components/**/*` or any `className` usage outside `./app/` renders unstyled with no error.
4. **Zustand `persist` defaults to `localStorage` — crashes on React Native** — always pass `createJSONStorage(() => AsyncStorage)` explicitly when using `persist` middleware.
5. **expo-image-picker on Android silently returns `{ canceled: true }` if `CAMERA` permission not declared** — pass explicit `cameraPermission` string in `app.json` plugin config AND call `requestCameraPermissionsAsync()` at runtime.
6. **expo-secure-store 2 KB size limit** — tokens only; never queue items, photo URIs, or user data in SecureStore.
7. **Route params from `useLocalSearchParams` are always strings at runtime** — parse `Number(id)` before passing to API calls, regardless of TypeScript generic types.
8. **Offline queue AsyncStorage writes are not atomic** — store each queue entry under its own key (not as one serialized array) to survive partial-write corruption on app crash.
9. **Dev client required from day one** — `expo-secure-store` and `expo-image-picker` (camera) require native modules; Expo Go will not work. Build the `development` EAS profile before writing any auth or camera code.

---

## Implications for Roadmap

Based on research, the feature dependency graph and architecture boundaries suggest 5-6 phases. The order is constrained by hard dependencies: auth gates all screens, the inspector flow is the core value and must be buildable before admin features, and offline queue is a reliability layer that wraps the already-working online flows.

### Phase 1: Foundation and Project Setup

**Rationale:** All subsequent phases depend on correct config. nativewind, expo-router route groups, axios instance, zustand stores, and EAS dev build must all be working before a single feature screen is useful. This phase has the highest concentration of pitfalls (9 of the 20 documented pitfalls are setup-time issues).
**Delivers:** Running EAS development build with styled UI, auth store initialized, axios instance with interceptors, route group structure scaffolded, ESLint/Prettier passing, jest-expo running.
**Addresses:** Foundation requirements from PROJECT.md
**Avoids:** Pitfalls 1 (deprecated babel plugin), 2 (nativewind triple config), 4 (zustand localStorage default), 6 (EAS env vars), 7 (Expo Go vs dev client), 15 (tailwind content glob), 17 (reanimated plugin last), 19 (tsconfig moduleResolution)

### Phase 2: Authentication

**Rationale:** JWT auth gates every screen. Role detection at login determines which route group the user lands in. This is a discrete, testable unit with no feature dependencies.
**Delivers:** Login screen, JWT stored in expo-secure-store, auth store with `initialize()` on app start, root layout redirect by role, axios interceptor token refresh with concurrent-request serialization, logout.
**Addresses:** All Auth requirements from PROJECT.md
**Avoids:** Pitfalls 11 (2KB limit), 12 (null on simulator reset), 3 (token in AsyncStorage)

### Phase 3: Inspector Core Flow (Online)

**Rationale:** The inspector workflow is the core product value. Delivering it online-only first keeps the implementation scope contained — offline is a reliability layer, not a feature. This phase covers the critical path from object selection to inspection close.
**Delivers:** Object list screen, start inspection (object picker + date), inspection detail (3 checklist item cards), checklist item detail (rating selector, comment, photo capture/gallery), close/reopen inspection, sync status bar (stub — shows only online/offline, no queue).
**Addresses:** All Inspector Flow requirements, photo capture, close/reopen
**Avoids:** Pitfall 9 (MediaTypeOptions deprecated API), 10 (Android camera permission), 14 (route params as strings), 20 (allowsEditing + aspect ratio)
**Note:** This phase needs deeper research planning for photo upload flow — specifically the FormData multipart pattern with React Native's FormData polyfill and the question of whether `expo-file-system` is required for pre-upload validation.

### Phase 4: Offline Queue

**Rationale:** Once the online inspector flow is complete and tested, wrapping it with offline reliability is a contained upgrade. The queue types and processor design are fully specified in ARCHITECTURE.md. The main implementation risks are the `localRef` ID-remapping logic and conflict handling on sync (409 from backend).
**Delivers:** Offline mutation queue (createInspection, updateChecklistItem, uploadPhoto, deletePhoto), FIFO processor with localRef → serverId resolution, NetInfo-triggered drain, sync status bar (full — queue length, syncing spinner, offline banner), inline failure UI with retry, 409 conflict handling.
**Addresses:** All Offline Queue requirements from PROJECT.md
**Avoids:** Pitfall 13 (non-atomic AsyncStorage writes — use per-key storage), Pitfall 4 (zustand persist storage adapter)
**Research flag:** Needs research planning — the localRef resolution chain across CREATE → UPDATE → UPLOAD has moderate implementation complexity and the 409 conflict resolution UX needs a product decision.

### Phase 5: Admin Panel

**Rationale:** Admin features are independent of the inspector flow and read-only for inspections (admin sees all inspections but doesn't create them in the primary path). Object and user CRUD are simple forms against well-understood backend endpoints.
**Delivers:** Admin tab group (4 tabs), all-inspections list with status filter, admin inspection detail (read-only + reopen/close), object list + create/edit/deactivate, user list + create/edit/deactivate, admin profile.
**Addresses:** All Admin Panel requirements from PROJECT.md
**Avoids:** Pitfall 5 (New Architecture library compatibility for any additional admin-specific packages)

### Phase 6: Polish and QA

**Rationale:** Deferred quality features that don't block the core flow but are needed before shipping.
**Delivers:** Pagination on long lists (backend supports it), empty state illustrations, full-screen photo viewer, character counter on comment field, accessibility labels (accessibilityRole="radio" on rating selector), OTA update config, EAS preview/production build profiles finalized.
**Addresses:** Post-MVP items from FEATURES.md
**Avoids:** Pitfall 18 (runtimeVersion mismatch on native changes — bump app version before this phase if any native module was added in earlier phases)

### Phase Ordering Rationale

- Phase 1 before everything: nativewind misconfiguration produces silent failures that are very hard to debug after feature code exists. Getting it right first prevents days of confused debugging.
- Phase 2 (auth) before Phase 3 (inspector flow): every screen requires a valid JWT; building screens without auth creates throwaway code.
- Phase 3 online-only before Phase 4 offline: the queue wraps the service calls that Phase 3 defines. Building both simultaneously increases debugging surface area. A working online flow also provides the integration test baseline.
- Phase 5 (admin) after Phase 3: admin inspection detail reuses the same inspection detail screen as the inspector flow; building inspector screens first means admin detail is mostly free.
- Phase 6 last: polish work has no hard dependencies and is safe to defer.

### Research Flags

Phases requiring deeper research during planning:
- **Phase 3 (Inspector Core Flow):** Photo upload FormData multipart pattern in React Native with queued photo URIs; verify `expo-file-system` is or is not needed for pre-upload validation.
- **Phase 4 (Offline Queue):** 409 conflict handling UX (product decision needed); verify `useQueueStore.persist.hasHydrated()` API in zustand v5 to prevent pre-hydration drain.

Phases with standard well-documented patterns (skip research-phase):
- **Phase 1 (Setup):** Config patterns are fully specified in STACK.md and PITFALLS.md from live source files.
- **Phase 2 (Auth):** Auth store, SecureStore, and axios interceptor patterns are fully specified in ARCHITECTURE.md with working code.
- **Phase 5 (Admin):** Standard CRUD screens against known backend endpoints; no novel patterns.
- **Phase 6 (Polish):** Standard React Native list pagination and UI patterns.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All versions confirmed from petHub node_modules and Expo 52 bundledNativeModules.json; TanStack Query explicitly rejected after evaluation |
| Features | HIGH | Backend API schemas are authoritative; all domain objects, routes, and constraints verified from inspecBE source |
| Architecture | HIGH | Route group pattern, auth store, axios interceptor, and queue processor are fully specified with code samples verified against petHub and inspecBE |
| Pitfalls | HIGH | All 20 pitfalls sourced from actual installed package source files at exact versions — not from documentation or inference |

**Overall confidence:** HIGH

### Gaps to Address

- **TanStack Query offline mutation behavior:** STACK.md recommends react-query; ARCHITECTURE.md explicitly rejects it for ordered-replay reasons. The synthesized position is: custom queue (as specified in ARCHITECTURE.md). This is internally consistent but the decision should be documented explicitly in PROJECT.md key decisions before Phase 4 begins.
- **`useQueueStore.persist.hasHydrated()` in zustand v5:** The queue processor must not drain before the store is hydrated from AsyncStorage on app start. ARCHITECTURE.md notes triggering drain only on NetInfo reconnect events (which occur after hydration), but this assumption needs validation at implementation time.
- **Photo file persistence across app restarts:** Local URIs from `expo-image-picker` persist within the app cache directory, but are not guaranteed to survive a full app uninstall/reinstall or aggressive OS cache clearing. For v1, this is acceptable — queue items that lose their photo URI should fail gracefully and be user-retryable, not silently corrupt.
- **`@tanstack/react-query` version:** Listed in STACK.md as `^5.x` with note "verify at npmjs.com/package/@tanstack/react-query". If the architecture decision to not use react-query is final, this gap is moot.
- **`@testing-library/react-native` version:** Listed as `^12.x` with MEDIUM confidence; verify exact version at setup time via `npx expo install`.

---

## Sources

### Primary (HIGH confidence)
- petHub reference app (`/Users/dmytroskumin/frameworks/petHub/`) — live Expo 52 + expo-router v4 + nativewind v4 + zustand v5; exact version source for core dependencies
- Expo 52 bundledNativeModules.json (`/Users/dmytroskumin/frameworks/petHub/node_modules/expo/bundledNativeModules.json`) — pinned native module versions
- inspecBE source (`/Users/dmytroskumin/frameworks/inspec/inspecBE/src/`) — authoritative API contract: endpoints, schemas, auth middleware, JWT payload shape, photo upload constraints
- Installed package source files (node_modules at exact versions) — all PITFALLS.md findings

### Secondary (MEDIUM confidence)
- Training knowledge through August 2025 — TanStack Query v5 offline patterns, zustand v5 persist API, React Native offline queue patterns
- Community practice — photo-as-URI queue pattern for offline uploads

### Tertiary (LOW confidence)
- `@testing-library/react-native ^12.x` — version unverified; run `npx expo install` at setup to get Expo 52 pinned version
- `moduleResolution: "bundler"` as recommended tsconfig setting — emerging convention, not a confirmed breakage at current versions

---
*Research completed: 2026-04-09*
*Ready for roadmap: yes*
