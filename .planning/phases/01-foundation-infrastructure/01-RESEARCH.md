# Phase 1: Foundation & Infrastructure - Research

**Researched:** 2026-04-09
**Domain:** Expo 52 project bootstrap — nativewind v4, expo-router v4 route groups, EAS Build, axios singleton, zustand v5 auth store, ESLint/Prettier, jest-expo
**Confidence:** HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FOUND-01 | Expo 52 project bootstrapped with expo-router v4, TypeScript strict mode, and file-based routing (app/ directory with route groups) | Exact setup pattern confirmed from petHub reference; versions locked from petHub node_modules |
| FOUND-02 | nativewind v4 configured with correct metro.config.js, babel.config.js, tailwind.config.js, and global.css (no expo-router/babel deprecation, tailwindcss v3 not v4) | All four config files extracted from petHub reference; deviations from petHub documented (remove deprecated plugin, widen content glob) |
| FOUND-03 | ESLint (eslint-config-universe) + Prettier configured and passing | Exact devDependency versions from petHub package.json; .eslintrc pattern established |
| FOUND-04 | EAS build configured with development, preview, and production profiles; EXPO_PUBLIC_ env vars per profile (including EXPO_PUBLIC_API_URL) | eas.json structure from petHub; env block addition documented; EXPO_PUBLIC_ inlining mechanics confirmed from babel-preset-expo source |
| FOUND-05 | Axios instance with base URL from env, Authorization header injection, and JWT refresh interceptor (singleton refreshPromise to prevent concurrent 401 storms) | Full working implementation specified in ARCHITECTURE.md; confirmed against inspecBE auth contract |
| FOUND-06 | zustand v5 auth store with expo-secure-store token persistence (not AsyncStorage); handles access + refresh token pair | Full working implementation specified in ARCHITECTURE.md; SecureStore pattern confirmed against Expo 52 bundledNativeModules.json |
| FOUND-07 | jest-expo test harness configured and running | Confirmed from petHub package.json; `"jest": { "preset": "jest-expo" }` pattern; @testing-library/react-native companion version to verify at install time |
</phase_requirements>

---

## Summary

Phase 1 is a pure setup phase: no domain logic, no screens beyond a styled placeholder. The goal is to get the build pipeline correct so that every subsequent phase starts on solid ground. The entire stack is already determined — all versions are locked to the petHub reference project (Expo 52.0.31, expo-router 4.0.17, nativewind 4.1.23, tailwindcss 3.4.17, zustand 5.0.3, React Native 0.76.6). No technology decisions remain open for this phase.

The primary risk in Phase 1 is configuration. nativewind v4 requires four config files to be correct simultaneously; any one wrong produces silent styling failures with no error messages. The petHub reference is the closest possible reference — it uses the exact same stack — but it has two known issues that must NOT be copied: the deprecated `expo-router/babel` plugin in babel.config.js, and a `tailwind.config.js` content glob that omits `./components/**/*`. These deviations from petHub are fully documented and have clear fixes.

The secondary deliverable is skeleton infrastructure: the auth store with SecureStore persistence (stub — no login screen yet), the axios singleton with interceptors (stub — no refresh endpoint call yet), three route group layouts with placeholder screens, ESLint/Prettier clean, and jest-expo with two baseline tests.

**Primary recommendation:** Treat this phase as config-first, code-second. Run `npx expo start --dev-client` after each config file is written to verify the pipeline is live before adding infrastructure code. Do not write feature stubs until the nativewind placeholder renders correctly on the simulator.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| expo | 52.0.31 | Managed workflow runtime | Locked — same as petHub; SDK 52 ships RN 0.76 + New Architecture |
| expo-router | ~4.0.17 | File-based routing with typed routes | Locked — v4 is the Expo 52 compatible version |
| react-native | 0.76.6 | Native bridge | Bundled with Expo 52; New Architecture on by default |
| react | 18.3.1 | UI rendering | Bundled with Expo 52 |
| typescript | ~5.3.3 | Type safety | Locked — strict mode required; matches petHub exactly |
| nativewind | ^4.1.23 | Tailwind utility classes for React Native | Locked — confirmed working in petHub |
| tailwindcss | ^3.4.17 | PostCSS compiler for nativewind | Locked — must stay on v3.x; v4 (Oxide) breaks nativewind v4 peer dep |
| zustand | ^5.0.3 | Global client state (auth tokens, queue) | Locked — confirmed from petHub node_modules |
| axios | ^1.7.x | HTTP client with interceptor support | Locked — required by project; interceptors drive JWT attach + refresh |
| expo-secure-store | ~14.0.1 | Secure JWT token storage | Locked — iOS Keychain / Android Keystore; confirmed in Expo 52 bundledNativeModules.json |
| expo-dev-client | ~5.0.11 | Development builds with native modules | Required for development profile; expo-secure-store will not work in Expo Go |

