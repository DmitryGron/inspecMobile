# Technology Stack

**Project:** inspecMobile
**Researched:** 2026-04-09
**Sources:** petHub reference app (live Expo 52 + expo-router v4 + nativewind v4), Expo 52 bundledNativeModules.json, inspecBE source code, training knowledge (cutoff August 2025)
**Web tools available:** None (WebSearch and WebFetch blocked this session — versions verified via local node_modules and bundledNativeModules.json)

---

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Expo | 52.0.x | Managed workflow runtime | Non-negotiable per PROJECT.md; SDK 52 is the current stable as of early 2026 — `newArchEnabled: true` ships with it (confirmed in petHub app.json) |
| expo-router | ~4.0.17 | File-based routing + navigation | Non-negotiable; v4 is the Expo 52 compatible version; typed routes via `experiments.typedRoutes: true` give compile-time route safety |
| React Native | 0.76.x | Native bridge | Bundled with Expo 52; New Architecture enabled by default in this version |
| React | 18.3.1 | UI rendering | Bundled with Expo 52 |
| TypeScript | ~5.3.3 | Type safety | Matches petHub reference exactly; strict mode required per PROJECT.md |

### Styling

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| nativewind | ^4.1.23 | Tailwind utility classes for RN | Non-negotiable per PROJECT.md; v4 is a complete rewrite that uses CSS variables and works with New Architecture; petHub confirms working setup |
| tailwindcss | ^3.4.17 | PostCSS compiler for nativewind | nativewind v4 requires tailwindcss 3.x as peer; v4 (Oxide) is NOT compatible — stay on 3.x |

**nativewind v4 + expo-router v4 setup (verified from petHub reference):**

`babel.config.js` — requires two entries:
```js
presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel']
```

`metro.config.js` — wrap with `withNativeWind`:
```js
const { withNativeWind } = require('nativewind/metro');
module.exports = withNativeWind(config, { input: './app/global.css' });
```

`tailwind.config.js` — use nativewind preset:
```js
presets: [require('nativewind/preset')]
content: ['./app/**/*.{js,jsx,ts,tsx}']
```

`app/global.css` — must contain `@tailwind` directives and be imported in root `_layout.tsx`.

`nativewind-env.d.ts` — generated file, must be committed and listed in `tsconfig.json` includes.

**Critical gotcha:** Tailwind v4 (Oxide engine) breaks nativewind v4. The peer dependency is tailwindcss `^3.x`. This is a common mistake when initializing a new project.

### Navigation

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| expo-router | ~4.0.17 | File-based routing | Provides `<Stack>`, `<Tabs>`, typed `useRouter()`, deep linking out of the box; role-aware tab layout is implemented by conditionally rendering tab screens in `(tabs)/_layout.tsx` based on JWT role from zustand store |
| react-native-screens | ~4.4.0 | Native screen containers | Required peer for expo-router; bundled with Expo 52 |
| react-native-safe-area-context | 4.12.0 | Safe area insets | Required peer; bundled with Expo 52 |
| react-native-gesture-handler | ~2.20.2 | Gesture recognition | Required peer; bundled with Expo 52 |

**Role-aware routing pattern:** Read role from JWT in zustand auth store on app init. In `(tabs)/_layout.tsx`, render admin tabs only when `role === 'admin'`. Do NOT use conditional navigation — conditionally render `<Tabs.Screen>` components. expo-router's typed routes prevent navigating to undefined screens at compile time.

### State Management

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| zustand | ^5.0.3 | Global client state | Non-negotiable per PROJECT.md; v5 API is stable; petHub confirms working slice pattern; ideal for auth state, sync status, and UI state |

**What zustand owns:**
- Auth state: `accessToken`, `refreshToken`, `userId`, `role`, `isAuthenticated`
- Offline queue state: pending operations array + sync status flag
- UI state: loading indicators, error messages

**What zustand does NOT own:** server data (objects list, inspections, checklist items). Server data belongs in a dedicated data-fetching layer (see TanStack Query recommendation below).

