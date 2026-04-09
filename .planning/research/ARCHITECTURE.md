# Architecture Patterns

**Project:** inspecMobile
**Researched:** 2026-04-09
**Confidence:** HIGH (based on petHub reference app — same stack, confirmed working; inspecBE source — exact API contract)

---

## Recommended Architecture

Three-layer separation:

1. **Navigation layer** — expo-router v4 file-based routing, route groups for auth/tabs/role
2. **State layer** — Zustand v5 for client state (auth tokens, offline queue), direct axios for server mutations
3. **HTTP layer** — axios instance with interceptor chain for JWT attach + silent refresh

No react-query. The offline queue and role-conditional routing require owning the request lifecycle explicitly. react-query's offline mode (`networkMode: 'offlineFirst'`) does not queue mutations for ordered replay — it retries on reconnect but does not preserve order or handle multipart photo uploads. Custom queue is mandatory for this use case.

---

## Folder Structure

```
inspecMobile/
├── app/                            # expo-router v4 file-based routing
│   ├── _layout.tsx                 # Root layout: loads auth store, redirects
│   ├── +not-found.tsx
│   ├── (auth)/                     # Route group — not in URL path
│   │   ├── _layout.tsx             # Stack navigator, no header
│   │   └── login.tsx               # /login
│   ├── (inspector)/                # Route group — inspector tabs
│   │   ├── _layout.tsx             # Tabs navigator (inspector tabs only)
│   │   ├── objects.tsx             # /objects — object list
│   │   ├── inspections.tsx         # /inspections — own inspections
│   │   └── profile.tsx             # /profile
│   ├── (admin)/                    # Route group — admin tabs
│   │   ├── _layout.tsx             # Tabs navigator (admin tabs only)
│   │   ├── inspections.tsx         # /inspections — all inspections
│   │   ├── objects.tsx             # /objects — object management
│   │   ├── users.tsx               # /users — user management
│   │   └── profile.tsx             # /profile
│   └── inspection/
│       └── [id].tsx                # /inspection/:id — inspection detail (shared)
│
├── store/
│   ├── auth/
│   │   ├── authSlice.ts            # Zustand slice: tokens, user, role
│   │   └── authStore.ts            # create() wrapping authSlice
│   ├── queue/
│   │   ├── queueSlice.ts           # Zustand slice: pending mutations array
│   │   └── queueStore.ts           # create() + persist middleware
│   └── index.ts                    # Re-exports for convenience
│
├── lib/
│   ├── axios.ts                    # Axios instance + interceptors
│   └── netInfo.ts                  # NetInfo subscription + connectivity atom
│
├── services/
│   ├── auth.service.ts             # login(), refresh(), logout() — raw axios calls
│   ├── inspections.service.ts      # createInspection(), updateChecklistItem(), etc.
│   ├── objects.service.ts          # listObjects(), getObject(), etc.
│   ├── users.service.ts            # listUsers(), createUser(), etc.
│   └── queue.processor.ts          # processQueue() — drains queue on reconnect
│
├── hooks/
│   ├── useAuth.ts                  # Reads authStore, exposes login/logout
│   ├── useOfflineQueue.ts          # Enqueue mutation, read queue status
│   ├── useConnectivity.ts          # Boolean isOnline + event subscription
│   └── useRoleRouter.ts            # Redirect logic based on role after login
│
├── components/
│   ├── SyncStatusBar.tsx           # Visual indicator: queue length / syncing / error
│   ├── InspectionCard.tsx
│   ├── ChecklistItem.tsx
│   └── PhotoCapture.tsx
│
├── types/
│   ├── api.ts                      # Response shapes from inspecBE
│   └── queue.ts                    # QueuedMutation type
│
└── constants/
    └── routes.ts                   # Typed route constants
```

---

## Component Boundaries