### Supporting (Phase 1)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @react-native-async-storage/async-storage | 1.23.1 | Queue persistence (Phase 4) and zustand persist storage adapter | Install now; wired to zustand persist for queue store scaffold |
| @react-native-community/netinfo | 11.4.1 | Network state detection | Install now; used in Phase 4 queue drain; no cost to install in Phase 1 |
| react-native-reanimated | ~3.16.1 | Animations (required by expo-router peer) | Required peer; also used in Phase 3+ for transitions |
| react-native-gesture-handler | ~2.20.2 | Gesture recognition (required by expo-router peer) | Required peer |
| react-native-screens | ~4.4.0 | Native screen containers (required by expo-router peer) | Required peer |
| react-native-safe-area-context | ^4.12.0 | Safe area insets | Required peer |
| expo-splash-screen | ~0.29.21 | Splash screen control during initialization | Install now; used in root _layout.tsx to hide splash after store hydration |
| expo-constants | ~17.0.5 | App configuration access | Available; used to read EAS channel if needed |
| @expo/vector-icons | ^14.0.2 | Icon set (Ionicons) | Install now for tab bar icons in route group stubs |

### Testing

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| jest-expo | ~52.0.3 | Jest preset for Expo | Non-negotiable; configured in package.json |
| @testing-library/react-native | ^12.x (verify via `npx expo install`) | Component testing utilities | Standard companion; version confirmed by `npx expo install` at setup time |
| react-test-renderer | 18.3.1 | Required peer for jest-expo | Install as devDependency |
| @types/jest | ^29.5.12 | TypeScript types for Jest | From petHub devDependencies |

### Code Quality

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| eslint | ^8.57.0 | Linting | Non-negotiable |
| eslint-config-universe | ^12.0.0 | Expo's opinionated config with RN + TS rules | Non-negotiable |
| eslint-config-prettier | ^9.1.0 | Disable ESLint formatting rules (avoid conflicts) | Required alongside Prettier |
| eslint-plugin-prettier | ^5.1.3 | Run Prettier as ESLint rule | Required |
| eslint-plugin-unused-imports | ^3.2.0 | Detect dead imports | From petHub reference |
| @typescript-eslint/eslint-plugin | ^6.21.0 | TypeScript-specific lint rules | From petHub reference |
| @typescript-eslint/parser | ^6.21.0 | TypeScript parser for ESLint | From petHub reference |
| eslint-plugin-react | ^7.33.2 | React-specific lint rules | From petHub reference |
| eslint-plugin-react-native | ^4.1.0 | React Native-specific lint rules | From petHub reference |
| prettier | ^3.2.5 | Code formatting | Non-negotiable |
| babel-plugin-module-resolver | ^5.0.2 | Path alias resolution at runtime (enables `@/` imports) | Required for tsconfig paths to work with Metro |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| tailwindcss v3.4.17 | tailwindcss v4 (Oxide) | v4 breaks nativewind v4 peer dependency — do not use |
| expo-secure-store | AsyncStorage for tokens | AsyncStorage is unencrypted; tokens are credentials — always SecureStore |
| zustand persist + AsyncStorage | MMKV | MMKV offers synchronous writes and less corruption risk; add in Phase 4 if queue corruption is observed in practice |
| babel-preset-expo (v12+) | expo-router/babel plugin | expo-router/babel is deprecated since SDK 50; babel-preset-expo already includes it internally |