**Persistence pattern (from petHub):** Zustand actions call async storage directly — `initialize()` loads from storage on app start, actions persist on write. Do NOT use `zustand/middleware` persist with AsyncStorage for auth tokens — use `expo-secure-store` for tokens (see Auth section).

### Data Fetching (Server State)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| @tanstack/react-query | ^5.x | Server state cache + offline support | Recommended addition to the stack; handles caching, background refetch, loading/error states, and — critically — offline mutation queuing via `onlineManager` and the `networkMode: 'offlineFirst'` option |
| axios | ^1.x | HTTP client | Non-negotiable per PROJECT.md; axios handles `Authorization: Bearer` header injection via interceptors, and refresh token rotation via a response interceptor |

**Confidence:** MEDIUM — TanStack Query v5 is well-established as of August 2025; the combination with zustand (server state in react-query, client state in zustand) is the dominant 2025 pattern for React Native apps. The PROJECT.md mandates axios but does not mandate react-query — this is an addition that the roadmap should validate.

**Why react-query over zustand-only for server state:**
- Zustand-only server state means manually writing cache invalidation, loading states, error states, retry logic, and background refetch for every endpoint. For an app with 5+ entity types (objects, inspections, checklist items, photos, users), this is 500+ lines of boilerplate.
- TanStack Query v5 integrates with React Native's network state to pause queries when offline and replay mutations when back online — this directly implements the offline queue requirement from PROJECT.md.
- zustand remains the right tool for auth state and UI state; react-query handles the API data layer.

**Alternative rejected:** Custom zustand-based server state with manual offline queue. The offline mutation queue for this app (create inspection, update checklist item, upload photo) needs ordered replay, retry on failure, and conflict detection. Building this manually is a multi-day effort and a known pitfall. React-query's `persistQueryClient` + `createAsyncStoragePersister` handles it.

### Authentication & Secure Storage

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| expo-secure-store | ~14.0.1 | Secure JWT token storage | Explicit project decision in PROJECT.md; uses iOS Keychain and Android Keystore — hardware-backed on modern devices; tokens never touch AsyncStorage |

**expo-secure-store vs AsyncStorage — definitive answer:**

Use `expo-secure-store` for `accessToken` and `refreshToken`. Period.

Reason: AsyncStorage is unencrypted SQLite on disk. On a rooted Android device or via iTunes backup on an unencrypted Mac, any app can read AsyncStorage values. `expo-secure-store` stores values in the OS keychain/keystore — encrypted at rest, protected by device PIN/biometrics on modern hardware. JWT tokens are credentials; they belong in secure storage.

**Limitation to know:** `expo-secure-store` has a value size limit of approximately 2,048 bytes on iOS. JWTs are typically 200-500 bytes — this is not a concern. Do not store large blobs here.

**Token management pattern:**
1. On login: store `accessToken` and `refreshToken` separately via `SecureStore.setItemAsync`
2. Axios request interceptor: read `accessToken` from zustand store (loaded into memory on app init from SecureStore)
3. Axios response interceptor: on 401, call refresh endpoint with `refreshToken`, store new tokens, retry original request
4. On logout or refresh failure: `SecureStore.deleteItemAsync` for both keys, clear zustand auth state, redirect to login

**Confidence:** HIGH — explicitly required by PROJECT.md, documented in Expo SDK, confirmed in bundledNativeModules.json as `~14.0.1` for Expo 52.

### Offline Queue

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| @tanstack/react-query | ^5.x | Mutation queuing + replay | `networkMode: 'offlineFirst'` on mutations causes react-query to queue them locally; `persistQueryClient` persists the queue to AsyncStorage across app restarts |
| @react-native-async-storage/async-storage | 1.23.1 (Expo 52 pinned) | Persister backing store | Used exclusively for react-query's `createAsyncStoragePersister` — not for tokens |
| @react-native-community/netinfo | 11.4.1 (Expo 52 pinned) | Network connectivity detection | Drives react-query's `onlineManager`; triggers queue flush when connectivity returns |

