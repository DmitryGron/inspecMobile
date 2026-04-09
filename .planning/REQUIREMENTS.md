# Requirements: inspecMobile

**Defined:** 2026-04-09
**Core Value:** An inspector can open an object, start an inspection, fill all checklist items with ratings and photos, and submit — reliably, including in low-signal environments.

## v1 Requirements

### Foundation

- [x] **FOUND-01**: Expo 52 project bootstrapped with expo-router v4, TypeScript strict mode, and file-based routing (app/ directory with route groups) — Plan 01 complete
- [x] **FOUND-02**: nativewind v4 configured with correct metro.config.js, babel.config.js, tailwind.config.js, and global.css (no expo-router/babel deprecation, tailwindcss v3 not v4) — Plan 01 complete
- [x] **FOUND-03**: ESLint (eslint-config-universe) + Prettier configured and passing — Plan 01 complete
- [x] **FOUND-04**: EAS build configured with development, preview, and production profiles; EXPO_PUBLIC_ env vars per profile (including EXPO_PUBLIC_API_URL) — Plan 01 complete
- [ ] **FOUND-05**: Axios instance with base URL from env, Authorization header injection, and JWT refresh interceptor (singleton refreshPromise to prevent concurrent 401 storms)
- [ ] **FOUND-06**: zustand v5 auth store with expo-secure-store token persistence (not AsyncStorage); handles access + refresh token pair
- [ ] **FOUND-07**: jest-expo test harness configured and running

### Authentication

- [x] **AUTH-01**: Login screen accepts email + password; on success stores access token + refresh token via expo-secure-store
- [x] **AUTH-02**: Access token auto-refreshed via axios interceptor before expiry; new access+refresh pair stored on success
- [x] **AUTH-03**: Logout clears stored tokens and navigates to login screen
- [x] **AUTH-04**: App restores auth state on cold start (reads tokens from SecureStore, validates, routes to correct tabs)
- [x] **AUTH-05**: Role-based tab layout: inspector sees Inspector tabs; admin sees Admin tabs (separate expo-router route groups)

### Inspector Flow

- [x] **INSP-01**: Object list screen shows all active restaurants and catering objects (paginated); inspector can search/filter by name
- [x] **INSP-02**: Inspector can create a new inspection: select object from list, pick inspection date; only one open inspection per object allowed (409 conflict surfaced as actionable error)
- [x] **INSP-03**: My Inspections screen lists inspector's own inspections with status (open/closed) and object name
- [x] **INSP-04**: Inspection detail screen shows all 3 checklist items: personal hygiene, product expiration date, portion standard
- [x] **INSP-05**: Each checklist item shows rating selector (3-segment button: bad / good / cant_evaluate), optional comment field, and photo row
- [x] **INSP-06**: Inspector can attach a photo to a checklist item via camera capture (expo-image-picker, OS native camera); photo resized before upload
- [x] **INSP-07**: Inspector can close an open inspection (status → closed); can reopen a closed inspection
- [x] **INSP-08**: Penalty score is displayed on the inspection detail screen (read from backend snapshot, no mobile-side calculation)

### Admin Panel

- [ ] **ADMN-01**: Admin inspections screen lists all inspections across all objects and inspectors; filterable by object, inspector, status, and date range
- [ ] **ADMN-02**: Admin can view the detail of any inspection (same detail screen as inspector, read-only for other inspectors' work)
- [ ] **ADMN-03**: Objects screen: admin can view all objects (active and inactive), create new object (name, address, type), edit existing object, deactivate object
- [ ] **ADMN-04**: Users screen: admin can view all users, create new user (email, password, role), deactivate a user, change a user's role

### Offline Queue

- [ ] **OFFQ-01**: Create inspection mutation queued when offline; replayed in FIFO order when connection returns
- [ ] **OFFQ-02**: Update checklist item mutations (rating, comment) queued when offline; child mutations respect parent inspection creation order
- [ ] **OFFQ-03**: Upload photo mutations queued by local file URI when offline; FormData constructed from URI at replay time
- [ ] **OFFQ-04**: Queue persisted to AsyncStorage (per-item keys, not single blob) so it survives app restart
- [ ] **OFFQ-05**: NetInfo reconnect triggers automatic queue drain; concurrent drain requests deduplicated
- [ ] **OFFQ-06**: Sync status banner displayed: silent when online+empty, "Syncing…" when draining, yellow "Offline — X changes pending" when offline with items
- [ ] **OFFQ-07**: 409 conflicts (duplicate open inspection) surfaced as actionable error during sync, not silently dropped

## v2 Requirements

### Notifications

- **NOTF-01**: Push notification when admin assigns inspection to inspector
- **NOTF-02**: Push notification when inspection is reviewed/commented on

### Analytics

- **ANLT-01**: Admin dashboard with inspection completion rate by object
- **ANLT-02**: Penalty score trends over time per object
- **ANLT-03**: Inspector activity report (inspections per week)

### Enhanced Inspection

- **EINSP-01**: Custom checklist items (beyond the fixed 3) configurable by admin
- **EINSP-02**: Inspector can add voice note to checklist item (transcribed to comment)
- **EINSP-03**: GPS coordinates recorded at inspection creation time

## Out of Scope

| Feature | Reason |
|---------|--------|
| Web browser support | Native iOS/Android only for v1; Expo web adds complexity without inspector need |
| OAuth / social login | JWT email/password is sufficient and matches backend's AUTH-only constraint |
| Mobile-side penalty calculation | Backend computes and snapshots at close time; mobile is read-only on score |
| Real-time updates (WebSocket) | Polling or pull-to-refresh sufficient for inspection workflow |
| Photo gallery management (delete/reorder) | Backend supports it; defer until inspectors request it |
| Offline reads (full data sync) | Only mutations are queued; reads require connectivity — significantly reduces sync complexity |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 | Complete |
| FOUND-02 | Phase 1 | Complete |
| FOUND-03 | Phase 1 | Pending |
| FOUND-04 | Phase 1 | Pending |
| FOUND-05 | Phase 1 | Pending |
| FOUND-06 | Phase 1 | Pending |
| FOUND-07 | Phase 1 | Pending |
| AUTH-01 | Phase 2 | Complete |
| AUTH-02 | Phase 2 | Complete |
| AUTH-03 | Phase 2 | Complete |
| AUTH-04 | Phase 2 | Complete |
| AUTH-05 | Phase 2 | Complete |
| INSP-01 | Phase 3 | Complete |
| INSP-02 | Phase 3 | Complete |
| INSP-03 | Phase 3 | Complete |
| INSP-04 | Phase 3 | Complete |
| INSP-05 | Phase 3 | Complete |
| INSP-06 | Phase 3 | Complete |
| INSP-07 | Phase 3 | Complete |
| INSP-08 | Phase 3 | Complete |
| OFFQ-01 | Phase 4 | Pending |
| OFFQ-02 | Phase 4 | Pending |
| OFFQ-03 | Phase 4 | Pending |
| OFFQ-04 | Phase 4 | Pending |
| OFFQ-05 | Phase 4 | Pending |
| OFFQ-06 | Phase 4 | Pending |
| OFFQ-07 | Phase 4 | Pending |
| ADMN-01 | Phase 5 | Pending |
| ADMN-02 | Phase 5 | Pending |
| ADMN-03 | Phase 5 | Pending |
| ADMN-04 | Phase 5 | Pending |

**Coverage:**
- v1 requirements: 31 total
- Mapped to phases: 31
- Unmapped: 0 ✓

---
*Requirements defined: 2026-04-09*
*Last updated: 2026-04-09 after initial definition*