**Installation — Phase 1 package install commands:**
```bash
# Bootstrap (blank TypeScript template as base)
npx create-expo-app@latest inspecMobile --template blank-typescript

# Expo SDK packages — use `npx expo install` to get SDK-pinned versions
npx expo install expo-router expo-secure-store expo-splash-screen expo-status-bar \
  expo-dev-client expo-constants expo-haptics expo-updates \
  react-native-screens react-native-safe-area-context \
  react-native-gesture-handler react-native-reanimated \
  @expo/vector-icons \
  @react-native-async-storage/async-storage \
  @react-native-community/netinfo

# Styling
npx expo install nativewind tailwindcss

# State + HTTP
npm install zustand@^5.0.3 axios@^1.7

# Testing
npx expo install jest-expo
npm install --save-dev @testing-library/react-native react-test-renderer@18.3.1 @types/jest

# Code quality (exact versions from petHub devDependencies)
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

## Architecture Patterns

### Recommended Project Structure

```
inspecMobile/
├── app/                            # expo-router v4 file-based routing
│   ├── _layout.tsx                 # Root layout: initializes auth store, drives redirect
│   ├── +not-found.tsx              # 404 screen
│   ├── global.css                  # Tailwind @tailwind directives — imported in root _layout
│   ├── (auth)/
│   │   ├── _layout.tsx             # Stack navigator, no header
│   │   └── login.tsx               # Placeholder in Phase 1
│   ├── (inspector)/
│   │   ├── _layout.tsx             # Tabs navigator (inspector tabs)
│   │   ├── objects.tsx             # Placeholder in Phase 1
│   │   ├── inspections.tsx         # Placeholder in Phase 1
│   │   └── profile.tsx             # Placeholder in Phase 1
│   └── (admin)/
│       ├── _layout.tsx             # Tabs navigator (admin tabs)
│       ├── inspections.tsx         # Placeholder in Phase 1
│       ├── objects.tsx             # Placeholder in Phase 1
│       ├── users.tsx               # Placeholder in Phase 1
│       └── profile.tsx             # Placeholder in Phase 1
│
├── store/
│   ├── auth/
│   │   ├── authSlice.ts            # StateCreator: tokens, status, role, initialize/setTokens/clearTokens
│   │   └── authStore.ts            # create() wrapping authSlice (no persist — tokens go to SecureStore)
│   └── queue/
│       ├── queueSlice.ts           # StateCreator: mutations array, isSyncing, enqueue/markDone/etc.
│       └── queueStore.ts           # create() + persist(createJSONStorage(() => AsyncStorage))
│
├── lib/
│   └── api.ts                      # Axios singleton + request interceptor + 401 refresh interceptor
│
├── services/                       # One function per API endpoint (empty in Phase 1)
│
├── hooks/                          # Custom hooks (empty in Phase 1)
│
├── components/                     # Shared components (empty in Phase 1)
│
├── types/
│   ├── api.ts                      # Backend response shape types
│   └── queue.ts                    # QueuedMutation type (scaffold only in Phase 1)
│
├── constants/
│   └── routes.ts                   # Typed route constants
│
├── nativewind-env.d.ts             # NativeWind type declarations (must be committed)
├── babel.config.js                 # NativeWind presets; NO expo-router/babel; reanimated/plugin last
├── metro.config.js                 # withNativeWind as outermost wrapper
├── tailwind.config.js              # nativewind/preset; content covers app/ AND components/
├── tsconfig.json                   # Includes .expo/types, expo-env.d.ts, nativewind-env.d.ts
├── eas.json                        # development/preview/production profiles + EXPO_PUBLIC_API_URL env blocks
├── app.json                        # newArchEnabled: true, typedRoutes: true, expo-image-picker plugin
└── .env.local                      # EXPO_PUBLIC_API_URL=http://localhost:3000 for local Metro runs
```

### Pattern 1: nativewind v4 — Four Config Files (All Required Simultaneously)

**What:** nativewind v4 processes Tailwind classes through a CSS pipeline integrated at the Metro/Babel layer. All four config points must be correct or styling fails silently.

**When to use:** Always — these are the permanent config files for the project.

**babel.config.js — inspecMobile version (NOT petHub's — removes deprecated plugin):**
```javascript
// Source: petHub/babel.config.js — with expo-router/babel removed (see Pitfall 1)
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './',
            '@store': './store',
            '@lib': './lib',
            '@services': './services',
            '@hooks': './hooks',
            '@components': './components',
            '@types': './types',
            '@constants': './constants',
          },
        },
      ],
      'react-native-reanimated/plugin', // MUST be last
    ],
  };
};
```

**metro.config.js — matches petHub (withNativeWind is outermost wrapper):**
```javascript
// Source: petHub/metro.config.js
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: './app/global.css' });
```

**tailwind.config.js — inspecMobile version (adds ./components to content glob):**
```javascript
// Source: petHub/tailwind.config.js — with content widened (see Pitfall 15)
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

**app/global.css — three lines exactly as in petHub:**
```css
/* Source: petHub/app/global.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**nativewind-env.d.ts — commit this file, generated by NativeWind:**
```typescript
/// <reference types="nativewind/types" />
```

### Pattern 2: tsconfig.json with Required Includes

**What:** TypeScript configuration must include the four critical entries for expo-router typed routes and nativewind className type safety.

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "skipLibCheck": true,
    "jsx": "react-jsx",
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "moduleResolution": "node",
    "module": "esnext",
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "paths": {
      "@/*": ["./*"],
      "@store/*": ["./store/*"],
      "@lib/*": ["./lib/*"],
      "@services/*": ["./services/*"],
      "@hooks/*": ["./hooks/*"],
      "@components/*": ["./components/*"],
      "@types/*": ["./types/*"],
      "@constants/*": ["./constants/*"]
    }
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.ts",
    "expo-env.d.ts",
    "nativewind-env.d.ts"
  ]
}
```

Note: petHub uses `"moduleResolution": "node"`. This works at these exact versions. `"bundler"` is the emerging recommended setting but would be a deviation from the reference. Stay on `"node"` for Phase 1 consistency.

### Pattern 3: EAS eas.json with Per-Profile env Blocks