| Layer | Files | Responsibility | Communicates With |
|-------|-------|---------------|-------------------|
| Navigation | `app/**/_layout.tsx`, `app/**/*.tsx` | Screen rendering, route guards | Reads authStore for redirect decisions |
| Auth store | `store/auth/` | Access token, refresh token, user id, role | Written by authSlice; read by axios interceptor and root layout |
| Queue store | `store/queue/` | Array of pending mutations, persisted to AsyncStorage | Written by hooks; drained by queue.processor |
| HTTP layer | `lib/axios.ts` | JWT injection, silent refresh, 401 handling | Reads/writes authStore directly (outside React tree) |
| Services | `services/*.ts` | One function per API endpoint | Calls axios instance; never touches stores directly |
| Queue processor | `services/queue.processor.ts` | Ordered drain of queue on reconnect | Calls services; updates queue store |

---

## Data Flow

**Online mutation:**
```
Component → service function → axios instance → interceptor attaches token → API
                                                 ↳ on 401: silent refresh → retry
```

**Offline mutation:**
```
Component → useOfflineQueue.enqueue(mutation) → queueStore (persisted)
                                                 ↳ SyncStatusBar reads queue.length

On reconnect:
NetInfo event → queue.processor.processQueue() → drain in order → each service call
                                                  ↳ on failure: mark item as failed, stop drain
```

**Auth state machine on app start:**
```
RootLayout mounts → authStore.initialize() reads SecureStore
  → tokens present + not expired → redirect to role tab group
  → tokens present + access expired → attempt silent refresh
      → success → redirect to role tab group
      → failure → redirect to (auth)/login
  → no tokens → redirect to (auth)/login
```

---

## expo-router v4 Route Groups and Role-Based Tabs

### Root Layout (`app/_layout.tsx`)

The root layout is the single place that decides which route group the user lands in. It reads the auth store synchronously on mount (tokens loaded from SecureStore during `authStore.initialize()`), then uses `router.replace()` to push into the correct group.

```typescript
// app/_layout.tsx
import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { useAuthStore } from '@/store/auth/authStore';

export default function RootLayout() {
  const { status, role } = useAuthStore();

  useEffect(() => {
    if (status === 'loading') return; // Still reading SecureStore

    if (status === 'unauthenticated') {
      router.replace('/(auth)/login');
      return;
    }

    // Authenticated: route by role
    if (role === 'admin') {
      router.replace('/(admin)/inspections');
    } else {
      router.replace('/(inspector)/objects');
    }
  }, [status, role]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(inspector)" />
      <Stack.Screen name="(admin)" />
      <Stack.Screen name="inspection/[id]" options={{ headerShown: true }} />
    </Stack>
  );
}
```

### Inspector Tab Layout (`app/(inspector)/_layout.tsx`)

```typescript
import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function InspectorTabLayout() {
  return (
    <Tabs>
      <Tabs.Screen
        name="objects"
        options={{
          title: 'Objects',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'business' : 'business-outline'} color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="inspections"
        options={{
          title: 'My Inspections',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'clipboard' : 'clipboard-outline'} color={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} color={color} size={24} />
          ),
        }}
      />
    </Tabs>
  );
}
```

### Admin Tab Layout (`app/(admin)/_layout.tsx`)

Same pattern with four tabs: inspections, objects, users, profile.

### Key expo-router v4 Routing Rules

- Route groups `(name)` are stripped from the URL — `/(inspector)/objects` renders as `/objects` in the URL
- Both `(inspector)` and `(admin)` can have a screen named `inspections.tsx` without conflict because they are separate groups
- `router.replace()` for auth redirects (not `push`) — prevents back-navigation to login after successful auth
- The `inspection/[id]` screen lives outside both tab groups so it can be pushed from either role's navigation stack

---

## State Management: Zustand Stores

### Auth Store (`store/auth/authSlice.ts`)

Mirrors the petHub slice pattern (`StateCreator` + `create()`). Uses `expo-secure-store` for token persistence (not AsyncStorage — tokens are credentials).

