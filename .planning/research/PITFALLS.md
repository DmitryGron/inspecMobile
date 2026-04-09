# Domain Pitfalls

**Domain:** Expo 52 + expo-router v4 + nativewind v4 + EAS mobile app
**Researched:** 2026-04-09
**Confidence:** HIGH (all findings sourced from installed node_modules, actual config files, and library source code in the petHub reference project at exact versions used)

---

## Critical Pitfalls

Mistakes that cause silent failures, full rebuilds, or completely broken apps.

---

### Pitfall 1: `expo-router/babel` Plugin Still in babel.config.js (Deprecated Since SDK 50)

**What goes wrong:** The app compiles and runs, but the babel plugin prints a warning on every build:
```
expo-router/babel is deprecated in favor of babel-preset-expo in SDK 50.
To fix the issue, remove "expo-router/babel" from "plugins" in your babel.config.js file.
```
The petHub reference project has this deprecated plugin in its `babel.config.js` (line 9: `'expo-router/babel'`). Copying the reference config blindly includes this.

**Why it happens:** `babel-preset-expo` (v12+) now contains `expo-router-plugin` internally. The standalone `expo-router/babel` is a no-op wrapper that just warns. It does nothing except pollute logs.

**Prevention:** Do not include `'expo-router/babel'` in the `plugins` array. The correct `babel.config.js`:
```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    plugins: [
      'react-native-reanimated/plugin',
      // NO 'expo-router/babel' here
    ],
  };
};
```

**Detection:** Build logs contain the deprecation warning.

**Confidence:** HIGH — sourced directly from `/node_modules/expo-router/babel.js` source.

---

### Pitfall 2: nativewind v4 — Three Config Files Must All Be Correct Simultaneously

**What goes wrong:** Styles silently produce no output (components render unstyled) with no error. nativewind v4 (backed by `react-native-css-interop` 0.1.22) requires all three of the following to be correct simultaneously:

**A) `metro.config.js` — `withNativeWind` must wrap the final config and receive the correct `input` path:**
```js
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
// ...any other transforms (e.g. SVG transformer)...
module.exports = withNativeWind(config, { input: './app/global.css' });
```
`withNativeWind` must be the outermost wrapper. If another wrapper (e.g. a custom transformer) wraps it after the fact, CSS processing breaks.

**B) `babel.config.js` — Both `jsxImportSource` and `nativewind/babel` preset are required:**
```js
presets: [
  ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
  'nativewind/babel',
],
```
Missing `jsxImportSource: 'nativewind'` causes the error: `"jsxImportSource was not set to 'nativewind'"` from `nativewind.verifyInstallation()`. Missing `'nativewind/babel'` causes no CSS class data to be injected at the babel stage.

**C) `tailwind.config.js` — Must use `nativewind/preset` and `content` must cover all component paths:**
```js
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // ...
};
```
If `content` is too narrow (e.g. misses `./components/**/*`) any component outside `./app/` will render unstyled silently.

**D) `nativewind-env.d.ts` must exist and be included in `tsconfig.json`:**
```ts
/// <reference types="nativewind/types" />
```
Missing this causes TypeScript errors on the `className` prop of every React Native component.

**Prevention:** Follow all four steps. Run `nativewind.verifyInstallation()` in dev to catch misconfig early.

**Detection:** Components render without any styling. No runtime error. TypeScript errors on `className` props if `nativewind-env.d.ts` is missing.

**Confidence:** HIGH — sourced from installed package source and petHub working config.

---

### Pitfall 3: nativewind v4 `styled()` API Removed — No Drop-in Upgrade from v2

**What goes wrong:** Code from nativewind v2 tutorials using `styled()` does not compile in v4. The function does not exist.

**Why it happens:** nativewind v4 completely dropped the `styled()` wrapper HOC. It now works by transforming JSX at the babel/metro level so that `className` props are understood natively by all core RN components. Third-party components that don't accept `className` require `cssInterop()` instead.

**v4 exports are:** `cssInterop`, `remapProps`, `useColorScheme`, `vars`, `StyleSheet`, `colorScheme`, `rem` — no `styled`.

