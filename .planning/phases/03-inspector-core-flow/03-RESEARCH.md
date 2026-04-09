# Phase 3: Inspector Core Flow - Research

**Researched:** 2026-04-09
**Domain:** React Native / Expo 52 inspection workflow — screens, services, image capture, multipart upload
**Confidence:** HIGH (all findings sourced from inspecBE source code at exact API contract, installed node_modules at exact versions, and petHub reference app)

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| INSP-01 | Object list screen: paginated active objects, search/filter by name | Backend `GET /objects` returns `{ data, total }` with `limit`/`offset` params; no server-side search — client-side filter on loaded data; `objectsTable.isActive = true` enforced server-side |
| INSP-02 | Create inspection: select object, pick date; 409 conflict surfaced as actionable error | Backend `POST /inspections` with `{ objectId, scheduledDate: ISO string }` returns 409 `{ code: 'INSPECTION_ALREADY_OPEN', message }` when unique index `inspections_object_open_unique` fires |
| INSP-03 | My Inspections list: own inspections, sorted by scheduledDate desc, with object name and status | Backend `GET /inspections` returns `{ data: Inspection[], total }` without embedded object name; client must cross-reference objectId; backend returns unordered (no ORDER BY) — client sorts |
| INSP-04 | Inspection detail: three checklist item cards | Backend `GET /inspections/:id` returns `{ ...inspection, checklistItems: ChecklistItemWithPhotos[] }` with `itemType` in `['personal_hygiene', 'product_expiration', 'portion_standard']` |
| INSP-05 | Checklist item detail: 3-segment rating button, comment field, photo row; all changes PATCHed immediately | Backend `PATCH /inspections/:id/checklist/:itemId` with `{ rating?, comment? }` (at least one required); returns updated checklist item |
| INSP-06 | Camera capture: action sheet, `expo-image-picker`, `aspect: [4, 3]`, `quality: 0.7`, Android CAMERA permission | `expo-image-picker` v16 not yet installed; must add plugin to `app.json`; FormData URI upload works without `expo-file-system` |
| INSP-07 | Close/reopen inspection with confirmation dialog; status updates to closed/open | Backend `POST /inspections/:id/close` and `POST /inspections/:id/reopen`; both require caller access; close computes penaltyScore server-side |
| INSP-08 | Penalty score from backend snapshot on inspection detail header | `penaltyScore` is `null` while open; set to integer by backend on close; mobile is read-only |
</phase_requirements>

---

## Summary

Phase 3 builds the entire inspector workflow on top of the authentication foundation from Phase 2. The backend API is fully built and provides precise contracts. The primary work is creating seven screens (object list, create inspection modal, my inspections, inspection detail, checklist item detail, with photos), two service modules (`objects.service.ts`, `inspections.service.ts`), and the `expo-image-picker` camera integration.

The most important discovery is that the backend's `GET /inspections` list response does **not** embed object names — only `objectId`. The "My Inspections" screen requirement to show object name means the mobile app must either load objects separately or derive names from state. The recommended pattern is a lightweight shared object map populated from the objects tab fetch. The inspection list is also not sorted server-side, so client-side sort by `scheduledDate` descending is required.

The research flag from STATE.md is resolved: **`expo-file-system` is NOT needed for Phase 3**. React Native's FormData polyfill handles `file://` URIs from `expo-image-picker` natively. `expo-file-system` would only add value for size pre-validation or file persistence across session restarts (relevant for Phase 4 offline queue, not Phase 3 online-only flow).

**Primary recommendation:** Build three service files (`objects.service.ts`, `inspections.service.ts`, `photos.service.ts`), six screens (two are already stubbed), install `expo-image-picker` + `@react-native-community/datetimepicker`, update `app.json` with the image picker plugin, and add the `inspection/[id]` stack route to root layout.

---

## Standard Stack

### Core (already installed)
| Library | Version | Purpose | Status |
|---------|---------|---------|--------|
| expo-router | ~4.0.17 | File-based routing, navigation | Installed |
| zustand | ^5.0.3 | Auth state, will hold objects cache | Installed |
| axios / apiClient | ^1.7.0 | HTTP calls via `lib/api.ts` singleton | Installed |
| nativewind | ^4.1.23 | Tailwind `className` on RN components | Installed |
| @expo/vector-icons | ^14.0.2 | Ionicons for tab icons, UI icons | Installed |