```typescript
import * as SecureStore from 'expo-secure-store';
import { StateCreator } from 'zustand';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  refreshToken: string | null;
  userId: number | null;
  role: 'admin' | 'user' | null;
}

export interface AuthActions {
  initialize: () => Promise<void>;
  setTokens: (access: string, refresh: string) => Promise<void>;
  clearTokens: () => Promise<void>;
  // updateAccessToken is called by the axios interceptor after silent refresh
  updateAccessToken: (access: string) => Promise<void>;
}

export const createAuthSlice: StateCreator<
  AuthState & AuthActions,
  [],
  [],
  AuthState & AuthActions
> = (set) => ({
  status: 'loading',
  accessToken: null,
  refreshToken: null,
  userId: null,
  role: null,

  initialize: async () => {
    const access = await SecureStore.getItemAsync('accessToken');
    const refresh = await SecureStore.getItemAsync('refreshToken');
    if (!access || !refresh) {
      set({ status: 'unauthenticated' });
      return;
    }
    // Decode role from JWT payload (no verification needed client-side — server verifies)
    const payload = JSON.parse(atob(access.split('.')[1]));
    set({
      status: 'authenticated',
      accessToken: access,
      refreshToken: refresh,
      userId: payload.sub,
      role: payload.role,
    });
  },

  setTokens: async (access, refresh) => {
    await SecureStore.setItemAsync('accessToken', access);
    await SecureStore.setItemAsync('refreshToken', refresh);
    const payload = JSON.parse(atob(access.split('.')[1]));
    set({
      status: 'authenticated',
      accessToken: access,
      refreshToken: refresh,
      userId: payload.sub,
      role: payload.role,
    });
  },

  updateAccessToken: async (access) => {
    await SecureStore.setItemAsync('accessToken', access);
    set({ accessToken: access });
  },

  clearTokens: async () => {
    await SecureStore.deleteItemAsync('accessToken');
    await SecureStore.deleteItemAsync('refreshToken');
    set({ status: 'unauthenticated', accessToken: null, refreshToken: null, userId: null, role: null });
  },
});
```

### Queue Store (`store/queue/queueSlice.ts`)

Persisted to AsyncStorage via zustand `persist` middleware. The queue is an ordered array — order matters for `createInspection → updateChecklistItem → uploadPhoto` chains.

```typescript
import { StateCreator } from 'zustand';

export type MutationType =
  | 'CREATE_INSPECTION'
  | 'UPDATE_CHECKLIST_ITEM'
  | 'UPLOAD_PHOTO'
  | 'CLOSE_INSPECTION'
  | 'REOPEN_INSPECTION';

export interface QueuedMutation {
  id: string;           // uuid — for deduplication
  type: MutationType;
  payload: unknown;     // typed per mutation type in types/queue.ts
  localRef?: string;    // for CREATE_INSPECTION: local temp id to remap to server id
  status: 'pending' | 'processing' | 'failed';
  failureReason?: string;
  enqueuedAt: string;   // ISO timestamp
  attempts: number;
}

export interface QueueState {
  mutations: QueuedMutation[];
  isSyncing: boolean;
}

export interface QueueActions {
  enqueue: (mutation: Omit<QueuedMutation, 'status' | 'attempts' | 'enqueuedAt'>) => void;
  markProcessing: (id: string) => void;
  markDone: (id: string) => void;
  markFailed: (id: string, reason: string) => void;
  setSyncing: (value: boolean) => void;
  clearFailed: () => void;
}

export const createQueueSlice: StateCreator<
  QueueState & QueueActions,
  [],
  [],
  QueueState & QueueActions
> = (set) => ({
  mutations: [],
  isSyncing: false,

  enqueue: (mutation) =>
    set((state) => ({
      mutations: [
        ...state.mutations,
        { ...mutation, status: 'pending', attempts: 0, enqueuedAt: new Date().toISOString() },
      ],
    })),

  markProcessing: (id) =>
    set((state) => ({
      mutations: state.mutations.map((m) =>
        m.id === id ? { ...m, status: 'processing', attempts: m.attempts + 1 } : m
      ),
    })),

  markDone: (id) =>
    set((state) => ({
      mutations: state.mutations.filter((m) => m.id !== id),
    })),

  markFailed: (id, reason) =>
    set((state) => ({
      mutations: state.mutations.map((m) =>
        m.id === id ? { ...m, status: 'failed', failureReason: reason } : m
      ),
    })),

  setSyncing: (value) => set({ isSyncing: value }),

  clearFailed: () =>
    set((state) => ({
      mutations: state.mutations.filter((m) => m.status !== 'failed'),
    })),
});
```