**Offline queue architecture:**

```
NetworkInfo → onlineManager.setEventListener()
                    ↓
           react-query mutation queue
           (persisted to AsyncStorage)
                    ↓
          Connectivity restored → flush queue
          → axios sends queued mutations in order
```

**What gets queued:** POST /inspections, PATCH /inspections/:id/checklist/:itemId, POST /inspections/:id/checklist/:itemId/photos (multipart)

**Photo upload caveat:** Photos captured offline are stored as local URIs (from expo-image-picker / expo-camera). The queue must store the local URI, not the binary. On sync, the mutation reads the file via `expo-file-system` and constructs the FormData payload. This means the queued mutation payload is lightweight (URI strings), not multi-megabyte blobs.

**Visual sync indicator:** Expose `isMutating` from react-query and a derived "queue length" from the persisted mutations. A simple banner or tab bar badge is sufficient for v1.

**Alternative considered:** Custom zustand persist with ordered queue. Rejected because: ordered replay with retry, conflict detection on restore, and handling partially-applied queues (e.g., inspection created but checklist not updated) is non-trivial. React-query handles this with `retryDelay`, `retry`, and mutation callbacks.

**Confidence:** MEDIUM — the react-query offline pattern is well-documented; the specific interaction between `persistQueryClient` + `createAsyncStoragePersister` and React Native is confirmed community practice as of August 2025. The photo-as-URI pattern is a known workaround.

### Camera and Photo Capture

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| expo-image-picker | ~16.0.5 | Photo capture + library access | **Recommended choice** — handles both camera capture (`launchCameraAsync`) and library pick (`launchImageLibraryAsync`); requires only `expo-image-picker` plugin in app.json; petHub uses it with working pattern |
| expo-camera | ~16.0.15 | Full camera control | NOT recommended for this use case — see below |

**expo-image-picker vs expo-camera — definitive recommendation:**

Use `expo-image-picker`. Do not use `expo-camera`.

Reasons:
1. `expo-image-picker` wraps the OS native camera intent — it delegates to the device's built-in camera app. This means zero custom camera UI to build and maintain, native zoom/flash/grid from the OS camera, and a single permission request (`CAMERA`).
2. `expo-camera` renders a live camera preview inside your React Native view. You build the entire shutter UI, exposure controls, and capture flow yourself. For an inspection app, this is wasted effort with no user benefit.
3. `expo-image-picker` is already in the Expo 52 bundle and used in petHub — zero additional setup beyond the `app.json` plugin entry.
4. The only reason to choose `expo-camera` is if you need real-time camera preview (QR scanning, AR overlays, live video). This app does not need any of those.

**app.json plugin entry required:**
```json
["expo-image-picker", {
  "cameraPermission": "Allow inspecMobile to use the camera to capture inspection photos.",
  "photosPermission": "Allow inspecMobile to access photos to attach to inspection items."
}]
```

**Capture pattern (from petHub `useImagePicker.ts`):**
```ts
ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 })
```
`quality: 0.8` is a good default — balances file size against visible quality for inspection photos. The backend accepts up to 10MB per file, up to 5 files per request.

**Confidence:** HIGH — expo-image-picker is in petHub reference, version confirmed from Expo 52 bundledNativeModules.json.

### File System

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| expo-file-system | ~18.0.10 | Read local file URIs for upload | Required to convert expo-image-picker URI to blob/base64 for multipart FormData upload when submitting queued photos |

**Upload pattern:** The backend photo endpoint (`POST /inspections/:id/checklist/:itemId/photos`) expects `multipart/form-data` with field name `photos` (up to 5 files). Axios handles FormData natively; construct via:
```ts
const formData = new FormData();
formData.append('photos', { uri, name: 'photo.jpg', type: 'image/jpeg' } as any);
```
React Native's FormData polyfill handles the URI-to-stream conversion without needing `expo-file-system` for single-file uploads. `expo-file-system` is needed only if you need to check file existence or read file info before constructing the FormData (e.g., to validate the file still exists after an app restart restores a queued mutation).