**What:** Each EAS profile needs an `env` block so `EXPO_PUBLIC_API_URL` is inlined at build time. The petHub eas.json has NO env block — inspecMobile requires one.

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": { "simulator": true },
      "env": {
        "EXPO_PUBLIC_API_URL": "http://localhost:3000"
      }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" },
      "env": {
        "EXPO_PUBLIC_API_URL": "https://api-staging.inspec.example.com"
      }
    },
    "production": {
      "env": {
        "EXPO_PUBLIC_API_URL": "https://api.inspec.example.com"
      }
    }
  }
}
```

**For local Metro development** (without building an EAS binary), create `.env.local`:
```
EXPO_PUBLIC_API_URL=http://localhost:3000
```

### Pattern 4: Root Layout with Auth Store Initialization

**What:** The root layout calls `authStore.initialize()` on mount to read tokens from SecureStore. It uses a `useEffect` watching `[status, role]` to drive navigation — not `<Redirect>` in the render path (which causes a visible flash).

```typescript
// app/_layout.tsx
import '../global.css';
import { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { useAuthStore } from '@/store/auth/authStore';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { status, role, initialize } = useAuthStore();

  useEffect(() => {
    initialize().then(() => SplashScreen.hideAsync());
  }, []);

  useEffect(() => {
    if (status === 'loading') return;

    if (status === 'unauthenticated') {
      router.replace('/(auth)/login');
      return;
    }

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
    </Stack>
  );
}
```

### Pattern 5: Zustand Auth Store (SecureStore-Backed, No persist Middleware)

**What:** The auth store does NOT use zustand's `persist` middleware. Tokens go to SecureStore directly. Persistence is manual: `initialize()` reads from SecureStore on app start; `setTokens()` and `clearTokens()` write/delete from SecureStore.

```typescript
// store/auth/authStore.ts
import { create } from 'zustand';
import { createAuthSlice, AuthState, AuthActions } from './authSlice';

export const useAuthStore = create<AuthState & AuthActions>()(
  (set, get, api) => createAuthSlice(set, get, api)
);
// No persist middleware — tokens live in SecureStore, not AsyncStorage
```

The queue store uses `persist` with `createJSONStorage(() => AsyncStorage)` explicitly — never the default (which would crash with `localStorage is not defined`).

### Pattern 6: Axios Singleton with Singleton refreshPromise

**What:** One module-level `refreshPromise` variable serializes concurrent 401 refresh attempts. All callers that hit 401 simultaneously await the same promise rather than each firing a separate `/auth/refresh` request.

```typescript
// lib/api.ts — key structure
let refreshPromise: Promise<void> | null = null;

export const apiClient = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 15_000,
});

