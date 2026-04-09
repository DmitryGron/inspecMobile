# Feature Landscape

**Domain:** Field inspection mobile app — restaurant/catering hygiene
**Researched:** 2026-04-09
**Confidence:** HIGH (backend API schemas are authoritative; UX patterns from training data through Aug 2025)

---

## Context: What the Backend Gives Us

The backend exposes these domain objects:

- **Objects** — restaurants and catering facilities (id, name, address, type, isActive)
- **Inspections** — linked to one object, one inspector; scheduledDate; status: `open` | `closed`; penaltyScore (snapshotted at close)
- **ChecklistItems** — 3 fixed per inspection: `personal_hygiene`, `product_expiration`, `portion_standard`; rating: `bad` | `good` | `cant_evaluate`; optional comment (max 2000 chars); photos array
- **Photos** — attached per checklist item; uploaded via multipart POST; deleteable
- **Users** — role: `admin` | `user` (user = inspector); isActive flag
- **Constraint**: only one `open` inspection per object at a time (backend-enforced)

---

## Screen Inventory

### Auth Screens (both roles)

| Screen | Route | Description |
|--------|-------|-------------|
| Login | `/login` | Email + password form; receives JWT access + refresh tokens; role-aware redirect |

No registration screen. Admins create users. No forgot-password in v1.

---

### Inspector Screens (role: `user`)

Inspector gets a bottom tab bar with 2 tabs: **Inspections** and **Profile**.

| Screen | Route | Tab | Description |
|--------|-------|-----|-------------|
| My Inspections | `/(inspector)/inspections` | Inspections | List of inspector's own inspections, sorted by scheduledDate desc. Shows object name, date, status badge (open/closed), penaltyScore when closed |
| Start Inspection | `/(inspector)/inspections/new` | — (modal/push) | Select object (picker from active objects list) + pick scheduled date; submit creates inspection and pushes to Inspection Detail |
| Inspection Detail | `/(inspector)/inspections/[id]` | — (push) | Shows inspection header (object, date, status, penaltyScore if closed) + 3 checklist item cards. Reopen and Close actions. |
| Checklist Item Detail | `/(inspector)/inspections/[id]/checklist/[itemId]` | — (push) | Full-screen editing of one checklist item: rating selector, comment field, photo gallery, add-photo button |
| Profile | `/(inspector)/profile` | Profile | Shows logged-in user's email, role; logout button |

**Total inspector screens: 5**

---

### Admin Screens (role: `admin`)

Admin gets a bottom tab bar with 4 tabs: **Inspections**, **Objects**, **Users**, **Profile**.