The store wraps this slice with `persist`:

```typescript
// store/queue/queueStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createQueueSlice, QueueState, QueueActions } from './queueSlice';

export const useQueueStore = create<QueueState & QueueActions>()(
  persist(
    (set, get, api) => createQueueSlice(set, get, api),
    {
      name: 'offline-queue',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
```

---

## JWT Token Refresh Interceptor Pattern

The interceptor lives in `lib/axios.ts`. It handles the token-rotation flow from inspecBE: `POST /auth/refresh` with `{ refreshToken }` in the body returns a new `{ accessToken, refreshToken }` pair.

The critical challenge is concurrent 401s — multiple in-flight requests all failing simultaneously must not each trigger a separate refresh. A shared `refreshPromise` serializes them.

```typescript
// lib/axios.ts
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth/authStore';

// Extend config type to track retry state
interface RetryConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

export const apiClient = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 15_000,
});

// ---- Request interceptor: attach access token ----
apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// ---- Response interceptor: silent refresh on 401 ----

// Singleton promise to serialize concurrent refresh attempts
let refreshPromise: Promise<void> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig;

    // Only handle 401s, only retry once, only when we have a refresh token
    const { refreshToken, clearTokens, updateAccessToken, setTokens } = useAuthStore.getState();
    const is401 = error.response?.status === 401;
    const alreadyRetried = config._retried === true;

    if (!is401 || alreadyRetried || !refreshToken) {
      if (is401 && !refreshToken) {
        // No refresh token — force logout
        await clearTokens();
      }
      return Promise.reject(error);
    }

    config._retried = true;

    // Serialize concurrent refreshes: if one is in flight, wait for it
    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const res = await axios.post(
            `${process.env.EXPO_PUBLIC_API_URL}/auth/refresh`,
            { refreshToken }
          );
          const { accessToken: newAccess, refreshToken: newRefresh } = res.data;
          await setTokens(newAccess, newRefresh);
        } catch {
          // Refresh failed — clear tokens, trigger logout in root layout
          await clearTokens();
          throw error; // Re-throw so all waiting callers reject
        } finally {
          refreshPromise = null;
        }
      })();
    }

    try {
      await refreshPromise;
    } catch {
      return Promise.reject(error);
    }

    // Retry the original request with the new token
    const { accessToken: freshToken } = useAuthStore.getState();
    config.headers.Authorization = `Bearer ${freshToken}`;
    return apiClient(config);
  }
);
```

**Why call `useAuthStore.getState()` directly (not a hook):** The interceptor runs outside React component tree. Zustand stores expose `.getState()` for exactly this — it is the documented pattern for non-React consumers.

---

## Offline Queue Implementation

### Queue Entry Types (`types/queue.ts`)

```typescript
export type CreateInspectionPayload = {
  objectId: number;
  scheduledDate: string;  // ISO
  localRef: string;       // UUID generated client-side, used to link follow-up mutations
};

export type UpdateChecklistItemPayload = {
  inspectionId: number | null;  // null until CREATE_INSPECTION synced; use localRef instead
  localInspectionRef: string | null;
  itemId: number;
  rating: 'bad' | 'good' | 'cant_evaluate';
  comment?: string;
};

export type UploadPhotoPayload = {
  inspectionId: number | null;
  localInspectionRef: string | null;
  itemId: number;
  localFileUri: string;  // file:// URI from camera, stored until sync
};

export type CloseInspectionPayload = {
  inspectionId: number;
};
```

### Queue Processor (`services/queue.processor.ts`)

Processes mutations in FIFO order. Stops on first failure to preserve ordering — a photo upload must not be attempted before its parent inspection is created.