### Must Install for Phase 3
| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| expo-image-picker | ~16.0.5 | Camera capture and photo library | Locked decision; Expo SDK 52 bundled version |
| @react-native-community/datetimepicker | 8.2.0 | Native date picker for inspection date | Expo SDK 52 bundled version; required for date selection on INSP-02 |

**Installation:**
```bash
npx expo install expo-image-picker @react-native-community/datetimepicker
```

**app.json plugin addition required after install:**
```json
["expo-image-picker", {
  "cameraPermission": "Allow InspecMobile to access your camera to attach photos to inspection items.",
  "photosPermission": "Allow InspecMobile to access your photos to attach photos to inspection items."
}]
```

**Version verification:**
- `expo-image-picker`: npm registry shows 55.0.18 as latest, but Expo 52's `bundledNativeModules.json` pins `~16.0.5`. Use `npx expo install` to get the correct version.
- `@react-native-community/datetimepicker`: Expo 52 bundled version is `8.2.0`.

---

## API Contract (from inspecBE source — HIGH confidence)

### Objects

**`GET /objects?limit=20&offset=0`**
```
Response: { data: InspectionObject[], total: number }
InspectionObject: { id, name, address, type: 'restaurant'|'catering'|..., isActive: boolean, createdAt, updatedAt }
```
- Only returns `isActive: true` objects (enforced server-side in `objectsRepository.list()`)
- No server-side name search — pagination only
- Default limit: 20, max: 100

**`GET /objects/:id`**
```
Response: InspectionObject
```

### Inspections

**`POST /inspections`** — Create inspection
```
Body: { objectId: number, scheduledDate: string (ISO datetime with offset) }
Response 201: Inspection (without checklistItems)
Response 409: { code: 'INSPECTION_ALREADY_OPEN', message: 'An open inspection already exists for this object' }
Response 409: { code: 'OBJECT_INACTIVE', message: 'Cannot create inspection for inactive object' }
```
- Automatically creates 3 checklist items in a transaction

**`GET /inspections?limit=20&offset=0`** — List inspections
```
Response: { data: Inspection[], total: number }
Inspector sees only their own (filtered by createdBy)
Admin sees all
NOT sorted by scheduledDate — client must sort
```
- `Inspection` shape: `{ id, objectId, createdBy, scheduledDate, status: 'open'|'closed', closedAt, penaltyScore: number|null, reopenedBy, reopenedAt, createdAt, updatedAt }`
- **Does NOT embed object name** — only `objectId`

**`GET /inspections/:id`** — Get inspection detail
```
Response: { ...Inspection, checklistItems: ChecklistItemWithPhotos[] }
ChecklistItemWithPhotos: { id, inspectionId, itemType, rating: 'bad'|'good'|'cant_evaluate'|null, comment: string|null, snapshottedWeight: number|null, updatedAt, photos: Photo[] }
Photo: { id, url: string (full URL with BASE_URL prefix), uploadedAt }
itemType values: 'personal_hygiene' | 'product_expiration' | 'portion_standard'
```

**`PATCH /inspections/:id/checklist/:itemId`** — Update checklist item
```
Body: { rating?: 'bad'|'good'|'cant_evaluate', comment?: string|null }
At least one field required (Zod refine enforces this — returns 400 if both omitted)
Response: Updated ChecklistItem (without photos array)
```

**`POST /inspections/:id/close`** — Close inspection
```
Body: (empty)
Response: Updated Inspection with status='closed' and penaltyScore computed
Response 409: { code: 'INSPECTION_CLOSED', message: 'Inspection is already closed' }
```

**`POST /inspections/:id/reopen`** — Reopen inspection
```
Body: (empty)
Response: Updated Inspection with status='open', penaltyScore=null
Response 409: { code: 'INSPECTION_NOT_CLOSED', message: 'Inspection is not closed' }
```

**`POST /inspections/:id/checklist/:itemId/photos`** — Upload photos
```
Body: multipart/form-data, field name: 'photos', up to 5 files
Accepted: image/jpeg, image/png, image/webp
Max size: 10 MB per file
Response 201: { photos: Photo[] }
Response 415: { code: 'INVALID_FILE_TYPE', message }
Response 413: { code: 'FILE_TOO_LARGE', message }
```