| Screen | Route | Tab | Description |
|--------|-------|-----|-------------|
| All Inspections | `/(admin)/inspections` | Inspections | All inspections across all objects and inspectors. Filterable by status (open/closed). Shows object name, inspector email (if resolvable from ID), date, status, penaltyScore |
| Inspection Detail | `/(admin)/inspections/[id]` | — (push) | Same detail view as inspector but read-only. Admin can also reopen/close. Shows all 3 checklist items with photos. |
| Objects | `/(admin)/objects` | Objects | List of all objects (active + inactive) with type badges. Tap to edit. FAB or header button to create. |
| Create Object | `/(admin)/objects/new` | — (modal/push) | Form: name, address, type (restaurant/catering). Submit → back to list. |
| Edit Object | `/(admin)/objects/[id]` | — (push) | Same form pre-filled; includes toggle to deactivate (isActive). |
| Users | `/(admin)/users` | Users | List of all users with role badge, active status. Tap to edit. FAB or header button to create. |
| Create User | `/(admin)/users/new` | — (modal/push) | Form: email, password, role selector. |
| Edit User | `/(admin)/users/[id]` | — (push) | Edit role, toggle isActive. No password change in v1 (backend schema doesn't expose it). |
| Profile | `/(admin)/profile` | Profile | Same as inspector profile screen |

**Total admin screens: 9**

---

## Table Stakes

Features users expect in any inspection app. Missing = feels broken.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Login / secure token storage | Entry requirement | Low | expo-secure-store, not AsyncStorage |
| Object list with search/filter | Inspectors may have many objects | Low | Filter by type (restaurant/catering); search by name |
| Create inspection with date picker | Core task | Low | Native DateTimePicker; default to today |
| One-open-inspection guard | Backend enforces; app must surface it | Low | Show "active inspection" banner on object; disable Start if open one exists |
| 3-item checklist with rating | Core data collection | Low | Fixed items — no dynamic rendering needed |
| Rating selector: bad / good / cant_evaluate | Core data entry | Low | Segmented control or 3-button row, not a dropdown |
| Comment field per checklist item | Context / evidence | Low | Multi-line TextInput, character counter near 2000-char limit |
| Camera capture per checklist item | Photo evidence — essential | Medium | expo-image-picker with camera source; request permission inline |
| Photo thumbnail gallery per checklist item | Review captured evidence | Low | Horizontal scroll of thumbnails; tap to full-screen |
| Delete photo | Mistakes happen in the field | Low | Long-press or swipe-to-delete on thumbnail |
| Close inspection | Finalizes work | Low | Confirm dialog before closing (destructive action) |
| Reopen inspection | Corrections needed | Low | Confirm dialog; admin always can; inspector can if their own |
| Status badge on inspection list | Glanceable state | Low | open = blue/yellow, closed = green/grey |
| PenaltyScore display on closed inspection | Outcome visibility | Low | Shown in header; null when open |
| Logout | Session hygiene | Low | In Profile tab; clears tokens |
| Offline mutation queue | Low-signal field environments | High | Queue to AsyncStorage; drain on reconnect |
| Sync status indicator | Inspector needs confidence | Medium | Banner or icon: "Syncing...", "Synced", "Waiting for connection" |

---

## Differentiators

Features that raise quality above baseline. Not expected, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Optimistic UI for checklist item updates | Instant feedback even offline | Medium | Update local state immediately; rollback on sync failure |
| Photo capture directly from checklist item detail | No context switching | Low | Camera opens inline from the item screen; no separate "Photos" tab |
| Gallery source choice (camera vs photo library) | Flexibility for pre-taken photos | Low | Action sheet on "Add Photo" tap: "Take Photo" / "Choose from Library" |
| Inline error recovery | Field inspectors aren't always tech-savvy | Medium | Failed sync items show retry button; not just silent failures |
| Full-screen photo viewer with swipe | Natural photo review | Low | Modal with react-native-image-viewing or similar |
| Pull-to-refresh on lists | Standard mobile convention | Low | FlatList onRefresh + refreshing prop |
| Empty state illustrations | Avoid blank white screens | Low | Inspector with no inspections sees an explanatory placeholder |
| Pagination on long lists | Admin may have hundreds of inspections | Medium | Backend supports total + data pagination; infinite scroll or load-more |
| Type badge + active status on object list | Visual scanning | Low | "Restaurant" / "Catering" pill; grey out inactive objects |

---

## Anti-Features

Features to explicitly NOT build in v1.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| In-app registration / signup | Admins create accounts; self-signup creates RBAC holes | Show "Contact your admin" message if login fails |
| Password change screen | Backend schema doesn't expose it; out of scope | Defer to v2 |
| Penalty score calculator on mobile | Backend snapshots it; mobile-side calculation would diverge | Display what backend returns; never compute locally |
| Push notifications | Assignment workflow not defined | Out of scope per PROJECT.md |
| Web/browser support | Native only for v1 | Out of scope per PROJECT.md |
| Analytics / dashboard charts | List views only | Out of scope per PROJECT.md; raw lists are enough for v1 |
| Bulk inspection operations | Complexity without validated need | Single-inspection actions only |
| Offline object/user creation | High conflict risk; admin tasks need connectivity | Queue only: create inspection + checklist mutations + photos |
| Multi-photo upload in one tap | One photo per upload is simpler and matches backend route design | Multiple separate uploads |

---

## Form Patterns for Checklist Items

Each of the 3 checklist items uses the same UI pattern. Render on a dedicated Checklist Item Detail screen (not inline accordion — avoids scroll depth problems with photos).

### Rating Selector

Use a 3-segment button row, not a dropdown:

```
[ Bad ]  [ Good ]  [ Can't Evaluate ]
```

- Active segment: filled background in semantic colour (red for bad, green for good, grey for cant_evaluate)
- Inactive: outlined / ghost
- Pattern rationale: 3 fixed options, mutually exclusive, benefit from being always visible. Dropdowns add an extra tap and hide the current value when collapsed.
- Accessibility: each segment is a `TouchableOpacity` with `accessibilityRole="radio"` and `accessibilityState={{ checked }}`.

### Comment Field

- `TextInput` with `multiline`, `numberOfLines={4}`, `maxLength={2000}`
- Character counter in bottom-right corner: `{current}/{2000}`, turns amber at 1800+
- Placeholder: "Add notes (optional)"
- Keyboard: default (not numeric)
- Auto-save pattern: debounce PATCH on blur or after 1.5s of inactivity. Do NOT require an explicit "Save" button — inspectors are filling many fields.

### Photo Section

```
[Photo 1]  [Photo 2]  [+ Add Photo]
  (80x80)   (80x80)     (80x80 dashed)
```

- Horizontal scroll row of 80×80 thumbnails, then a dashed "Add Photo" tile at the end
- Tapping a thumbnail opens full-screen viewer (modal)
- Long-press a thumbnail shows "Delete" action sheet or inline X button
- Tapping "Add Photo" shows an action sheet: "Take Photo" / "Choose from Library" / "Cancel"
- Photo upload is a separate POST per photo (matches backend route); show upload progress indicator on the tile (circular progress overlay)
- Failed uploads show a red exclamation badge; tapping retries

---

## Photo Capture UX

**Decision: Camera-primary, library as secondary option.** Hygiene inspections require contemporaneous evidence; camera is the primary source. Library access prevents losing photos taken moments before opening the app.

### Flow

1. Inspector taps "Add Photo" tile on Checklist Item Detail
2. Action sheet appears:
   - "Take Photo" → opens device camera via `expo-image-picker` (`launchCameraAsync`)
   - "Choose from Library" → opens media library via `expo-image-picker` (`launchImageLibraryAsync`)
   - "Cancel" → dismisses
3. Permission not granted → show inline permission request explanation + "Open Settings" button. Do NOT silently fail.
4. Photo selected → immediate thumbnail preview added to row in `pending_upload` state (grey overlay + spinner)
5. Upload starts immediately (not deferred to inspection close):
   - Online: POST `/:id/checklist/:itemId/photos` multipart; on success, thumbnail overlay clears
   - Offline: enqueue the upload operation; thumbnail shows "waiting" badge (cloud icon with slash)
6. Upload success: thumbnail is live; photo has a `photoId` from backend
7. Upload failure (non-offline): thumbnail shows red error badge; tap to retry

### Image Handling

- Resize before upload: `expo-image-picker` `quality: 0.7`, max dimensions 1920×1920. This keeps uploads fast on mobile data.
- Do not compress to less than 0.5 quality — photo evidence must be legible.
- File format: JPEG (default from expo-image-picker).

---

## Offline UX

### What Gets Queued

Only mutations. Reads never queue (stale data is shown until online).

| Operation | Queued? | Notes |
|-----------|---------|-------|
| Create inspection | Yes | objectId + scheduledDate stored; POST on reconnect |
| PATCH checklist item (rating/comment) | Yes | Last write wins; only final state matters |
| POST photo upload | Yes | Photo file (base64 or file URI) stored locally; upload on reconnect |
| DELETE photo | Yes | Low priority; queue like other mutations |
| GET lists / detail | No | Show last cached data with "last synced at" timestamp |

### Queue Implementation Approach

Use `zustand` store with persistence (zustand/middleware `persist` backed by `AsyncStorage`). Each queue entry:

```typescript
type QueuedOperation = {
  id: string;           // uuid
  type: 'create_inspection' | 'update_checklist_item' | 'upload_photo' | 'delete_photo';
  payload: Record<string, unknown>;
  localPhotoUri?: string; // for photo uploads
  createdAt: string;
  retryCount: number;
  lastError?: string;
};
```

Queue drains in FIFO order when `NetInfo.isConnected` becomes true (via `@react-native-community/netinfo`).

### Sync Status Communication

**Global indicator:** A small persistent bar or icon in the tab bar / app header. Three states:

| State | Visual | When |
|-------|--------|------|
| Online, queue empty | No indicator (clean UI) | Default happy path |
| Syncing | Subtle animated spinner + "Syncing..." text in a top banner | Queue draining |
| Offline with pending items | Yellow banner: "Offline — X changes pending" | No connection + queue has items |
| Offline, no pending items | No banner (user has nothing at risk) | No connection + empty queue |

**Per-item indicators:**

- Checklist item row that has unsaved local state: shows a small "pending" dot or cloud icon
- Photo thumbnail with queued upload: cloud-slash icon overlay
- Inspection row created offline (not yet synced): italic title or "Pending sync" badge

**Never silently swallow errors.** A sync failure (e.g., 409 Conflict because backend rejected an operation) must surface as an actionable notification — not just log to console.

### Conflict Handling

The main conflict scenario: inspector creates an inspection for an object that already has one open (backend returns 409). The mobile app must:

1. Display error clearly: "This object already has an open inspection."
2. Remove the failed create from the queue.
3. Trigger a refresh of the inspections list so the existing open inspection appears.

---

## Role Differences: Nav & Screens

### Bottom Tab Structure

**Inspector (role: `user`)**

```
Tab 1: Inspections  (clipboard icon)
Tab 2: Profile      (person icon)
```

Rationale: Inspectors do one thing — fill inspections. Two tabs keeps navigation minimal. "Start Inspection" is an action within the Inspections tab (FAB or header button), not a tab.

**Admin (role: `admin`)**

```
Tab 1: Inspections  (clipboard icon)
Tab 2: Objects      (building icon)
Tab 3: Users        (people icon)
Tab 4: Profile      (person icon)
```

Rationale: Admins manage 3 independent resource types. Each deserves a tab for direct access. If 4 tabs feels crowded, consolidate Users into Profile tab (Profile + Settings + Users), but 4 is fine on mobile.

### Feature Access Matrix

| Feature | Inspector | Admin |
|---------|-----------|-------|
| See own inspections | Yes | — |
| See all inspections | No | Yes |
| Create inspection | Yes | Yes (if needed) |
| Fill checklist items | Yes | Yes (if needed) |
| Close/reopen inspection | Own only | All |
| View objects | Yes (for picker) | Yes (full management) |
| Create/edit/deactivate objects | No | Yes |
| View users | No | Yes |
| Create/edit/deactivate users | No | Yes |
| Logout | Yes | Yes |

### Role-Aware Routing

Token payload contains `role`. On app start (after hydrating tokens from SecureStore):

1. Decode JWT to read `role`
2. Route to `/(inspector)/` or `/(admin)/` group accordingly
3. If token missing or expired → route to `/login`
4. Protect each route group with a layout guard (`useSegments` + `useRouter` in `_layout.tsx`)

Admin navigating to an inspector route (or vice versa) redirects to their default tab. This prevents URL-bar hacking in Expo Go / deep links.

---

## Feature Dependencies

```
Login → All screens (JWT required)
Object list → Start Inspection (need objectId to create)
Create Inspection → Inspection Detail (navigate after creation)
Inspection Detail → Checklist Item Detail (tap a checklist item row)
Checklist Item Detail → Photo capture + Photo viewer
NetInfo → Offline queue drain (connectivity detection gates sync)
```

---

## MVP Recommendation

Build in this order:

1. **Auth** (login screen, token storage, role routing) — gates everything
2. **Inspector: Object list + Start Inspection** — first real user action
3. **Inspector: Inspection Detail + Checklist Item Detail** — core value
4. **Photo capture** (camera + library) — without this, inspectors can't complete their job
5. **Close/Reopen inspection** — completes the lifecycle
6. **Admin: Inspections list + detail** (read-only) — admin oversight
7. **Admin: Object management** — CRUD
8. **Admin: User management** — CRUD
9. **Offline queue + sync status** — reliability layer

Defer to post-MVP:
- Full-screen photo viewer (usable without it; thumbnails suffice)
- Character counter on comment (nice to have)
- Pagination (small datasets initially; add when list grows)
- Inline error recovery UI for failed sync (basic error banner is sufficient for v1)

---

## Sources

- Backend API schemas: `/Users/dmytroskumin/frameworks/inspec/inspecBE/src/modules/inspections/inspections.schemas.ts`
- Backend routes: `/Users/dmytroskumin/frameworks/inspec/inspecBE/src/modules/inspections/inspections.router.ts`
- Backend object/user schemas: `/Users/dmytroskumin/frameworks/inspec/inspecBE/src/modules/objects/objects.schemas.ts`, `.../users/users.schemas.ts`
- Project requirements: `/Users/dmytroskumin/frameworks/inspec/inspecMobile/.planning/PROJECT.md`
- Reference app routing pattern: `/Users/dmytroskumin/frameworks/petHub/app/(tabs)/_layout.tsx`
- UX patterns (segmented controls, offline banners, photo UX): training data through Aug 2025 — MEDIUM confidence; standard mobile conventions unlikely to have changed materially
- expo-image-picker photo quality/resize guidance: training data — LOW confidence; verify current API at https://docs.expo.dev/versions/latest/sdk/imagepicker/