// Request interceptor: attach Bearer token from store (outside React tree)
apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// Response interceptor: serialize concurrent refreshes via singleton promise
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    // 1. Only handle first-time 401s with a refresh token available
    // 2. Reuse existing refreshPromise if one is in flight
    // 3. After refresh succeeds, retry original request with fresh token
    // 4. On refresh failure: clearTokens() + reject (root layout redirects to login)
  }
);
```

Full implementation is documented in ARCHITECTURE.md — copy verbatim into `lib/api.ts`.

### Anti-Patterns to Avoid

- **Copying petHub's babel.config.js verbatim:** Line 9 contains `'expo-router/babel'` — a deprecated no-op plugin that pollutes build logs. Remove it.
- **Copying petHub's tailwind.config.js verbatim:** Content glob only covers `./app/**/*`. Any `className` usage in `./components/` renders unstyled with no error. Widen to include `./components/**/*`.
- **Using `styled()` from nativewind:** The `styled()` HOC was removed in nativewind v4. Use `<View className="...">` directly. Third-party components use `cssInterop()`.
- **Using zustand `persist` without a storage adapter:** Defaults to `localStorage` — crashes on React Native. Always pass `createJSONStorage(() => AsyncStorage)`.
- **Starting with `npx expo start` (Expo Go mode):** `expo-secure-store` is a native module. Expo Go will throw `Native module ExponentSecureStore could not be found`. Build and use the EAS development profile from day one.
- **Using `<Redirect>` in render path for auth redirects:** Causes a visible flash. Use `router.replace()` inside `useEffect` watching auth store status.
- **Putting `reanimated/plugin` anywhere except last in babel plugins array:** Causes worklet errors at runtime.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| CSS-to-React Native style transform | Custom style processor | nativewind v4 + metro pipeline | nativewind handles CSS variables, dark mode, responsive, platform targeting |
| JWT token secure storage | AsyncStorage encryption wrapper | expo-secure-store | Hardware-backed (iOS Keychain / Android Keystore); already in Expo 52 SDK |
| Path aliases at runtime | Manual require() paths | babel-plugin-module-resolver | Metro needs runtime alias resolution; tsconfig paths alone don't work at runtime |
| ESLint React Native rules | Custom rule configuration | eslint-config-universe | Expo's maintained config covers all common RN/TS/React patterns; tuned for Expo projects |
| Token refresh deduplication | Custom lock/counter | singleton `refreshPromise` pattern | One variable serializes N concurrent 401s into one refresh call — dead simple |
| Development native build | Expo Go workarounds | expo-dev-client + EAS dev profile | Native modules simply do not work in Expo Go; there's no workaround |

**Key insight:** Every item in this list looks simple to build but has a meaningful edge case. SecureStore has a 2KB limit. babel aliases need `module-resolver` for Metro not just tsconfig. The refresh deduplication is the one piece of complexity that the singleton pattern eliminates completely.

---

## Common Pitfalls

### Pitfall 1: Deprecated expo-router/babel Plugin (petHub Line 9)

**What goes wrong:** Build logs fill with `expo-router/babel is deprecated in favor of babel-preset-expo` on every build. No functional impact but pollutes CI output.

**Why it happens:** petHub's babel.config.js still has `'expo-router/babel'` in the plugins array (line 9). Copying the file verbatim carries this forward.

**How to avoid:** Do not include `'expo-router/babel'` in the inspecMobile babel.config.js. The correct presets are `['babel-preset-expo', { jsxImportSource: 'nativewind' }]` and `'nativewind/babel'`. That's it.

**Warning signs:** Build log output contains `expo-router/babel is deprecated`.

### Pitfall 2: nativewind Styles Silently Missing

**What goes wrong:** Components render with no styling. No error, no warning. Classes are applied at code level but have no visual effect.

**Why it happens:** One of the four nativewind config points is wrong or missing: `metro.config.js` (withNativeWind not outermost), `babel.config.js` (missing jsxImportSource or nativewind/babel preset), `tailwind.config.js` (wrong content glob), or `global.css` not imported in root `_layout.tsx`.

**How to avoid:** After writing all four config files, run `nativewind.verifyInstallation()` in the root layout (dev only) to get an explicit error message if any config point is wrong. Alternatively, verify by adding a visible class to the root layout's `<View>` and confirming it renders.

**Warning signs:** Components compile and run but have no visible Tailwind styling applied.

### Pitfall 3: tailwind.config.js Content Glob Too Narrow

**What goes wrong:** Shared components in `./components/` render unstyled. Everything in `./app/` works fine. No error.

**Why it happens:** petHub's `tailwind.config.js` only covers `'./app/**/*.{js,jsx,ts,tsx}'`. Components outside `./app/` are not scanned by Tailwind's content analysis, so their classes are purged from the output CSS.

**How to avoid:** Add `'./components/**/*.{js,jsx,ts,tsx}'` to the content array. Do this upfront even though Phase 1 has no shared components yet — it prevents confusion in Phase 2+ when components are added.

**Warning signs:** Classes work on screens (`./app/**`) but not on imported shared components.

### Pitfall 4: zustand persist Crashes with localStorage is not defined

**What goes wrong:** App crashes immediately on start with `ReferenceError: localStorage is not defined`.

**Why it happens:** zustand v5 `persist` middleware defaults to `createJSONStorage(() => localStorage)`. `localStorage` does not exist in React Native.

**How to avoid:** Always pass the storage adapter explicitly when using persist:
```typescript
persist(sliceFn, {
  name: 'offline-queue',
  storage: createJSONStorage(() => AsyncStorage),
})
```

**Warning signs:** `ReferenceError: localStorage is not defined` crash on app start.

### Pitfall 5: EAS Env Vars Not Inlined

**What goes wrong:** `process.env.EXPO_PUBLIC_API_URL` is `undefined` at runtime. Axios `baseURL` is undefined. All API calls fail.

**Why it happens:** The `EXPO_PUBLIC_` prefix causes babel-preset-expo to inline the value at build time. But the value must exist at build time — either in the `env` block of the EAS profile (for EAS builds) or in `.env.local` (for local Metro runs). The petHub eas.json has no env block; if that file is copied, the env var is never set for EAS builds.

**How to avoid:** Add an `env` block to each profile in eas.json. Create `.env.local` for local development. Never use `process.env.API_URL` without the `EXPO_PUBLIC_` prefix for client-side values.

**Warning signs:** Axios error about undefined baseURL; `process.env.EXPO_PUBLIC_API_URL` logs as `undefined`.

### Pitfall 6: Native Module Not Found in Expo Go

**What goes wrong:** `Native module ExponentSecureStore could not be found` runtime error when using `expo-secure-store`.

**Why it happens:** `expo-secure-store` contains a native module that requires a development build. Expo Go does not include it.

**How to avoid:** Build the EAS development profile before writing any code that uses `expo-secure-store`. Run: `eas build --profile development --platform ios` (or android). Then start Metro with `npx expo start --dev-client`.

**Warning signs:** `NativeModules.ExponentSecureStore is null` or similar native module not found error.

### Pitfall 7: reanimated/plugin Not Last in babel Plugins Array

**What goes wrong:** Runtime errors about worklets: `[Reanimated] Tried to synchronously call a non-worklet function on the UI thread.`

**Why it happens:** react-native-reanimated's babel plugin must run after all other transforms. Any plugin placed after it in the array may break worklet compilation.

**How to avoid:** `'react-native-reanimated/plugin'` must be the last entry in the `plugins` array. This is true even if other plugins are added later.

**Warning signs:** Reanimated worklet errors; crashes in animated components.

### Pitfall 8: expo-router Typed Routes TypeScript Errors

**What goes wrong:** TypeScript errors on `router.push('/(auth)/login')` — `Argument of type ... is not assignable to type 'never'`.

**Why it happens:** `experiments.typedRoutes: true` in app.json causes expo-router to generate `.expo/types/router.d.ts`. If `.expo/types/**/*.ts` is not in `tsconfig.json` include array, the generated types file is not loaded and all `Href` types fall back to `never`.

**How to avoid:** Include `.expo/types/**/*.ts` in tsconfig.json `include` array. This is present in petHub's tsconfig.json and must be kept in inspecMobile's.

**Warning signs:** TypeScript errors on all `href` props and `router.push/replace()` calls even though the route files exist.

---

## Code Examples

### Verified: Auth Store Slice

```typescript
// store/auth/authSlice.ts
// Source: ARCHITECTURE.md — verified against inspecBE JWT contract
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

