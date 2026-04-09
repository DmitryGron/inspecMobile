---
phase: 1
slug: foundation-infrastructure
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-09
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | jest-expo ~52.0.x |
| **Config file** | `package.json` → `"jest": { "preset": "jest-expo" }` |
| **Quick run command** | `npx jest --testPathPattern="__tests__"` |
| **Full suite command** | `npx jest` |
| **Lint command** | `npx expo lint` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx jest --testPathPattern="__tests__"`
- **After every plan wave:** Run `npx jest && npx expo lint`
- **Before `/gsd:verify-work`:** Full suite + lint must be green
- **Max feedback latency:** ~15 seconds

---

## Per-Task Verification Map

| Task ID | Req | Test Type | Automated Command | Status |
|---------|-----|-----------|-------------------|--------|
| axios baseURL | FOUND-04 | unit | `npx jest --testPathPattern="api"` | ⬜ pending |
| axios auth header | FOUND-05 | unit | `npx jest --testPathPattern="api"` | ⬜ pending |
| axios 401 refresh | FOUND-05 | unit | `npx jest --testPathPattern="api"` | ⬜ pending |
| authStore initialize | FOUND-06 | unit | `npx jest --testPathPattern="authStore"` | ⬜ pending |
| authStore setTokens | FOUND-06 | unit | `npx jest --testPathPattern="authStore"` | ⬜ pending |
| authStore clearTokens | FOUND-06 | unit | `npx jest --testPathPattern="authStore"` | ⬜ pending |
| lint passes | FOUND-03 | lint | `npx expo lint` | ⬜ pending |
| full suite passes | FOUND-07 | automated | `npx jest` | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `__tests__/lib/api.test.ts` — stubs for FOUND-04, FOUND-05
- [ ] `__tests__/store/authStore.test.ts` — stubs for FOUND-06
- [ ] jest-expo preset in package.json (installed during scaffold)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| nativewind pipeline live | FOUND-02 | Requires running EAS dev build on simulator | After `eas build --profile development`, open app — `<View className="bg-blue-500 p-4">` renders with blue background |
| Route group navigation | FOUND-01 | Requires Metro bundler and running app | App starts → no tokens → navigates to `/(auth)/login` placeholder with no flash or Metro errors |

---

## Validation Sign-Off

- [ ] All tasks have automated verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all test file stubs
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