### Error Response Shape
All errors: `{ code: string, message: string }` with appropriate HTTP status.

---

## Architecture Patterns

### Recommended New File Structure (Phase 3 additions)

```
app/
├── (inspector)/
│   ├── objects.tsx              # REPLACE stub: paginated object list + search
│   └── inspections.tsx          # REPLACE stub: my inspections sorted by date desc
├── inspection/
│   └── [id].tsx                 # NEW: inspection detail (shared, outside tab groups)
└── _layout.tsx                  # UPDATE: add inspection/[id] Stack.Screen

services/
├── objects.service.ts           # NEW: listObjects(), getObject()
├── inspections.service.ts       # NEW: createInspection(), listInspections(), getInspection(),
│                                #      updateChecklistItem(), closeInspection(), reopenInspection()
└── photos.service.ts            # NEW: uploadPhoto()

components/
├── ObjectCard.tsx               # NEW: list item for object
├── InspectionCard.tsx           # NEW: list item for inspection (status badge, penalty score)
├── ChecklistItemCard.tsx        # NEW: card on inspection detail (tappable)
├── RatingSegmentedButton.tsx    # NEW: 3-segment bad/good/cant_evaluate
└── PhotoRow.tsx                 # NEW: horizontal scroll of photo thumbnails + Add Photo button

hooks/
└── useObjectsCache.ts           # NEW: fetches objects and stores in local state for name lookup

types/
└── api.ts                       # UPDATE: align Inspection type with actual backend shape
```

### Root Layout Update Required

The `inspection/[id].tsx` route is not registered in `app/_layout.tsx`. Must add:
```typescript
// app/_layout.tsx — add to Stack
<Stack.Screen name="inspection/[id]" options={{ headerShown: true, title: 'Inspection' }} />
```

### Pattern 1: Objects Service
```typescript
// services/objects.service.ts
import { apiClient } from '@/lib/api';
import type { InspectionObject } from '@/types/api';

export const objectsService = {
  async list(limit = 20, offset = 0): Promise<{ data: InspectionObject[]; total: number }> {
    const res = await apiClient.get('/objects', { params: { limit, offset } });
    return res.data;
  },

  async getById(id: number): Promise<InspectionObject> {
    const res = await apiClient.get(`/objects/${id}`);
    return res.data;
  },
};
```

### Pattern 2: Inspections Service
```typescript
// services/inspections.service.ts
import { apiClient } from '@/lib/api';

export const inspectionsService = {
  async create(body: { objectId: number; scheduledDate: string }) {
    const res = await apiClient.post('/inspections', body);
    return res.data;
  },

  async list(limit = 20, offset = 0) {
    const res = await apiClient.get('/inspections', { params: { limit, offset } });
    return res.data; // { data: Inspection[], total: number }
  },

  async getById(id: number) {
    const res = await apiClient.get(`/inspections/${id}`);
    return res.data; // InspectionDetail with checklistItems
  },

  async updateChecklistItem(
    inspectionId: number,
    itemId: number,
    body: { rating?: string; comment?: string | null }
  ) {
    const res = await apiClient.patch(`/inspections/${inspectionId}/checklist/${itemId}`, body);
    return res.data;
  },

  async close(id: number) {
    const res = await apiClient.post(`/inspections/${id}/close`);
    return res.data;
  },

  async reopen(id: number) {
    const res = await apiClient.post(`/inspections/${id}/reopen`);
    return res.data;
  },
};
```

### Pattern 3: Photo Upload (FormData URI — no expo-file-system needed)
```typescript
// services/photos.service.ts
import { apiClient } from '@/lib/api';

export const photosService = {
  async upload(
    inspectionId: number,
    itemId: number,
    localUri: string,
  ) {
    const formData = new FormData();
    // React Native FormData polyfill accepts { uri, name, type } object
    formData.append('photos', {
      uri: localUri,
      name: `photo_${Date.now()}.jpg`,
      type: 'image/jpeg',
    } as unknown as Blob);

    const res = await apiClient.post(
      `/inspections/${inspectionId}/checklist/${itemId}/photos`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return res.data; // { photos: Photo[] }
  },
};
```