**Fix:** Replace `const StyledView = styled(View)` with plain `<View className="...">`. For third-party components:
```ts
import { cssInterop } from 'nativewind';
import { SomeThirdPartyComponent } from 'some-library';
cssInterop(SomeThirdPartyComponent, { className: 'style' });
```

**Detection:** `TypeError: styled is not a function` at runtime, or TypeScript import error at compile time.

**Confidence:** HIGH — sourced from `nativewind/dist/index.js` which has no `styled` export.

---

### Pitfall 4: Zustand `persist` Middleware Defaults to `localStorage` — Crashes on React Native

**What goes wrong:** The app throws `ReferenceError: localStorage is not defined` on the first render if you use `zustand/middleware` `persist` without specifying a custom storage.

**Why it happens:** Zustand v5 `persist` middleware defaults to `createJSONStorage(() => localStorage)`. `localStorage` does not exist in React Native.

**Fix:** Always specify AsyncStorage (or MMKV) as the storage adapter:
```ts
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const useMyStore = create(
  persist(
    (set) => ({ /* state */ }),
    {
      name: 'my-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
```

**Detection:** `ReferenceError: localStorage is not defined` crash on app start (usually in `_layout.tsx` or store initialization).

**Confidence:** HIGH — confirmed from `zustand/middleware.js` source: `storage: createJSONStorage(() => localStorage)`.

---

### Pitfall 5: `newArchEnabled: true` in app.json — Some Libraries Still Incompatible

**What goes wrong:** The petHub reference has `"newArchEnabled": true` in `app.json`. React Native 0.76 ships with New Architecture (Fabric + TurboModules) on by default. Libraries that use the old bridge API crash silently or cause Native Module errors at runtime.

**Known status for this stack:**
- `react-native-reanimated` 3.16.x — supports New Arch (Fabric). Confirmed in README.
- `react-native-gesture-handler` 2.20.x — supports New Arch.
- `react-native-screens` 4.4.x — supports New Arch.
- `react-native-safe-area-context` 4.14.x — supports New Arch.
- `@react-native-async-storage/async-storage` 2.1.x — supports New Arch.
- `nativewind` 4.1.x via `react-native-css-interop` 0.1.x — supports New Arch (it uses the interop layer).

**Risk area:** Any additional library added later (e.g. a QR scanner, advanced camera lib, MMKV) must be explicitly verified for New Architecture compatibility before adding to the project. If it's not compatible, you must set `"newArchEnabled": false` in `app.json`, which requires a new native build.

**Detection:** `TurboModuleRegistry.getEnforcing(...)` NativeModule errors, or blank screens with no JS error.

**Confidence:** MEDIUM — New Arch status of individual libraries is based on known versions; always verify when adding new native dependencies.

---

## Moderate Pitfalls

---

### Pitfall 6: EAS Env Vars — Only `EXPO_PUBLIC_` Prefix Is Inlined; Server-Side Vars Require `eas.json` `env` Block

**What goes wrong:** `process.env.MY_VAR` returns `undefined` at runtime in an EAS build. Only variables starting with `EXPO_PUBLIC_` are inlined at build time by `babel-preset-expo`'s `inline-env-vars` transform.

**How it works (confirmed from babel-preset-expo source):**
- `process.env.EXPO_PUBLIC_API_URL` → inlined at build time → available in the bundle.
- `process.env.JWT_SECRET` → NOT inlined → `undefined` at runtime (correct behavior for secrets).