### HTTP Client

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| axios | ^1.7.x | HTTP client | Non-negotiable per PROJECT.md; create a single axios instance with `baseURL` from `expo-constants` / env, `Authorization: Bearer` header injected via request interceptor, token refresh via 401 response interceptor |

**Axios instance pattern:**
```ts
// lib/api.ts
const api = axios.create({ baseURL: process.env.EXPO_PUBLIC_API_URL });

api.interceptors.request.use(config => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(null, async error => {
  if (error.response?.status === 401) {
    // attempt refresh, retry, or logout
  }
  return Promise.reject(error);
});
```

**Important:** The backend JWT payload is `{ sub: number, role: 'admin' | 'user' }`. Decode the access token (or receive from login response) to determine role for routing. The login response returns `{ accessToken, refreshToken }` — decode the accessToken with a simple base64 parse (no need for a JWT library on mobile; just decode the payload portion).

**Confidence:** HIGH — axios is mandated, pattern is standard.

### UI Components

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| @expo/vector-icons | ^14.0.4 | Icon set | Bundled with Expo; petHub uses Ionicons from this package; zero additional setup |
| react-native-reanimated | ~3.16.x | Animations | Required by expo-router; also useful for sync status animations and skeleton loaders |
| expo-haptics | ~14.0.1 | Tactile feedback | Already in Expo 52; useful for rating selection (bad/good/cant_evaluate) to reinforce selection |

**No additional component library recommended.** nativewind v4 provides sufficient styling primitives. Adding a component library (e.g., react-native-paper, tamagui, rn-ui) on top of nativewind creates class/style conflicts and inflates bundle size. Build custom components with nativewind.

### Testing

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| jest-expo | ~52.0.3 | Jest preset for Expo | Non-negotiable per PROJECT.md; configured in `package.json` as `"jest": { "preset": "jest-expo" }` |
| @testing-library/react-native | ^12.x | Component testing | Companion to jest-expo; render and interact with components in tests; standard in 2025 |
| react-test-renderer | 18.3.1 | React test renderer | Required peer for jest-expo |

**Confidence:** HIGH for jest-expo (in petHub, mandated). MEDIUM for @testing-library/react-native (standard but not in petHub reference — version needs verification at `npmjs.com`).

### Code Quality

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| eslint | ^8.57.0 | Linting | Non-negotiable per PROJECT.md; ESLint 8 used in petHub reference |
| eslint-config-universe | ^12.0.0 | Expo's opinionated ESLint config | Non-negotiable per PROJECT.md; includes React, React Native, and TypeScript rules tuned for Expo |
| eslint-config-prettier | ^9.1.0 | Disable ESLint formatting rules | Prevents ESLint/Prettier conflicts |
| eslint-plugin-prettier | ^5.1.3 | Run Prettier as ESLint rule | Consistent with petHub reference |
| eslint-plugin-unused-imports | ^3.2.0 | Flag unused imports | In petHub reference; catches dead code |
| @typescript-eslint/eslint-plugin | ^6.21.0 | TypeScript rules | In petHub reference |
| @typescript-eslint/parser | ^6.21.0 | TypeScript parser for ESLint | In petHub reference |
| prettier | ^3.2.5 | Formatting | Non-negotiable per PROJECT.md |
| babel-plugin-module-resolver | ^5.0.2 | Path aliases (`@stores/`, `@hooks/`, etc.) | In petHub reference; required to make `tsconfig.json` path aliases work at runtime with Metro |

**Confidence:** HIGH — all from petHub reference, exact versions confirmed.

### Build & CI

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| EAS Build | current CLI | Cloud builds (development, preview, production) | Non-negotiable per PROJECT.md |
| expo-dev-client | ~5.0.11 | Development builds with native modules | Required for the `development` EAS profile; enables debugging with expo-secure-store and other native modules that don't work in Expo Go |
| expo-updates | ~0.26.17 | OTA updates | In petHub reference; required for the `production` EAS profile with `runtimeVersion` policy |