### Pattern 4: expo-image-picker Camera Flow (v16 API)
```typescript
import * as ImagePicker from 'expo-image-picker';
import { Alert, ActionSheetIOS, Platform } from 'react-native';

async function handleAddPhoto() {
  // Show action sheet
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { options: ['Cancel', 'Take Photo', 'Choose from Library'], cancelButtonIndex: 0 },
      async (index) => {
        if (index === 1) await launchCamera();
        if (index === 2) await launchLibrary();
      }
    );
  } else {
    // Android: use Alert with buttons or a custom modal
  }
}

async function launchCamera() {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permission required', 'Camera access is needed to take photos.');
    return;
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],          // v16 API: array, not enum
    allowsEditing: true,
    aspect: [4, 3],                  // locked decision
    quality: 0.7,                    // locked decision
  });
  if (!result.canceled && result.assets[0]) {
    const uri = result.assets[0].uri; // file:// URI — use directly in FormData
    await photosService.upload(inspectionId, itemId, uri);
  }
}

async function launchLibrary() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.7,
  });
  if (!result.canceled && result.assets[0]) {
    await photosService.upload(inspectionId, itemId, result.assets[0].uri);
  }
}
```

### Pattern 5: Client-Side Object Name Lookup for My Inspections

The backend inspection list does not embed object names. A simple object cache resolves this:
```typescript
// hooks/useObjectsCache.ts
import { useState, useEffect } from 'react';
import { objectsService } from '@/services/objects.service';
import type { InspectionObject } from '@/types/api';

export function useObjectsCache() {
  const [objectsMap, setObjectsMap] = useState<Map<number, InspectionObject>>(new Map());

  useEffect(() => {
    // Fetch all active objects (one-time, phase 3 is online-only)
    objectsService.list(100, 0).then(({ data }) => {
      setObjectsMap(new Map(data.map((o) => [o.id, o])));
    });
  }, []);

  return { objectsMap };
}
```
Use `objectsMap.get(inspection.objectId)?.name ?? 'Unknown'` in My Inspections.

### Pattern 6: Route Navigation to Inspection Detail

From objects screen after creating inspection, or from My Inspections:
```typescript
import { router } from 'expo-router';

// Navigate to inspection detail
router.push(`/inspection/${inspectionId}`);

// In inspection/[id].tsx
import { useLocalSearchParams } from 'expo-router';
const { id } = useLocalSearchParams<{ id: string }>();
const inspectionId = Number(id); // CRITICAL: always parse to number
```

### Pattern 7: 409 Conflict Handling for Duplicate Inspection

```typescript
import axios from 'axios';

try {
  const inspection = await inspectionsService.create({ objectId, scheduledDate });
  router.push(`/inspection/${inspection.id}`);
} catch (err) {
  if (axios.isAxiosError(err) && err.response?.status === 409) {
    const code = err.response.data?.code;
    if (code === 'INSPECTION_ALREADY_OPEN') {
      // Show error + navigation target to existing open inspection
      // Note: backend does NOT return the existing inspection ID in the 409 response
      // Must fetch inspections list to find the existing open one
      Alert.alert(
        'Inspection Already Open',
        'This object already has an open inspection.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'View Open Inspection', onPress: () => findAndNavigateToOpenInspection(objectId) },
        ]
      );
    }
  }
}
```

**Note:** The 409 response does not include the existing inspection's ID. Finding it requires a separate list fetch filtered to this object. Either fetch all inspections and find the open one for this objectId, or maintain a local cache.

### Pattern 8: Client-Side Sorting for My Inspections

Backend returns inspections in insert order (no ORDER BY). Client sorts:
```typescript
const sorted = [...inspections].sort(
  (a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()
);
```

### Pattern 9: DateTimePicker for Inspection Date

```typescript
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';

const [date, setDate] = useState(new Date()); // defaults to today

// iOS: renders inline
// Android: renders as modal — must toggle show state
<DateTimePicker
  value={date}
  mode="date"
  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
  onChange={(_, selectedDate) => {
    if (selectedDate) setDate(selectedDate);
  }}
/>

// When submitting:
const scheduledDate = date.toISOString(); // backend expects ISO datetime with offset
```

### Anti-Patterns to Avoid