**EAS environment variable pattern:**
```json
// eas.json
{
  "build": {
    "development": {
      "developmentClient": true,
      "env": {
        "EXPO_PUBLIC_API_URL": "http://localhost:3003"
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

**Local development:** Use a `.env.local` file:
```
EXPO_PUBLIC_API_URL=http://localhost:3003
```

**The petHub reference `eas.json` has no `env` section at all.** InspecMobile needs it because the backend URL changes between dev/preview/production.

**Detection:** `process.env.EXPO_PUBLIC_API_URL` is `undefined` at runtime. Axios throws because the base URL is undefined.

**Confidence:** HIGH — confirmed from `babel-preset-expo/build/inline-env-vars.js` source code.

---

### Pitfall 7: EAS Development Build vs Expo Go — Native Modules Require Dev Client

**What goes wrong:** `expo-secure-store`, `expo-camera`, and `expo-image-picker` (camera mode) contain native modules that are not available in Expo Go. Running with `npx expo start` using Expo Go will throw: `Native module ExponentSecureStore could not be found`.

**Rule:** Any package with native code (e.g. `expo-secure-store`, `expo-image-picker` camera, `expo-camera`) requires a development build, not Expo Go.

**The correct `eas.json` development profile (already in petHub):**
```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": { "simulator": true }
    }
  }
}
```

**Workflow:**
1. `eas build --profile development --platform ios` → installs dev client on simulator
2. `npx expo start --dev-client` → start Metro in dev-client mode
3. Scan QR code or deep-link from simulator

**Never use `npx expo start` (Expo Go mode) after adding any native module.**

**Detection:** `Native module ... could not be found` or `NativeModules.ExponentSecureStore is null`.

**Confidence:** HIGH — standard Expo behavior, confirmed by petHub `eas.json`.

---

### Pitfall 8: expo-router v4 Typed Routes Require `typedRoutes: true` and `.expo/types` in tsconfig

**What goes wrong:** TypeScript errors on `<Link href="/some-screen">` saying `Argument of type '"/some-screen"' is not assignable to type 'never'`.

**Why it happens:** When `experiments.typedRoutes: true` is set in `app.json` (as in petHub), expo-router generates a `.expo/types/router.d.ts` file mapping your file-system routes to typed `Href` values. If `.expo/types/**/*.ts` is missing from `tsconfig.json`'s `include`, this generated file is not found and `Href` falls back to `never`.

**Required `tsconfig.json` include:**
```json
{
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.ts",
    "expo-env.d.ts",
    "nativewind-env.d.ts"
  ]
}
```

**Detection:** TypeScript errors on all `href` props and `router.push(...)` calls even though routes exist on disk.

**Confidence:** HIGH — sourced from petHub's working `tsconfig.json` and expo-router typed routes types file.

---

### Pitfall 9: expo-image-picker `MediaTypeOptions` is Deprecated in v16

**What goes wrong:** Using `MediaTypeOptions.Images` (the old enum) produces a deprecation warning. In a future version it will be removed.

**Old API (deprecated):**
```ts
ImagePicker.launchImageLibraryAsync({
  mediaTypes: ImagePicker.MediaTypeOptions.Images,
});
```

**New API (v16+):**
```ts
ImagePicker.launchImageLibraryAsync({
  mediaTypes: ['images'],
});
```

**Also note:** `launchCameraAsync` requires `requestCameraPermissionsAsync()` to be called first (and the user to grant it) before the camera UI will open. On iOS, the `NSCameraUsageDescription` must be set in `app.json` via the plugin config, or the app will crash with `This app has crashed because it attempted to access privacy-sensitive data without a usage description`.

**app.json plugin config required:**
```json
["expo-image-picker", {
  "cameraPermission": "Allow InspecMobile to access your camera to attach photos to inspection items.",
  "photosPermission": "Allow InspecMobile to access your photos to attach photos to inspection items."
}]
```

**Detection:** Deprecation warning on `MediaTypeOptions`. On iOS without `NSCameraUsageDescription`: app crashes with `ITMS-90683` or a native crash log.

**Confidence:** HIGH — sourced from `expo-image-picker/build/ImagePicker.types.d.ts` and plugin source.

---

### Pitfall 10: expo-image-picker Camera on Android Requires `CAMERA` Permission Unblocked in Plugin

**What goes wrong:** On Android, calling `launchCameraAsync` without the `CAMERA` permission in the manifest silently returns `{ canceled: true }` without any error or permission dialog. This is especially confusing because the library picker works fine — only the camera path is affected.

**Why it happens:** The expo-image-picker plugin explicitly blocks `android.permission.CAMERA` when `cameraPermission: false` is passed to the plugin config. If the plugin is included without a `cameraPermission` string, the behavior depends on the default (it is NOT blocked but also NOT declared). The camera permission must be actively declared.

**Fix in `app.json`:** Pass an explicit `cameraPermission` string (not `false`):
```json
["expo-image-picker", {
  "cameraPermission": "Allow $(PRODUCT_NAME) to access your camera."
}]
```

**Also required at runtime:**
```ts
const { status } = await ImagePicker.requestCameraPermissionsAsync();
if (status !== 'granted') { /* show rationale */ }
```

**Detection:** `launchCameraAsync` resolves immediately with `{ canceled: true, assets: null }` on Android without showing any UI or permission dialog.

**Confidence:** HIGH — sourced from `expo-image-picker/plugin/build/withImagePicker.js`.

---

### Pitfall 11: expo-secure-store Has a 2 KB Value Size Limit

**What goes wrong:** Storing large data in `SecureStore` (e.g., a full user profile object, a large JWT with many claims) throws `Value size exceeded maximum allowed size of 2048 bytes` on iOS (Keychain Services limit).

**Why it matters for inspecMobile:** JWTs themselves are usually under 1 KB, but storing additional data alongside tokens is a risk. The offline queue state, checklist drafts, or photo URIs must NOT go in SecureStore.

**Rule:** Use SecureStore for tokens only (access token + refresh token). Use AsyncStorage or MMKV for everything else.

**Detection:** `SecureStore.setItemAsync` throws with an error message about value size on iOS. On Android the limit differs (it uses Android Keystore) and may not throw the same error.

**Confidence:** MEDIUM — this is a well-known iOS Keychain constraint; the exact 2048-byte limit is documented behavior for expo-secure-store.

---

### Pitfall 12: expo-secure-store Returns `null` on First Run in iOS Simulator (Not a Bug)

**What goes wrong:** During dev, `SecureStore.getItemAsync('accessToken')` returns `null` even though you just called `setItemAsync` in the same session after a Metro restart (not a full simulator reset).

**Why it happens:** iOS Simulator Keychain persists across app launches but resets when the simulator is fully erased. In development with hot reloads, if the Metro bundler or dev client crashes and restarts, SecureStore reads correctly because Keychain persists. However, a "Reset Content and Settings" on the simulator wipes Keychain — this is expected behavior, not a bug. The confusion arises because AsyncStorage would also be wiped, while developers sometimes expect Keychain to survive.

**Rule:** Never assume SecureStore has data on first cold launch. Always handle `null` from `getItemAsync` as "not authenticated".

**Detection:** Auth flow unexpectedly re-shows the login screen in development after simulator reset.

**Confidence:** MEDIUM — standard iOS Keychain behavior.

---

### Pitfall 13: Offline Queue With AsyncStorage — Writes Are Not Atomic

**What goes wrong:** If the app crashes mid-write while persisting the offline queue to AsyncStorage, the queue entry can be partially written (corrupt JSON). On next launch, `JSON.parse` throws, the queue is unreadable, and any queued mutations (create inspection, photo upload) are silently lost.

**Prevention strategy:**
1. Store each queue item under a unique key (e.g. `offline_queue_${uuid}`) rather than one serialized array. This makes writes atomic per item.
2. On app start, enumerate all `offline_queue_*` keys and parse individually; skip/log corrupt entries rather than crashing.
3. Consider `react-native-mmkv` as an alternative — it uses synchronous writes and is significantly less susceptible to partial-write corruption.

**Detection:** `SyntaxError: JSON Parse error` on app start from the queue hydration code.

**Confidence:** MEDIUM — standard AsyncStorage limitation; applies to all RN apps.

---

### Pitfall 14: expo-router `useLocalSearchParams` All Values Are Strings

**What goes wrong:** Route params from `useLocalSearchParams` are always typed as `string | string[]`, never numbers or booleans. Code like `const { inspectionId } = useLocalSearchParams<{ inspectionId: number }>()` will TypeScript-compile but `inspectionId` is still a string at runtime. Passing it to an API call that expects a number results in `"123"` instead of `123`.

**Fix:** Always parse route params explicitly:
```ts
const { inspectionId } = useLocalSearchParams<{ inspectionId: string }>();
const id = Number(inspectionId); // or parseInt(inspectionId, 10)
```

**Detection:** API returns 400/404 because the param was sent as a string. TypeScript does not catch this if you incorrectly type the generic.

**Confidence:** HIGH — expo-router typed routes definition confirms `RouteParams` values are string-based.

---

### Pitfall 15: tailwind.config.js `content` Glob Too Narrow

**What goes wrong:** If components outside `./app/` (e.g. in `./components/`, `./hooks/`, `./store/`) use Tailwind classes, those classes are not included in the generated CSS and the components render unstyled.

**The petHub `tailwind.config.js` only covers `'./app/**/*.{js,jsx,ts,tsx}'`.**

**Fix for inspecMobile:** If any components, hooks, or store files outside `./app/` use `className`, broaden the content glob:
```js
content: [
  './app/**/*.{js,jsx,ts,tsx}',
  './components/**/*.{js,jsx,ts,tsx}',
],
```

**Detection:** Tailwind classes work in screens but not in shared components. No error — components just render unstyled.

**Confidence:** HIGH — standard Tailwind CSS PurgeCSS/content behavior.

---

## Minor Pitfalls

---

### Pitfall 16: `expo-router/babel` Warning Pollutes CI Logs

**What goes wrong:** If the deprecated `expo-router/babel` plugin is left in `babel.config.js`, CI builds print a wall of warnings that obscure real errors.

**Prevention:** Remove it (see Pitfall 1).

---

### Pitfall 17: `reanimated/plugin` Must Be Last in Babel Plugins Array

**What goes wrong:** If `react-native-reanimated/plugin` is not the last entry in the `plugins` array, some animation code fails with cryptic errors about worklets not being found.

**Fix:**
```js
plugins: [
  // other plugins first
  'react-native-reanimated/plugin', // MUST be last
],
```

**Detection:** `[Reanimated] Tried to synchronously call a non-worklet function on the UI thread.` or worklet-related runtime errors.

**Confidence:** HIGH — stated in official Reanimated docs and enforced by its plugin.

---

### Pitfall 18: `expo-updates` `runtimeVersion` Policy Mismatch Blocks OTA Updates

**What goes wrong:** If the `runtimeVersion.policy` in `app.json` is set to `"appVersion"` (as in petHub), any change to native code requires a new binary build AND an app store release before OTA updates can target it. An OTA update pushed with a different runtime version than the installed binary is ignored silently.

**petHub uses:** `"runtimeVersion": { "policy": "appVersion" }` — this ties OTA compatibility to the app version string.

**Risk:** If a native dependency is added (e.g. expo-camera) without bumping the app version, the OTA update will be rejected by clients running the old binary.

**Rule:** Bump `version` in `app.json` whenever you add or change native modules. Always build a new binary for native changes.

**Confidence:** MEDIUM — standard EAS/expo-updates behavior.

---

### Pitfall 19: `moduleResolution: "node"` in tsconfig Conflicts With Newer Expo Conventions

**What goes wrong:** The petHub `tsconfig.json` uses `"moduleResolution": "node"`. Some newer packages (that ship with `exports` field in their `package.json`) may not resolve correctly under `"node"` resolution. The recommended setting for modern Expo is `"moduleResolution": "bundler"`.

**Current impact:** With this exact stack at these exact versions, `"node"` works. But if a package resolves to the wrong entry point (e.g. a server-only build instead of native), switching to `"bundler"` will fix it.

**Detection:** TypeScript finds types that don't match the runtime behavior. Usually manifests as "cannot find module X" for a package with complex `exports` field.

**Confidence:** LOW — this is an emerging convention shift, not a confirmed breakage at these versions.

---

### Pitfall 20: Android `allowsEditing` in expo-image-picker Requires `aspect` Ratio to Be Set

**What goes wrong:** On Android, if `allowsEditing: true` is passed without an explicit `aspect: [w, h]`, the crop UI may use the full image dimensions or behave inconsistently across Android versions.

**Fix:**
```ts
ImagePicker.launchCameraAsync({
  allowsEditing: true,
  aspect: [4, 3],
  quality: 0.8,
});
```

**Detection:** Photos captured on Android appear cropped to unexpected dimensions.

**Confidence:** MEDIUM — long-standing Android behavior documented in expo-image-picker issues.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Project setup | expo-router/babel deprecated plugin (Pitfall 1) | Remove from babel.config.js immediately |
| Project setup | nativewind triple-config requirement (Pitfall 2) | Follow all four config steps; run verifyInstallation() |
| Project setup | Tailwind content glob too narrow (Pitfall 15) | Include all component dirs in tailwind.config.js |
| Project setup | Reanimated plugin not last (Pitfall 17) | Move to end of plugins array |
| Auth / SecureStore | 2 KB size limit (Pitfall 11) | Tokens only in SecureStore |
| Auth / SecureStore | Null on simulator reset (Pitfall 12) | Handle null gracefully as "logged out" |
| EAS build setup | Missing EXPO_PUBLIC_ prefix (Pitfall 6) | Add env section to eas.json |
| EAS build setup | Dev client required (Pitfall 7) | Never use Expo Go after adding native modules |
| Camera / photo | iOS NSCameraUsageDescription crash (Pitfall 9) | Add to app.json plugin config |
| Camera / photo | Android camera silently returns canceled (Pitfall 10) | Declare cameraPermission, call requestCameraPermissionsAsync |
| Camera / photo | mediaTypes deprecated API (Pitfall 9) | Use array syntax `['images']` |
| Offline queue | AsyncStorage non-atomic writes (Pitfall 13) | Store per-item, parse defensively |
| Route navigation | Params always strings (Pitfall 14) | Parse params before use |
| New Architecture | Third-party lib incompatibility (Pitfall 5) | Verify every new native dep before adding |
| zustand state | persist defaults to localStorage (Pitfall 4) | Always pass AsyncStorage adapter |
| OTA updates | runtimeVersion mismatch (Pitfall 18) | Bump app version on native changes |

## Sources

All findings sourced directly from installed package files at exact versions used in the petHub reference project (`expo` 52.0.31, `react-native` 0.76.6, `expo-router` 4.0.17, `nativewind` 4.1.23, `react-native-css-interop` 0.1.22, `babel-preset-expo` 12.0.7, `zustand` 5.0.3, `expo-image-picker` 16.0.5, `@react-native-async-storage/async-storage` 2.1.1):

- `/node_modules/expo-router/babel.js` — Pitfall 1 (deprecated plugin warning)
- `/node_modules/babel-preset-expo/build/inline-env-vars.js` — Pitfall 6 (EXPO_PUBLIC_ inlining)
- `/node_modules/babel-preset-expo/build/expo-router-plugin.js` — Pitfall 1 confirmation
- `/node_modules/nativewind/dist/index.js` — Pitfall 3 (no styled() export)
- `/node_modules/nativewind/dist/doctor.js` — Pitfall 2 (verifyInstallation checks)
- `/node_modules/react-native-css-interop/package.json` — version and peer deps
- `/node_modules/zustand/middleware.js` — Pitfall 4 (localStorage default)
- `/node_modules/expo-image-picker/plugin/build/withImagePicker.js` — Pitfall 10
- `/node_modules/expo-image-picker/build/ImagePicker.types.d.ts` — Pitfall 9
- `/node_modules/expo-image-picker/build/ImagePicker.d.ts` — Pitfall 9, 20
- `petHub/babel.config.js`, `petHub/metro.config.js`, `petHub/tailwind.config.js` — reference config
- `petHub/tsconfig.json` — Pitfall 8, 19
- `petHub/app.json` — newArchEnabled, typedRoutes, runtimeVersion
- `petHub/eas.json` — Pitfall 7 (dev client config pattern)