```typescript
import { useQueueStore } from '@/store/queue/queueStore';
import { inspectionsService } from './inspections.service';

// Maps localRef → server-assigned id after CREATE_INSPECTION succeeds
const localRefToServerId = new Map<string, number>();

export async function processQueue(): Promise<void> {
  const store = useQueueStore.getState();
  const { mutations, setSyncing, markProcessing, markDone, markFailed } = store;

  const pending = mutations.filter((m) => m.status === 'pending');
  if (pending.length === 0) return;

  setSyncing(true);

  for (const mutation of pending) {
    markProcessing(mutation.id);

    try {
      switch (mutation.type) {
        case 'CREATE_INSPECTION': {
          const p = mutation.payload as CreateInspectionPayload;
          const result = await inspectionsService.createInspection({
            objectId: p.objectId,
            scheduledDate: p.scheduledDate,
          });
          // Store mapping so downstream mutations can resolve the real id
          localRefToServerId.set(p.localRef, result.id);
          break;
        }

        case 'UPDATE_CHECKLIST_ITEM': {
          const p = mutation.payload as UpdateChecklistItemPayload;
          // Resolve server id if this was enqueued before CREATE_INSPECTION synced
          const inspectionId = p.inspectionId ??
            (p.localInspectionRef ? localRefToServerId.get(p.localInspectionRef) : undefined);
          if (!inspectionId) {
            throw new Error('Cannot resolve inspection id — prerequisite CREATE_INSPECTION not synced');
          }
          await inspectionsService.updateChecklistItem(inspectionId, p.itemId, {
            rating: p.rating,
            comment: p.comment,
          });
          break;
        }

        case 'UPLOAD_PHOTO': {
          const p = mutation.payload as UploadPhotoPayload;
          const inspectionId = p.inspectionId ??
            (p.localInspectionRef ? localRefToServerId.get(p.localInspectionRef) : undefined);
          if (!inspectionId) {
            throw new Error('Cannot resolve inspection id for photo upload');
          }
          await inspectionsService.uploadPhoto(inspectionId, p.itemId, p.localFileUri);
          break;
        }

        case 'CLOSE_INSPECTION': {
          const p = mutation.payload as CloseInspectionPayload;
          await inspectionsService.closeInspection(p.inspectionId);
          break;
        }
      }

      markDone(mutation.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      markFailed(mutation.id, message);
      // Stop processing — later mutations may depend on this one
      break;
    }
  }

  setSyncing(false);
}
```

### Triggering the Processor (`hooks/useConnectivity.ts`)

```typescript
import { useEffect, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { processQueue } from '@/services/queue.processor';

export function useConnectivity() {
  const wasOffline = useRef(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const isOnline = state.isConnected && state.isInternetReachable;

      if (!isOnline) {
        wasOffline.current = true;
      } else if (wasOffline.current) {
        // Transitioned from offline → online: drain queue
        wasOffline.current = false;
        processQueue().catch(console.error);
      }
    });

    return unsubscribe;
  }, []);
}
```

Mount `useConnectivity()` once in the root layout so it is active for the entire app session.

### Photo Upload to inspecBE

The backend expects multipart/form-data. When online, call directly. When offline, store the local file URI and replay via FormData on sync.

```typescript
// services/inspections.service.ts (photo upload portion)
async uploadPhoto(inspectionId: number, itemId: number, localUri: string) {
  const formData = new FormData();
  // React Native FormData accepts { uri, name, type }
  formData.append('photos', {
    uri: localUri,
    name: `photo_${Date.now()}.jpg`,
    type: 'image/jpeg',
  } as unknown as Blob);

  return apiClient.post(
    `/inspections/${inspectionId}/checklist/${itemId}/photos`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
}
```

**Note:** Local file URIs from `expo-camera` or `expo-image-picker` persist across app restarts within the app's cache directory. Files should not be deleted until the upload mutation is marked done.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Using `href` Navigation for Role Redirect

**What:** `<Redirect href="/(admin)/inspections" />` in the root layout component body.

