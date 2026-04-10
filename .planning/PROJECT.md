# inspecMobile

## What This Is

A React Native / Expo mobile companion to the InSpec restaurant and catering inspection API. Inspectors use it in the field to browse objects, create inspections, fill checklist items with ratings and photos, and submit. Admins have full mobile access: view all inspections, manage objects, and manage users.

## Core Value

An inspector can open an object, start an inspection, fill all checklist items with ratings and photos, and submit — reliably, including in low-signal environments.

## Requirements

### Validated

- `InspectionStatus` type is `'scheduled' | 'in_progress' | 'paused' | 'closed'` — legacy `'open'` removed (Validated in Phase 3.1: Mobile Lifecycle States)
- `InspectionCard` badge renders correct color for all 4 lifecycle states via `statusStyles` Record map (Validated in Phase 3.1: Mobile Lifecycle States)
- `inspectionsService` exposes `start()`, `pause()`, `resume()`, `close()`, `reopen()` lifecycle methods (Validated in Phase 3.1: Mobile Lifecycle States)

### Active

**Auth**
- [ ] Login screen with email/password — receives JWT access + refresh token
- [ ] Tokens persisted securely on device (AsyncStorage or SecureStore)
- [ ] Auto-refresh access token using refresh token; logout on expiry
- [ ] Role-aware routing: inspector vs admin tabs shown based on JWT role

**Inspector Flow**
- [ ] Object list screen: browse all active restaurants and catering objects
- [ ] Start inspection: select object + pick inspection date
- [ ] Inspection detail screen: view/fill the 3 checklist items (personal hygiene, product expiration date, portion standard)
- [ ] Each checklist item: set rating (bad / good / cant_evaluate), optional comment, optional photo
- [ ] Camera capture: take photo from device camera and attach to checklist item
- [ ] Close inspection (status → closed); reopen if needed
- [ ] Inspector sees only their own inspections on the list screen

**Admin Panel**
- [ ] Admin sees all inspections across all objects and inspectors (filterable)
- [ ] Object management: create, edit, deactivate restaurant/catering objects
- [ ] User management: create users, assign roles, deactivate accounts

**Offline Queue**
- [ ] Mutations (create inspection, update checklist items, attach photos) queued when offline
- [ ] Queue syncs automatically when connection returns
- [ ] Visual indicator of sync status

**Foundation**
- [ ] Expo 52 + expo-router v4 with bottom-tab navigation
- [ ] TypeScript strict mode throughout
- [ ] nativewind v4 (Tailwind) for styling
- [ ] zustand v5 for global state
- [ ] axios for HTTP (base URL from env, auto-attach JWT header)
- [ ] ESLint (eslint-config-universe) + Prettier configured
- [ ] EAS build configuration (development, preview, production profiles)
- [ ] jest-expo test harness

### Out of Scope

- Web browser support — native iOS/Android only for v1
- Push notifications — not needed until inspection assignment workflow is defined
- Penalty score display — backend computes and snapshots it; mobile can surface it but no mobile-side calculation
- Admin dashboard analytics/charts — list views only in v1

## Context

- Companion backend: `/Users/dmytroskumin/frameworks/inspec/inspecBE` — fully built (6 phases complete)
- Backend provides: JWT auth with refresh rotation, RBAC (admin/user), object catalogue, inspection lifecycle, checklist items (3 fixed per inspection), photo upload (disk/S3-swappable), OpenAPI docs at `/api-docs`
- Reference app: `/Users/dmytroskumin/frameworks/petHub` — Expo 52 + expo-router + nativewind + zustand + eslint-config-universe template to borrow from
- Inspector role = `user` in the RBAC model
- Only one open inspection per object allowed at a time (enforced by backend)

## Constraints

- **Tech stack**: Expo 52 / expo-router v4 / nativewind v4 / zustand v5 — matches petHub reference, no deviation
- **TypeScript**: Strict mode, ~5.3 (as in petHub)
- **EAS**: Required — all builds go through EAS (development, preview, production)
- **Backend dependency**: inspecBE must be running for all features; no local mock layer in v1
- **Auth**: JWT stored on device — use expo-secure-store (not AsyncStorage) for token storage

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| expo-router v4 (file-based routing) | Consistent with petHub reference, native deep linking | — Pending |
| nativewind v4 over StyleSheet | Tailwind utility classes, matches petHub pattern | — Pending |
| zustand v5 for state | Lightweight, petHub uses it, no boilerplate | — Pending |
| expo-secure-store for tokens | More secure than AsyncStorage for JWTs | — Pending |
| Offline queue for mutations | Inspectors work in low-signal environments | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-09 after initialization*