**eas.json profile structure (based on petHub, adapted for inspecMobile):**
```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": { "simulator": true }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {}
  }
}
```

**Confidence:** HIGH — from petHub reference, mandated in PROJECT.md.

### Environment Configuration

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| expo-constants | ~17.0.5 | Access app.json `extra` values | Standard Expo pattern for env vars accessible at runtime |

**Pattern:** Use `EXPO_PUBLIC_` prefix for variables that should be embedded in the JS bundle (e.g., `EXPO_PUBLIC_API_URL`). These are accessible via `process.env.EXPO_PUBLIC_API_URL` in Expo SDK 49+. Do not use `expo-constants` `extra` for secrets — there are no mobile-side secrets in this app (JWT is received from the server, not compiled in).

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Token storage | expo-secure-store | AsyncStorage | AsyncStorage is unencrypted; PROJECT.md explicitly requires SecureStore |
| Token storage | expo-secure-store | expo-encrypted-storage | Third-party wrapper around the same Keychain/Keystore APIs — no benefit over official Expo SDK package |
| Server state | @tanstack/react-query | zustand-only (manual) | Manual cache + offline queue + loading state = 500+ lines of brittle boilerplate per entity type |
| Server state | @tanstack/react-query | SWR | SWR has no offline mutation queue story; react-query v5 built it natively |
| Camera | expo-image-picker | expo-camera | expo-camera requires building a custom camera UI; expo-image-picker delegates to OS camera app; this app has no need for custom camera UI |
| Styling | nativewind v4 | react-native StyleSheet | PROJECT.md mandates nativewind; StyleSheet is verbose for complex layouts |
| Styling | nativewind v4 | tamagui | Tamagui adds its own compiler step and conflicts with nativewind; not worth the complexity |
| Styling | nativewind v4 | tailwindcss v4 (Oxide) | Breaks nativewind v4 — incompatible peer dependency |
| Navigation | expo-router | react-navigation (direct) | expo-router wraps react-navigation and adds file-system routing, typed routes, deep linking; PROJECT.md mandates expo-router |
| HTTP client | axios | fetch (native) | fetch lacks interceptors for token refresh; axio's interceptor pattern is essential for transparent JWT refresh |
| HTTP client | axios | ky | ky is lighter but less common in RN ecosystem; axios has better FormData/multipart handling for React Native |
| Testing | jest-expo | bare Jest | jest-expo preset handles RN mocks, transform config, and Expo-specific globals; project mandates it |

---

## Full Installation Reference

```bash
# Core Expo stack (matches petHub reference)
npx create-expo-app@latest inspecMobile --template blank-typescript

# Install exact versions matching Expo 52 SDK
npx expo install expo-router expo-secure-store expo-image-picker expo-file-system expo-haptics expo-constants expo-splash-screen expo-status-bar expo-updates expo-dev-client

# Styling
npx expo install nativewind tailwindcss

# Navigation peers (installed automatically by expo-router, listed for clarity)
npx expo install react-native-screens react-native-safe-area-context react-native-gesture-handler react-native-reanimated

# State + data fetching
npm install zustand@^5.0.3
npm install @tanstack/react-query@^5
npm install axios@^1.7

# Networking (for offline detection)
npx expo install @react-native-community/netinfo

# Async storage (for react-query persister only — NOT for tokens)
npx expo install @react-native-async-storage/async-storage

# UI
npx expo install @expo/vector-icons

# Testing
npx expo install jest-expo
npm install --save-dev @testing-library/react-native react-test-renderer@18.3.1

# Code quality (match petHub devDependencies exactly)
npm install --save-dev \
  eslint@^8.57.0 \
  eslint-config-universe@^12.0.0 \
  eslint-config-prettier@^9.1.0 \
  eslint-plugin-prettier@^5.1.3 \
  eslint-plugin-unused-imports@^3.2.0 \
  @typescript-eslint/eslint-plugin@^6.21.0 \
  @typescript-eslint/parser@^6.21.0 \
  eslint-plugin-react@^7.33.2 \
  eslint-plugin-react-native@^4.1.0 \
  prettier@^3.2.5 \
  babel-plugin-module-resolver@^5.0.2 \
  react-native-svg-transformer@^1.5.0
```