- **String `id` to service calls:** `useLocalSearchParams` returns strings. Always `Number(id)` before any service call.
- **MediaTypeOptions enum in expo-image-picker v16:** Use `mediaTypes: ['images']` not `MediaTypeOptions.Images`.
- **Missing `Content-Type: multipart/form-data`:** axios doesn't auto-set this for RN FormData; must pass explicitly in headers.
- **Checking `result.cancelled` (double-l):** The v16 result uses `result.canceled` (single-l). Old petHub reference uses the deprecated shape.
- **Calling `updateChecklistItem` with empty body:** Backend rejects requests where both `rating` and `comment` are undefined with a 400. Always ensure at least one field is present.
- **Missing `inspection/[id]` in root layout Stack:** The route will 404 if not registered in `app/_layout.tsx`.
- **Reading `penaltyScore` as calculated:** It is `null` when open; only set by backend on close. Do not calculate client-side.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Date picker | Custom date wheel | `@react-native-community/datetimepicker` | Native OS picker, already bundled with Expo 52 |
| Camera/library picker | Custom camera UI | `expo-image-picker` | Locked decision; delegates to OS |
| Action sheet | Custom modal | `ActionSheetIOS` (iOS) + `Alert` buttons (Android) | Native OS action sheet |
| HTTP multipart | Custom fetch upload | axios + RN FormData polyfill | RN FormData natively reads `file://` URIs |
| JWT auth | Custom token attach | Existing `lib/api.ts` interceptor | Already built in Phase 1 |
| 401 refresh | Custom retry | Existing `lib/api.ts` interceptor | Already built in Phase 1 |

**Key insight:** React Native's `FormData` polyfill reads `file://` URIs natively. The path from `expo-image-picker` result to multipart upload is: `result.assets[0].uri` → `formData.append('photos', { uri, name, type })` → `apiClient.post(...)`. No `expo-file-system` needed.

---

## Research Flag Resolution

**Question from STATE.md:** "Confirm whether `expo-file-system` is needed for photo pre-upload validation, or whether React Native's FormData URI polyfill is sufficient for `expo-image-picker` results."

**Answer: `expo-file-system` is NOT needed for Phase 3.**

**Evidence:**
1. `expo-image-picker` with `allowsEditing: true` always copies the result to the app's temp directory, returning a `file://` URI (never `ph://` or `content://`).
2. React Native's native `FormData` polyfill reads `file://` URIs directly — no conversion needed.
3. petHub uses this exact pattern (store URI, use directly) without `expo-file-system`.
4. `expo-file-system` is already installed (`18.0.12`) as a transitive dependency but does not need to be called explicitly.
5. The only scenarios where `expo-file-system` would be needed: (a) pre-upload file size validation beyond what the backend returns as a 413, (b) moving photos from the cache directory to a permanent location for Phase 4 offline queue persistence. Phase 4 will need to address (b).

**Confidence:** HIGH — sourced from `expo-image-picker` type definitions, petHub hook implementation, and React Native's documented FormData behavior.

---

## Types Alignment Issue

The existing `types/api.ts` has mismatches with the actual backend response shape:

| Field in `types/api.ts` | Actual backend field | Action |
|-------------------------|---------------------|--------|
| `object: InspectionObject` (embedded) | `objectId: number` (ID only) | Fix: remove embedded object, use `objectId` |
| `inspectorId` | `createdBy` | Fix: rename to `createdBy` |
| `inspector: User` (embedded) | Not present in list response | Fix: remove |
| `checklistItems` in `Inspection` | Only in detail response (`GET /:id`) | Fix: separate `Inspection` from `InspectionDetail` |
| `ChecklistItem.name` | `ChecklistItem.itemType` | Fix: rename to `itemType` |
| `ChecklistPhoto.checklistItemId` | Not in photo response (only `id`, `url`, `uploadedAt`) | Fix: use `PhotoResponse` type |
| `PaginatedResponse<T>` with `page`, `pageSize` | `{ data, total }` with no page concept | Fix: remove `page`/`pageSize` |

These mismatches must be corrected in Wave 0 before service implementations reference them.

---

## Common Pitfalls

### Pitfall 1: expo-image-picker Not in app.json Plugins
**What goes wrong:** `launchCameraAsync` on Android silently returns `{ canceled: true }` without any camera UI or error. On iOS, the app crashes with a privacy usage description error.
**Why it happens:** Camera permission not declared in the native app manifest. This requires a new native build after adding.
**How to avoid:** Add `expo-image-picker` plugin to `app.json` before first build attempt. Wave 0 task.
**Warning signs:** Camera immediately returns canceled on Android; app crash on iOS.