### Verified: Queue Store with AsyncStorage Adapter

```typescript
// store/queue/queueStore.ts
// Source: ARCHITECTURE.md — prevents localStorage crash (Pitfall 4)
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

### Verified: app.json Required Fields for Phase 1

```json
{
  "expo": {
    "name": "inspecMobile",
    "slug": "inspecmobile",
    "version": "1.0.0",
    "orientation": "portrait",
    "newArchEnabled": true,
    "scheme": "inspecmobile",
    "ios": {
      "supportsTablet": false,
      "bundleIdentifier": "com.yourorg.inspecmobile"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/adaptive-icon.png",
        "backgroundColor": "#ffffff"
      },
      "package": "com.yourorg.inspecmobile"
    },
    "plugins": [
      "expo-router",
      "expo-secure-store",
      [
        "expo-image-picker",
        {
          "cameraPermission": "Allow inspecMobile to use the camera to capture inspection photos.",
          "photosPermission": "Allow inspecMobile to access photos to attach to inspection items."
        }
      ],
      [
        "expo-splash-screen",
        {
          "image": "./assets/images/splash-icon.png",
          "resizeMode": "contain",
          "backgroundColor": "#ffffff"
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true
    },
    "extra": {
      "router": { "origin": false },
      "eas": { "projectId": "YOUR_EAS_PROJECT_ID" }
    },
    "owner": "YOUR_EXPO_ACCOUNT",
    "runtimeVersion": { "policy": "appVersion" },
    "updates": {
      "url": "https://u.expo.dev/YOUR_EAS_PROJECT_ID"
    }
  }
}
```

Note: `expo-image-picker` plugin with `cameraPermission` string must be here from the start — not just when Phase 3 camera code is written. The native build (EAS dev profile) bakes this into the binary; adding it later requires a new native build.

### Verified: ESLint Configuration

```javascript
// .eslintrc.js
module.exports = {
  extends: ['universe/native', 'prettier'],
  plugins: ['unused-imports', 'prettier'],
  rules: {
    'prettier/prettier': 'error',
    'unused-imports/no-unused-imports': 'error',
    'unused-imports/no-unused-vars': [
      'warn',
      { vars: 'all', varsIgnorePattern: '^_', args: 'after-used', argsIgnorePattern: '^_' },
    ],
  },
};
```

```javascript
// .prettierrc.js
module.exports = {
  semi: true,
  singleQuote: true,
  trailingComma: 'es5',
  printWidth: 100,
  tabWidth: 2,
};
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `expo-router/babel` plugin in babel.config.js | Remove it; babel-preset-expo v12+ includes expo-router support internally | Expo SDK 50 (2024) | No functional change; only log pollution if left in |
| nativewind v2 `styled()` HOC | Plain `<View className="...">` or `cssInterop()` for third-party components | nativewind v4 (2024) | Breaking change; v2 code cannot be used in v4 |
| tailwindcss v4 (Oxide engine) | Stay on tailwindcss v3.x | 2024 — nativewind v4 peers on ^3.x | v4 Oxide breaks nativewind CSS variable pipeline |
| `process.env` vars in Expo without prefix | `EXPO_PUBLIC_` prefix for client-side vars | Expo SDK 49 (2023) | Non-prefixed vars are `undefined` at runtime in the bundle |
| Expo Go for development | EAS development builds + expo-dev-client | SDK 49+ (native modules) | Expo Go cannot run expo-secure-store, camera, or any custom native module |
| Single tab group with hidden admin tabs | Separate `(inspector)` and `(admin)` route groups | expo-router v2+ file-based routing pattern | Hidden tabs are accessible via deep link; separate groups make them 404 |

**Deprecated/outdated:**
- `expo-router/babel` plugin: deprecated since SDK 50; present in petHub but must not be copied
- `nativewind.styled()`: removed in nativewind v4; use `className` prop directly
- `ImagePicker.MediaTypeOptions.Images`: deprecated in expo-image-picker v16; use `['images']` array syntax
- `moduleResolution: "bundler"` as tsconfig setting: recommended for future Expo projects but petHub (and this phase) uses `"node"` — do not change during Phase 1

---

## Open Questions

1. **`@testing-library/react-native` exact version for Expo 52**
   - What we know: petHub package.json does not include it; STACK.md estimates `^12.x`
   - What's unclear: exact pinned version that `npx expo install` resolves to for Expo 52
   - Recommendation: Run `npx expo install @testing-library/react-native` at setup time and accept whatever version it pins; do not manually specify a version

2. **EAS project ID for inspecMobile**
   - What we know: eas.json and app.json need a real EAS projectId to submit builds
   - What's unclear: whether the project is already registered with EAS under the owner's account
   - Recommendation: Run `eas build:configure` during Phase 1 to create the project and populate the projectId; this command updates app.json automatically

3. **iOS simulator vs Android emulator availability on the development machine**
   - What we know: the EAS development profile has `"ios": { "simulator": true }`
   - What's unclear: which platform will be used for Phase 1 verification
   - Recommendation: iOS simulator is faster for local EAS dev builds (no emulator AVD setup needed); Android emulator is needed for full cross-platform verification in Phase 3+

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | npm / npx | Assumed present (dev machine) | Check with `node --version` | — |
| EAS CLI | EAS Build | Needs verification | `eas --version` | Install: `npm install -g eas-cli` |
| Xcode / iOS Simulator | EAS dev build (iOS) | macOS assumed, verify Xcode | `xcodebuild -version` | Use Android emulator instead |
| Android emulator | EAS dev build (Android) | Needs verification | `emulator -list-avds` | Use iOS simulator |
| inspecBE running locally | EXPO_PUBLIC_API_URL=http://localhost:3000 | Assumed for dev | Check `curl localhost:3000/health` | Use a staging URL in .env.local |

**Pre-work for the executor:** Before starting Phase 1 implementation, verify:
1. `eas --version` — if not found, install with `npm install -g eas-cli`
2. `eas whoami` — must be logged in to the correct Expo account (owner matches petHub's `"owner": "dskumin"`)
3. At least one simulator (iOS) or emulator (Android) is available and launchable

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | jest-expo ~52.0.3 |
| Config location | `package.json` → `"jest": { "preset": "jest-expo" }` |
| Quick run command | `npx jest --testPathPattern="__tests__"` |
| Full suite command | `npx jest` |
| Lint command | `npx expo lint` |

### Phase 1 Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | Notes |
|--------|----------|-----------|-------------------|-------|
| FOUND-01 | Expo 52 project with route groups compiles and starts | Manual (simulator) | `npx expo start --dev-client` | Verified visually |
| FOUND-02 | nativewind className applies bg-blue-500 visibly on placeholder | Manual (simulator) | Visual check on device/simulator | Automated nativewind.verifyInstallation() in dev |
| FOUND-03 | ESLint exits 0 with no violations | Automated lint | `npx expo lint` | CI-ready |
| FOUND-04 | EXPO_PUBLIC_API_URL resolves to correct URL per profile | Automated unit | `npx jest --testPathPattern="api"` | Test that apiClient.defaults.baseURL is set |
| FOUND-05 | Axios instance attaches Authorization header when token present | Automated unit | `npx jest --testPathPattern="api"` | Mock authStore, test interceptor |
| FOUND-05 | Axios refresh interceptor calls /auth/refresh on 401 | Automated unit | `npx jest --testPathPattern="api"` | Mock 401 response, verify refresh called once |
| FOUND-06 | Auth store initialize() reads tokens from SecureStore | Automated unit | `npx jest --testPathPattern="authStore"` | Mock SecureStore, verify state transitions |
| FOUND-06 | Auth store setTokens() persists to SecureStore | Automated unit | `npx jest --testPathPattern="authStore"` | Mock SecureStore.setItemAsync |
| FOUND-06 | Auth store clearTokens() deletes from SecureStore and resets state | Automated unit | `npx jest --testPathPattern="authStore"` | Mock SecureStore.deleteItemAsync |
| FOUND-07 | `npx jest` exits 0 with at least the above tests passing | Automated | `npx jest` | Phase gate |

### Automated Tests to Write in Phase 1

**Test file 1: `__tests__/lib/api.test.ts`**
- axios instance has correct baseURL (`process.env.EXPO_PUBLIC_API_URL`)
- request interceptor attaches `Authorization: Bearer <token>` when token is set in authStore
- request interceptor does NOT attach Authorization header when token is null
- response interceptor calls `/auth/refresh` once on 401 (not multiple times for concurrent 401s)
- response interceptor calls clearTokens() when refresh fails with 401

**Test file 2: `__tests__/store/authStore.test.ts`**
- initial state has `status: 'loading'`
- `initialize()` sets status to `'unauthenticated'` when SecureStore returns null
- `initialize()` sets status to `'authenticated'` with correct userId and role when tokens exist
- `setTokens()` calls SecureStore.setItemAsync for both keys and updates in-memory state
- `clearTokens()` calls SecureStore.deleteItemAsync for both keys and resets state to unauthenticated

### Manual Verification Checklist

These cannot be automated in jest and require a running simulator/emulator:

1. **nativewind pipeline live:** After `eas build --profile development`, open the app — a `<View className="bg-blue-500 p-4">` placeholder renders with a blue background. If the View renders with no styling, nativewind config is broken.

2. **Route group navigation works:** App starts → root layout fires → without any tokens, app navigates to `/(auth)/login` placeholder screen. No flash, no TypeScript errors in Metro output.

3. **Dev build uses EXPO_PUBLIC_API_URL:** In the running dev build, logging `process.env.EXPO_PUBLIC_API_URL` in a useEffect shows the value from `eas.json` development env block (or `.env.local` for Metro runs).

4. **ESLint clean before commit:** `npx expo lint` exits 0 on all files including config files.

5. **No deprecated plugin warning in build output:** Metro bundler output contains no `expo-router/babel is deprecated` warning.

### Key Integration Points to Verify

| Integration | What to Check | How |
|-------------|--------------|-----|
| nativewind → Metro | CSS classes compile and apply to native components | Visual check: styled placeholder renders correctly |
| babel-preset-expo → EXPO_PUBLIC_ | Env vars are inlined at build time | Log `process.env.EXPO_PUBLIC_API_URL` in app code; verify it is a string, not undefined |
| zustand → SecureStore | auth store reads/writes SecureStore without crash | Unit test + manual: restart dev build after setting tokens |
| zustand → AsyncStorage | queue store persists via createJSONStorage (not localStorage) | Unit test: create store, verify no crash; write a mutation, reload, verify mutation persists |
| expo-router → tsconfig paths | `@/store/auth/authStore` alias resolves at runtime | No import errors in Metro output |
| axios interceptor → authStore.getState() | getState() works outside React tree | Unit test: set token in store, create axios request, verify Authorization header |

### Sampling Rate

- **After each config file is written:** Run `npx expo start --dev-client` and visually verify no Metro errors before writing the next config file.
- **After writing store and lib/api.ts:** Run `npx jest` to verify baseline tests pass.
- **Phase gate:** `npx expo lint` exits 0 AND `npx jest` exits 0 with all tests listed above passing, AND visual confirmation of nativewind-styled placeholder on simulator.

### Wave 0 Gaps (Test Infrastructure to Create)

- [ ] `__tests__/lib/api.test.ts` — covers FOUND-04, FOUND-05
- [ ] `__tests__/store/authStore.test.ts` — covers FOUND-06
- [ ] `jest.setup.ts` — mock expo-secure-store (`jest.mock('expo-secure-store')`) and react-native AsyncStorage

---

## Sources

### Primary (HIGH confidence)

- petHub reference app at `/Users/dmytroskumin/frameworks/petHub/` — exact config files read: `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `tsconfig.json`, `eas.json`, `app.json`, `package.json`, `app/global.css`, `nativewind-env.d.ts`
- inspecMobile project research docs: `STACK.md`, `ARCHITECTURE.md`, `PITFALLS.md`, `SUMMARY.md` — all from same research session, HIGH confidence
- petHub `node_modules` — all core library versions confirmed at exact runtime versions

### Secondary (MEDIUM confidence)

- Training knowledge (August 2025 cutoff) — zustand v5 `persist` middleware API, axios interceptor patterns, EAS env var inlining mechanics
- ARCHITECTURE.md code samples — verified against inspecBE source and petHub patterns

### Tertiary (LOW confidence)

- `@testing-library/react-native` version — stated as `^12.x` in STACK.md; exact Expo 52 pinned version unverified; use `npx expo install` to confirm

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions locked from petHub node_modules and Expo 52 bundledNativeModules.json
- Architecture: HIGH — patterns extracted from working petHub reference and verified against inspecBE API contract
- Config files: HIGH — petHub config files read directly; deviations from petHub are documented and justified
- Pitfalls: HIGH — all findings sourced from installed package source files at exact versions, not documentation
- Test architecture: HIGH — jest-expo preset pattern confirmed from petHub package.json; test cases derived from FOUND requirements

**Research date:** 2026-04-09
**Valid until:** 2026-07-09 (90 days — stack is stable at these pinned versions; nativewind v4 + tailwindcss v3 relationship is the most likely to shift)
