---
phase: 03-inspector-core-flow
plan: "04"
subsystem: inspector-ui
tags: [photo-upload, expo-image-picker, close-reopen, checklist, inspection-detail]
dependency_graph:
  requires: ["03-02", "03-03"]
  provides: ["photo-capture-upload", "close-reopen-inspection"]
  affects: ["components/PhotoRow.tsx", "components/ChecklistItemCard.tsx", "app/inspection/[id].tsx"]
tech_stack:
  added: ["expo-image-picker (ActionSheetIOS + Alert action sheet)", "axios.isAxiosError for 409 handling"]
  patterns: ["platform-conditional action sheet", "optimistic update on close/reopen", "photo upload via FormData"]
key_files:
  created:
    - components/PhotoRow.tsx
  modified:
    - components/ChecklistItemCard.tsx
    - app/inspection/[id].tsx
decisions:
  - "ActionSheetIOS on iOS, Alert.alert on Android — no third-party action sheet library needed"
  - "handleClose uses Alert.alert confirmation with destructive button style before calling inspectionsService.close"
  - "handleReopen is non-modal — immediate call with error handling only"
  - "PhotoRow replaces static photo view in ChecklistItemCard — cleaner separation of concerns"
key-decisions:
  - "ActionSheetIOS on iOS, Alert.alert on Android — no third-party action sheet library needed"
  - "handleClose uses Alert.alert confirmation with destructive button style before calling inspectionsService.close"
  - "handleReopen is non-modal — immediate call with error handling only"
  - "PhotoRow replaces static photo view in ChecklistItemCard — cleaner separation of concerns"
  - "Lifecycle states (scheduled/in_progress/paused/closed) deferred to a separate phase pending backend changes — human approved basic open/closed flow as the foundation"
requirements-completed: [INSP-06, INSP-07, INSP-08]
metrics:
  duration: "~10 min"
  completed_date: "2026-04-09"
  tasks_completed: 3
  tasks_total: 3
  files_modified: 3
---

# Phase 03 Plan 04: Photo Capture/Upload and Close/Reopen Inspection Summary

**One-liner:** Photo capture via ActionSheetIOS/Alert action sheet using expo-image-picker (aspect 4:3, quality 0.7) with FormData upload, plus Close/Reopen buttons with confirmation dialog and penalty score display in inspection detail screen.

---

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Build PhotoRow component | 9c6b84a | components/PhotoRow.tsx |
| 2 | Integrate PhotoRow + Close/Reopen | 4c142cf | components/ChecklistItemCard.tsx, app/inspection/[id].tsx |
| 3 | Human verification checkpoint | — | APPROVED |

---

## What Was Built

### PhotoRow Component (`components/PhotoRow.tsx`)
- Horizontal ScrollView of photo thumbnails (`w-16 h-16 rounded`)
- Add Photo button (hidden when `disabled=true`) with ActivityIndicator overlay during upload
- Platform-conditional action sheet: `ActionSheetIOS` on iOS, `Alert.alert` on Android
- `launchCamera`: requests `requestCameraPermissionsAsync()` first, then `launchCameraAsync` with `mediaTypes: ['images']`, `aspect: [4,3]`, `quality: 0.7`
- `launchLibrary`: `launchImageLibraryAsync` with same settings
- `uploadPhoto`: calls `photosService.upload(inspectionId, itemId, uri)`, propagates result via `onPhotosUpdated`
- Uses `result.canceled` (single-l, expo-image-picker v16 API)

### ChecklistItemCard Updates (`components/ChecklistItemCard.tsx`)
- Added `inspectionId: number` prop (needed for photo upload routing)
- Added `onPhotosUpdated: (itemId: number, photos: Photo[]) => void` prop
- Replaced static photo `<Image>` view with `<PhotoRow>` component
- Removed `Image` from react-native imports (no longer needed directly)

### Inspection Detail Screen Updates (`app/inspection/[id].tsx`)
- `handlePhotosUpdated(itemId, newPhotos)`: updates checklist item photos in state
- `handleClose()`: shows `Alert.alert` confirmation with destructive button; on confirm calls `inspectionsService.close(inspectionId)`, updates `status`, `penaltyScore`, `closedAt` in state; handles 409 with "Already Closed" alert
- `handleReopen()`: calls `inspectionsService.reopen(inspectionId)`, updates same fields; handles 409 with "Not Closed" alert
- Close/Reopen button rendered after checklist items: red `bg-red-600` for Close, blue `bg-blue-600` for Reopen, conditionally rendered by `inspection.status`
- `ChecklistItemCard` now receives `inspectionId` and `onPhotosUpdated` props

---

## Deviations from Plan

None — plan executed exactly as written.

---

## Known Stubs

None — all data flows are wired end-to-end.

---

## Checkpoint Status

Task 3 `checkpoint:human-verify` — **APPROVED by human.**

The complete inspector core flow (objects list, create inspection, checklist rating/comment, photo capture/upload, close/reopen with penalty score) was verified and approved as the working foundation.

**Deferral note:** Lifecycle states (`scheduled`, `in_progress`, `paused`, `closed`) will be added as a separate phase after backend changes are completed. The current `open`/`closed` binary status is sufficient for the approved flow.

## Self-Check

- [x] `components/PhotoRow.tsx` exists (123 lines)
- [x] `components/ChecklistItemCard.tsx` updated with PhotoRow
- [x] `app/inspection/[id].tsx` updated with handleClose, handleReopen
- [x] Task 1 commit: 9c6b84a
- [x] Task 2 commit: 4c142cf
- [x] TypeScript: no errors (npx tsc --noEmit clean)

## Self-Check: PASSED