### Pitfall 2: 409 Conflict Response Does Not Include Existing Inspection ID
**What goes wrong:** Success criteria requires surfacing "the existing open inspection is surfaced as a navigation target" — but the 409 response only contains `{ code, message }`. No inspection ID.
**Why it happens:** Backend design — the unique index fires a generic conflict.
**How to avoid:** After a 409 for `INSPECTION_ALREADY_OPEN`, fetch `GET /inspections` (limited to the user's own) and find the one with matching `objectId` and `status: 'open'`. Alternatively, maintain a client-side cache of loaded inspections.

### Pitfall 3: useLocalSearchParams Returns Strings — Break Before Service Calls
**What goes wrong:** `const { id } = useLocalSearchParams()` gives `"42"` (string). Passing to `inspectionsService.getById(id)` without parsing creates a URL `/inspections/42` that works, but zustand state comparisons like `inspection.id === id` fail silently.
**How to avoid:** Always `const numId = Number(id)` before use. Document in service types.

### Pitfall 4: Updating Both Rating and Comment Simultaneously
**What goes wrong:** The spec says "all changes are immediately PATCHed." If rating and comment are changed together, one PATCH is correct. But if the UI sends a PATCH with only `rating` when rating changes, then only `comment` when comment changes — that's two PATCHes. The backend accepts both patterns (refine checks at least one field).
**How to avoid:** The recommended pattern for "immediate PATCH" is to debounce the comment field and PATCH immediately for rating selection.

### Pitfall 5: Inspection List Unordered — Sort Required Client-Side
**What goes wrong:** `GET /inspections` returns rows in DB insert order (no ORDER BY in repository). The requirement says "sorted by scheduled date descending." Without client-side sort, the order is unpredictable.
**How to avoid:** Always sort the returned array before rendering: `sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime())`.

### Pitfall 6: Missing Content-Type Header for Multipart Upload
**What goes wrong:** Photo upload returns 400 or silently fails. axios with React Native FormData requires explicit `Content-Type: multipart/form-data` header — it does not auto-detect.
**How to avoid:** Always pass `{ headers: { 'Content-Type': 'multipart/form-data' } }` in the axios config.

### Pitfall 7: DateTimePicker Android Requires Show/Hide Toggle
**What goes wrong:** On Android, `DateTimePicker` renders as a modal that appears automatically when `show` is `true`. If not toggled off after selection, the picker re-appears on re-render.
**How to avoid:** Use `const [showPicker, setShowPicker] = useState(false)` and set to `false` in `onChange`.

---

## Code Examples

### Full Photo Upload Flow
```typescript
// Source: inspecBE/src/modules/inspections/photos.middleware.ts — field name 'photos'
// Source: types/api.ts ImagePickerAsset.uri — file:// URI
import * as ImagePicker from 'expo-image-picker';
import { apiClient } from '@/lib/api';

async function captureAndUpload(inspectionId: number, itemId: number) {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (perm.status !== 'granted') return;

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.7,
  });

  if (result.canceled || !result.assets?.[0]) return;

  const { uri } = result.assets[0];
  const formData = new FormData();
  formData.append('photos', { uri, name: `photo_${Date.now()}.jpg`, type: 'image/jpeg' } as unknown as Blob);

  const res = await apiClient.post(
    `/inspections/${inspectionId}/checklist/${itemId}/photos`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return res.data.photos; // Photo[]
}
```

### 409 Conflict Handling with Navigation Target
```typescript
// Source: inspecBE/src/repositories/inspections.repository.ts — 'INSPECTION_ALREADY_OPEN' code
import axios from 'axios';
import { inspectionsService } from '@/services/inspections.service';
import { router } from 'expo-router';
import { Alert } from 'react-native';

async function handleCreateInspection(objectId: number, scheduledDate: string) {
  try {
    const insp = await inspectionsService.create({ objectId, scheduledDate });
    router.push(`/inspection/${insp.id}`);
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 409) {
      if (err.response.data?.code === 'INSPECTION_ALREADY_OPEN') {
        // Find existing open inspection for this object
        const { data } = await inspectionsService.list(100, 0);
        const existing = data.find(
          (i) => i.objectId === objectId && i.status === 'open'
        );
        Alert.alert(
          'Inspection Already Open',
          'This object already has an open inspection.',
          [
            { text: 'Cancel', style: 'cancel' },
            ...(existing ? [{
              text: 'View Inspection',
              onPress: () => router.push(`/inspection/${existing.id}`),
            }] : []),
          ]
        );
        return;
      }
    }
    throw err;
  }
}
```

### Close Inspection with Confirmation
```typescript
import { Alert } from 'react-native';
import { inspectionsService } from '@/services/inspections.service';

function handleClose(inspectionId: number, onSuccess: () => void) {
  Alert.alert(
    'Close Inspection',
    'Are you sure you want to close this inspection? The penalty score will be calculated.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Close',
        style: 'destructive',
        onPress: async () => {
          const updated = await inspectionsService.close(inspectionId);
          onSuccess(); // Refresh inspection state with updated.penaltyScore
        },
      },
    ]
  );
}
```

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `mediaTypes: MediaTypeOptions.Images` | `mediaTypes: ['images']` | v16+ deprecation; enum still works but warns |
| `result.cancelled` (double-l) | `result.canceled` (single-l) | Typo-based runtime check failure |
| `expo-camera` for in-app camera | `expo-image-picker` delegating to OS camera | Locked decision; less code, no custom UI |
| `styled()` from nativewind v2 | `className` on components directly | Already handled by Phase 1 |

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Build tooling | Yes | 20.18.1 | — |
| expo-image-picker | INSP-06 | Not installed | — | None — must install |
| @react-native-community/datetimepicker | INSP-02 | Not installed | — | None — must install |
| expo-file-system | Photo upload | Installed (transitive) | 18.0.12 | N/A — not needed |
| @expo/vector-icons | Tab icons, UI | Installed | ^14.0.2 | — |

**Missing dependencies with no fallback:**
- `expo-image-picker` — needed for INSP-06; install with `npx expo install expo-image-picker`
- `@react-native-community/datetimepicker` — needed for INSP-02; install with `npx expo install @react-native-community/datetimepicker`

**Note:** Both are Expo SDK 52 bundled modules. Use `npx expo install` (not `npm install`) to get the correct pinned versions.

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | jest-expo ~52.0.3 + @testing-library/react-native ^12.4.0 |
| Config file | `package.json` `jest` key |
| Quick run command | `npx jest --testPathPattern="__tests__/(services|store)" --passWithNoTests` |
| Full suite command | `npx jest --passWithNoTests` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| INSP-01 | objectsService.list() calls `GET /objects?limit&offset` | unit | `npx jest __tests__/services/objects.test.ts` | No — Wave 0 |
| INSP-02 | inspectionsService.create() calls `POST /inspections`; 409 throws AxiosError | unit | `npx jest __tests__/services/inspections.test.ts` | No — Wave 0 |
| INSP-03 | inspectionsService.list() returns `{ data, total }`; client sorts by scheduledDate desc | unit | `npx jest __tests__/services/inspections.test.ts` | No — Wave 0 |
| INSP-04 | inspectionsService.getById() returns detail with checklistItems | unit | `npx jest __tests__/services/inspections.test.ts` | No — Wave 0 |
| INSP-05 | inspectionsService.updateChecklistItem() calls PATCH; at-least-one-field enforced | unit | `npx jest __tests__/services/inspections.test.ts` | No — Wave 0 |
| INSP-06 | photosService.upload() calls POST with correct multipart field name 'photos' | unit | `npx jest __tests__/services/photos.test.ts` | No — Wave 0 |
| INSP-07 | inspectionsService.close() and .reopen() call correct endpoints | unit | `npx jest __tests__/services/inspections.test.ts` | No — Wave 0 |
| INSP-08 | Penalty score read from inspection.penaltyScore; null while open | unit | `npx jest __tests__/services/inspections.test.ts` | No — Wave 0 |

### Sampling Rate
- **Per task commit:** `npx jest --testPathPattern="__tests__/services" --passWithNoTests`
- **Per wave merge:** `npx jest --passWithNoTests`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `__tests__/services/objects.test.ts` — covers INSP-01
- [ ] `__tests__/services/inspections.test.ts` — covers INSP-02, INSP-03, INSP-04, INSP-05, INSP-07, INSP-08
- [ ] `__tests__/services/photos.test.ts` — covers INSP-06

Screen-level testing (navigation, rendering) is manual-only for this phase — `@testing-library/react-native` with expo-image-picker mocks adds significant complexity without proportional value for the service-layer correctness being tested.

---

## Open Questions

1. **409 Resolution UX — Navigation Target**
   - What we know: 409 response is `{ code: 'INSPECTION_ALREADY_OPEN', message }` with no existing inspection ID
   - What's unclear: Best UX for surfacing the existing inspection. Pattern 7 above recommends a follow-up `GET /inspections` list call to find it.
   - Recommendation: Fetch inspection list after 409, filter for `objectId + status === 'open'`, navigate to that ID. If list is large, limit=1 won't work without server-side objectId filter. Fetch all up to 100 (inspector's own inspections should be manageable).