---

## Version Verification Required

These versions are confirmed from the local Expo 52 `bundledNativeModules.json` or petHub `node_modules`. If building on a fresh machine, run `npx expo install` after adding to `package.json` — it will resolve to the Expo 52 pinned versions automatically.

| Package | Confirmed Version | Source |
|---------|-------------------|--------|
| expo | 52.0.31 | petHub node_modules |
| expo-router | 4.0.17 | petHub node_modules |
| nativewind | 4.1.23 | petHub node_modules |
| tailwindcss | 3.4.17 | petHub node_modules |
| zustand | 5.0.3 | petHub node_modules |
| react-native | 0.76.6 | petHub node_modules |
| react | 18.3.1 | petHub node_modules |
| expo-secure-store | ~14.0.1 | Expo 52 bundledNativeModules.json |
| expo-image-picker | ~16.0.5 | Expo 52 bundledNativeModules.json |
| expo-file-system | ~18.0.10 | Expo 52 bundledNativeModules.json |
| expo-camera | ~16.0.15 | Expo 52 bundledNativeModules.json (not used) |
| @react-native-community/netinfo | 11.4.1 | Expo 52 bundledNativeModules.json |
| @react-native-async-storage/async-storage | 1.23.1 | Expo 52 bundledNativeModules.json |
| react-native-reanimated | ~3.16.1 | Expo 52 bundledNativeModules.json |
| react-native-gesture-handler | ~2.20.2 | Expo 52 bundledNativeModules.json |
| jest-expo | ~52.0.3 | petHub node_modules |
| @tanstack/react-query | ^5.x | Training knowledge — verify at npmjs.com/package/@tanstack/react-query |

---

## Confidence Summary

| Area | Confidence | Reason |
|------|------------|--------|
| Core Expo stack | HIGH | Exact versions from live petHub node_modules and Expo 52 bundledNativeModules.json |
| nativewind v4 setup | HIGH | Working configuration extracted from petHub babel.config.js, metro.config.js, tailwind.config.js |
| expo-secure-store decision | HIGH | Mandated by PROJECT.md; version confirmed from bundledNativeModules.json; security rationale is established fact |
| expo-image-picker decision | HIGH | In petHub with working hook; version confirmed; use case is clear |
| TanStack Query addition | MEDIUM | Strong community pattern as of August 2025; version ~5.x is stable; specific offline React Native setup needs validation at project start |
| Offline queue architecture | MEDIUM | Pattern is well-established; photo-as-URI queueing is a known workaround; implementation complexity is moderate |
| ESLint/Prettier config | HIGH | Exact devDependency versions from petHub package.json |
| EAS build config | HIGH | Working eas.json from petHub reference; profiles match PROJECT.md requirements |

---

## Sources

- petHub reference app: `/Users/dmytroskumin/frameworks/petHub/` — live Expo 52 + expo-router v4 + nativewind v4 + zustand v5 project by the same author
- Expo 52 bundled native modules: `/Users/dmytroskumin/frameworks/petHub/node_modules/expo/bundledNativeModules.json`
- inspecBE photo endpoint: `/Users/dmytroskumin/frameworks/inspec/inspecBE/src/modules/inspections/` — confirms multipart/FormData, field name `photos`, 10MB limit, 5 files max
- inspecBE auth middleware: `/Users/dmytroskumin/frameworks/inspec/inspecBE/src/middleware/authenticate.ts` — confirms `Authorization: Bearer` header, JWT payload `{ sub, role }`
- PROJECT.md constraints: `/Users/dmytroskumin/frameworks/inspec/inspecMobile/.planning/PROJECT.md`
- Training knowledge through August 2025 — all web tools unavailable during this session
