---
quick_id: 260424-p4o
slug: add-light-dark-theme-support-to-inspecmo
description: Add light/dark theme support to inspecMobile
date: 2026-04-24
status: complete
commit: 3321f7c
plans: 4
waves: 3
---

# Quick Task 260424-p4o: Light/Dark Theme Support

## What was built

Full light/dark theme support for inspecMobile, covering every screen and shared component.

## Implementation

**Wave 1 — Theme infrastructure**
- `contexts/ThemeContext.tsx` — `ThemeProvider` using `react-native-css-interop`'s `colorScheme.set()` (the correct NativeWind v4 imperative API — `setColorScheme` is not exported from `nativewind` directly). Persists preference to AsyncStorage key `@theme_preference`.
- `hooks/useTheme.ts` — `useTheme()` returning `{ isDark, theme, setTheme }`.
- `app/_layout.tsx` — `<ThemeProvider>` wraps the tree above `<TranslationProvider>`.

**Wave 2 — Components + Screens (parallel)**
- All 6 shared components updated with `dark:` Tailwind variants.
- `ConfirmDialog` was hardcoded dark-only; now `bg-white dark:bg-gray-900` in light/dark.
- `RatingSegmentedButton` uses `useColorScheme` from nativewind for the inline `borderRightColor` divider.
- Both tab layouts (`(admin)` and `(inspector)`) use dynamic `tabBarStyle` via `useColorScheme`.
- `LanguageToggle` inline pill colors adapt to color scheme.
- All 13 admin/inspector/auth screens received `dark:` variants on backgrounds, cards, text, borders, inputs.
- `settings.tsx` gained a Theme toggle row that cycles `system → light → dark → system` using `useTheme`.

**Wave 3 — Inspection detail screen**
- `app/inspection/[id].tsx` updated with dark variants on all containers, text, badges, and progress bar.

## Color mapping applied everywhere

| Light | Dark |
|-------|------|
| `bg-gray-50` | `dark:bg-gray-900` |
| `bg-white` | `dark:bg-gray-800` |
| `text-gray-900` | `dark:text-white` |
| `text-gray-500` | `dark:text-gray-400` |
| `border-gray-100/200` | `dark:border-gray-700` |
| `bg-gray-100` | `dark:bg-gray-700` |
| `bg-blue-50` | `dark:bg-blue-900/30` |

## Deviation noted

NativeWind v4 does not export `setColorScheme` from `'nativewind'`. The correct API is `colorScheme.set()` from `react-native-css-interop` (NativeWind's internal runtime, already in node_modules as a peer dependency).
