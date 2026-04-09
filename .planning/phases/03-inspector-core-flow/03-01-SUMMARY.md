---
phase: 03-inspector-core-flow
plan: "01"
subsystem: services-and-types
tags: [services, types, hooks, testing, expo-image-picker]
dependency_graph:
  requires: []
  provides:
    - objectsService (objects CRUD)
    - inspectionsService (inspections CRUD + close/reopen)
    - photosService (multipart photo upload)
    - useObjectsCache (object name lookup map)
    - corrected types/api.ts
  affects:
    - all Phase 3 plans (depend on correct types and service layer)
tech_stack:
  added:
    - expo-image-picker (SDK 52 compatible)
    - "@react-native-community/datetimepicker"
  patterns:
    - service module pattern (objectsService, inspectionsService, photosService objects)
    - apiClient.get/post/patch with typed returns
    - multipart/form-data with FormData.append field name 'photos'
    - useObjectsCache hook uses Map<number, InspectionObject>
key_files:
  created:
    - types/api.ts (corrected — objectId, createdBy, itemType, InspectionDetail, Photo, PaginatedResponse)
    - services/objects.service.ts
    - services/inspections.service.ts
    - services/photos.service.ts
    - hooks/useObjectsCache.ts
    - __tests__/services/objects.test.ts
    - __tests__/services/inspections.test.ts
    - __tests__/services/photos.test.ts
  modified:
    - app.json (added expo-image-picker plugin)
    - app/_layout.tsx (added inspection/[id] Stack.Screen)
decisions:
  - "Installed dependencies with --legacy-peer-deps due to expo-linking peer conflict (expo-router requires ~7.0.5 but root has 55.0.12)"
metrics:
  duration: "~2.5 min"
  completed_date: "2026-04-09"
  tasks: 2
  files: 10
---

# Phase 03 Plan 01: Install deps, fix types, create services, hook, and update app.json + root layout — Summary

**One-liner:** Correct API types (objectId, createdBy, itemType), create three service modules (objects/inspections/photos), useObjectsCache hook, register expo-image-picker plugin and inspection/[id] route, with 11 passing Wave 0 unit tests.

---

## Tasks Completed

| Task | Name | Commit | Key Files |
|------|------|--------|-----------|
| 1 | Install deps, fix types, create services, hook, update app.json + layout | f8c5b44 | types/api.ts, services/objects.service.ts, services/inspections.service.ts, services/photos.service.ts, hooks/useObjectsCache.ts, app.json, app/_layout.tsx |
| 2 | Create Wave 0 service tests | 1144b1b | __tests__/services/objects.test.ts, __tests__/services/inspections.test.ts, __tests__/services/photos.test.ts |

---

## Verification Results

- `npx tsc --noEmit` exits 0 (TypeScript compiles cleanly)
- `npx jest --passWithNoTests` exits 0 — 31 tests pass (20 existing + 11 new)
- `grep -q "expo-image-picker" app.json` confirms plugin registered
- `grep -q 'inspection/[id]' app/_layout.tsx` confirms route registered

---

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Used --legacy-peer-deps for dependency install**
- **Found during:** Task 1, Step 1 (install dependencies)
- **Issue:** `npx expo install` failed with ERESOLVE — expo-router@4.0.22 requires `expo-linking@~7.0.5` but root project has `expo-linking@55.0.12`
- **Fix:** Used `npm install expo-image-picker @react-native-community/datetimepicker --legacy-peer-deps` directly
- **Impact:** Same packages installed; peer conflict is a version pinning mismatch already present in the project, not introduced by this plan
- **Files modified:** package.json, package-lock.json (indirectly)
- **Commit:** f8c5b44

---

## Known Stubs

None — all service methods make real API calls, no placeholder data.

---

## Self-Check: PASSED

**Files exist:**
- FOUND: types/api.ts
- FOUND: services/objects.service.ts
- FOUND: services/inspections.service.ts
- FOUND: services/photos.service.ts
- FOUND: hooks/useObjectsCache.ts
- FOUND: __tests__/services/objects.test.ts
- FOUND: __tests__/services/inspections.test.ts
- FOUND: __tests__/services/photos.test.ts

**Commits exist:**
- FOUND: f8c5b44 (Task 1)
- FOUND: 1144b1b (Task 2)
