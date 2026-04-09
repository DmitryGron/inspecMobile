# Project State: inspecMobile

**Last updated:** 2026-04-09
**Updated by:** gsd:roadmapper

---

## Project Reference

**Core Value:** An inspector can open an object, start an inspection, fill all checklist items with ratings and photos, and submit — reliably, including in low-signal environments.

**Current Focus:** Phase 1 — Foundation & Infrastructure

---

## Current Position

**Phase:** 1
**Plan:** None started
**Status:** Not started

```
Phase 1 [          ] 0%
Phase 2 [          ] 0%
Phase 3 [          ] 0%
Phase 4 [          ] 0%
Phase 5 [          ] 0%
```

**Overall:** 0/5 phases complete

---

## Performance Metrics

| Metric | Value |
|--------|-------|
| Phases defined | 5 |
| Requirements mapped | 31/31 |
| Plans complete | 0 |
| Tests passing | - |

---

## Accumulated Context

### Decisions Logged

| Decision | Rationale | Phase |
|----------|-----------|-------|
| Custom FIFO zustand queue (not TanStack Query) | react-query offline mode does not preserve mutation order; `CREATE_INSPECTION → UPDATE_CHECKLIST_ITEM → UPLOAD_PHOTO` chains require ordered replay with localRef remapping | Phase 4 |
| `expo-secure-store` for JWT tokens | iOS Keychain / Android Keystore backed; tokens are <1KB (well under 2KB limit) | Phase 2 |
| `expo-image-picker` (not `expo-camera`) | Delegates to OS native camera app; zero custom camera UI; already in Expo 52 bundle | Phase 3 |
| Separate `(inspector)` and `(admin)` route groups | Role isolation is a routing property, not a UI property; deep links to wrong group return 404 | Phase 2 |
| `expo-router/babel` removed from babel.config.js | Deprecated since SDK 50; present in petHub reference but must NOT be copied; it is a no-op that pollutes build logs | Phase 1 |
| tailwindcss v3 (not v4/Oxide) | nativewind v4 peer requires tailwindcss ^3.x; v4 Oxide breaks the nativewind pipeline | Phase 1 |
| `EXPO_PUBLIC_API_URL` per eas.json profile | petHub has no `env` block in eas.json; inspecMobile needs per-profile backend URL | Phase 1 |

### Active Todos

- [ ] Phase 1: Bootstrap Expo 52 project with route groups scaffolded
- [ ] Phase 1: Configure nativewind v4 (all 4 config files simultaneously)
- [ ] Phase 1: Configure EAS with dev/preview/production profiles and EXPO_PUBLIC_API_URL env
- [ ] Phase 1: Wire axios singleton with refresh interceptor and singleton refreshPromise
- [ ] Phase 1: Build zustand auth store with expo-secure-store token persistence
- [ ] Phase 1: Configure ESLint (eslint-config-universe) + Prettier
- [ ] Phase 1: Configure jest-expo and write baseline tests

### Blockers

None.

### Research Flags (carry into planning)

- **Phase 3 planning:** Confirm whether `expo-file-system` is needed for photo pre-upload validation, or whether React Native's FormData URI polyfill is sufficient for `expo-image-picker` results
- **Phase 4 planning:** Product decision needed on 409 conflict UX — specifically, what the user sees and what action they take when a CREATE_INSPECTION fails during drain because the object already has an open inspection
- **Phase 4 planning:** Validate `useQueueStore.persist.hasHydrated()` API shape in zustand v5 before implementing pre-drain hydration guard

---

## Session Continuity

### How to Resume

1. Read `/Users/dmytroskumin/frameworks/inspec/inspecMobile/.planning/ROADMAP.md` for phase structure and success criteria
2. Read `/Users/dmytroskumin/frameworks/inspec/inspecMobile/.planning/REQUIREMENTS.md` for requirement IDs and traceability
3. Check **Current Position** above for active phase and plan
4. Run `/gsd:plan-phase 1` to begin planning Phase 1

### Reference Paths

| Asset | Path |
|-------|------|
| Backend (fully built) | `/Users/dmytroskumin/frameworks/inspec/inspecBE` |
| Reference app (petHub) | `/Users/dmytroskumin/frameworks/petHub` |
| petHub babel config | `/Users/dmytroskumin/frameworks/petHub/babel.config.js` — contains deprecated `expo-router/babel`; do NOT copy |
| petHub eas.json | `/Users/dmytroskumin/frameworks/petHub/eas.json` — no `env` block; inspecMobile must add one |
| petHub tailwind.config.js | `/Users/dmytroskumin/frameworks/petHub/tailwind.config.js` — content only covers `./app/**/*`; inspecMobile must add `./components/**/*` |
| Architecture spec | `/Users/dmytroskumin/frameworks/inspec/inspecMobile/.planning/research/ARCHITECTURE.md` |
| Pitfalls reference | `/Users/dmytroskumin/frameworks/inspec/inspecMobile/.planning/research/PITFALLS.md` |

---
*State initialized: 2026-04-09 by gsd:roadmapper*