**Why bad:** Causes a visible flash — the component renders, then immediately navigates. `router.replace()` inside a `useEffect` that fires after the auth store initializes is cleaner and avoids the flash.

**Instead:** `useEffect` on `[status, role]` from authStore calling `router.replace()`.

### Anti-Pattern 2: Calling refresh endpoint from inside the queue processor

**What:** Queue processor encounters 401 while replaying mutations and tries to refresh the token itself.

**Why bad:** The axios interceptor already handles 401s transparently. The queue processor calls the same `apiClient` instance, so refresh happens automatically without any extra code in the processor.

**Instead:** Queue processor just calls service functions normally. The interceptor handles token refresh transparently.

### Anti-Pattern 3: Persisting access tokens to AsyncStorage

**What:** Storing `accessToken` in AsyncStorage (unencrypted key-value store) alongside other app data.

**Why bad:** AsyncStorage is unencrypted on Android. Access tokens extracted from AsyncStorage can be replayed for 15 minutes. expo-secure-store uses iOS Keychain / Android Keystore.

**Instead:** Both `accessToken` and `refreshToken` go to `expo-secure-store`. The access token expires in 15 minutes and can be re-issued; the refresh token is the crown jewel.

### Anti-Pattern 4: Starting queue drain without checking queue store rehydration

**What:** Calling `processQueue()` on app start before zustand `persist` middleware has rehydrated the queue from AsyncStorage.

**Why bad:** The queue appears empty on first read; mutations are silently skipped.

**Instead:** Read `useQueueStore.persist.hasHydrated()` before triggering drain. Or trigger drain only on the NetInfo reconnect event (rehydration is guaranteed to have completed by the time the user's connection comes back).

### Anti-Pattern 5: One tab group with `tabBarButton` conditionally hidden

**What:** Single `(tabs)` layout with `<Tabs.Screen ... options={{ tabBarButton: () => null }} />` for role-specific tabs.

**Why bad:** All screens are still in the route tree and can be navigated to directly via deep link regardless of role. The visual hiding is not access control.

**Instead:** Separate `(inspector)` and `(admin)` route groups. The root layout only renders into the correct group. A deep link to `/(admin)/users` while authenticated as inspector hits a non-existent route (404) rather than a hidden-but-accessible screen.

---

## Scalability Considerations

| Concern | Current (MVP) | Later |
|---------|--------------|-------|
| Queue storage | AsyncStorage via zustand persist | Same — queue size is bounded (inspections/day per user is small) |
| Photo storage | Local file URI until sync | If S3: store presigned URL instead of local URI in queue payload |
| Token storage | expo-secure-store (per-device) | Same — no cross-device session management in v1 |
| Concurrent queue drains | Single processor, stopped on failure | Add a lock (boolean in store) to prevent re-entry if processQueue called twice |
| Role routing | Two separate route groups | Add groups as roles are added — no structural change needed |

---

## Sources

- petHub reference app (`/Users/dmytroskumin/frameworks/petHub`) — confirmed expo-router v4 route groups pattern, Zustand slice pattern with StateCreator, tab layout structure. HIGH confidence.
- inspecBE source (`/Users/dmytroskumin/frameworks/inspec/inspecBE/src/`) — exact API contract: `POST /auth/login` returns `{accessToken, refreshToken}`, `POST /auth/refresh` takes `{refreshToken}`, access token 15min, refresh token 7d, rotation-based (new pair each refresh), roles are `'admin' | 'user'`. HIGH confidence.
- Zustand v5 persist middleware: `createJSONStorage` + `AsyncStorage` pattern is the documented approach for React Native. MEDIUM confidence (training data through Aug 2025; verify zustand v5 persist API hasn't changed).
- `@react-native-community/netinfo` for connectivity detection: the standard library for this in React Native / Expo. MEDIUM confidence — verify it is compatible with Expo 52 before adding.
- expo-secure-store for JWT storage: explicitly called out in PROJECT.md constraints. HIGH confidence.
- axios interceptor singleton refresh promise pattern: well-established pattern to prevent thundering herd on concurrent 401s. HIGH confidence (training data).