2. **Object Name in My Inspections — Cache Freshness**
   - What we know: Inspection list returns `objectId`, not object name. A local object map is needed.
   - What's unclear: If an object is renamed after inspections were created, the cache shows stale names. Phase 3 is online-only so this is a non-issue for now.
   - Recommendation: Simple `useObjectsCache` hook (Pattern 5 above) is sufficient for Phase 3.

3. **Inspection Detail Route Registration**
   - What we know: `app/_layout.tsx` has no `inspection/[id]` Stack.Screen entry yet.
   - What's unclear: Whether expo-router v4 auto-registers file-based routes without explicit Stack.Screen declaration.
   - Recommendation: Explicitly add `<Stack.Screen name="inspection/[id]" />` to root layout. The `headerShown: true` and title are needed for the back button navigation. This avoids ambiguity.

---

## Sources

### Primary (HIGH confidence)
- `inspecBE/src/modules/inspections/inspections.router.ts` — exact route definitions
- `inspecBE/src/modules/inspections/inspections.service.ts` — 409 codes, access control, penalty score logic
- `inspecBE/src/modules/inspections/inspections.schemas.ts` — exact request/response shapes
- `inspecBE/src/modules/inspections/photos.middleware.ts` — multer field name `'photos'`, 10 MB limit, accepted MIME types
- `inspecBE/src/repositories/inspections.repository.ts` — no ORDER BY confirmed; unique index `inspections_object_open_unique`
- `inspecBE/src/repositories/objects.repository.ts` — `isActive = true` filter on list
- `inspecBE/src/utils/errors.ts` — error response shape `{ code, message }`
- `inspecBE/src/db/schema/index.ts` — `checklistItemType` enum values, `inspectionStatus` enum
- `inspecMobile/node_modules/expo-image-picker/build/ImagePicker.types.d.ts` — `ImagePickerAsset.uri`, `canceled` (single-l), `MediaTypeOptions` deprecated
- `inspecMobile/node_modules/expo/bundledNativeModules.json` — `expo-image-picker: ~16.0.5`, `@react-native-community/datetimepicker: 8.2.0`
- `petHub/hooks/useImagePicker.ts` — FormData URI pattern, no expo-file-system needed

### Secondary (MEDIUM confidence)
- `inspecBE/src/modules/inspections/photos.service.ts` — deep MIME validation via magic bytes (fileTypeFromBuffer); mobile sends `image/jpeg` content-type header, backend re-validates
- React Native FormData polyfill behavior with `file://` URIs: well-established pattern, documented in Expo image picker guides

### Tertiary (LOW confidence — flag for validation)
- Android action sheet pattern using `Alert.alert` with buttons as cross-platform fallback for `ActionSheetIOS` — verify rendering behavior on Android before finalizing

---

## Metadata

**Confidence breakdown:**
- API contract: HIGH — sourced directly from inspecBE source code at exact route/schema/service level
- expo-image-picker integration: HIGH — sourced from installed package types, petHub reference pattern
- expo-file-system research flag: HIGH — resolved definitively, not needed
- Client-side sort for inspections list: HIGH — confirmed no ORDER BY in repository
- Object name lookup strategy: MEDIUM — functional, but cache invalidation is a known limitation accepted for Phase 3

**Research date:** 2026-04-09
**Valid until:** 2026-05-09 (stable backend; image picker v16 API unlikely to change in 30 days)
