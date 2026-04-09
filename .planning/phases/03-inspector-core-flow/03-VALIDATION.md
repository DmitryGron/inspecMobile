---
phase: 3
slug: inspector-core-flow
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-04-09
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | jest-expo 52 |
| **Config file** | `jest.config.js` |
| **Quick run command** | `npx jest --testPathPattern="__tests__/(services|stores)/"` |
| **Full suite command** | `npx jest` |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx jest --testPathPattern="__tests__/(services|stores)/"`
- **After every plan wave:** Run `npx jest`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 3-01-01 | 01 | 0 | INSP-01 | unit | `npx jest --testPathPattern="objects"` | ❌ W0 | ⬜ pending |
| 3-01-02 | 01 | 1 | INSP-01 | unit | `npx jest --testPathPattern="objects"` | ❌ W0 | ⬜ pending |
| 3-01-03 | 01 | 1 | INSP-01 | manual | device: paginated list visible | — | ⬜ pending |
| 3-02-01 | 02 | 1 | INSP-02,INSP-03 | unit | `npx jest --testPathPattern="inspections"` | ❌ W0 | ⬜ pending |
| 3-02-02 | 02 | 1 | INSP-02 | manual | device: 409 surfaces error + nav target | — | ⬜ pending |
| 3-02-03 | 02 | 1 | INSP-03 | manual | device: My Inspections sorted descending | — | ⬜ pending |
| 3-03-01 | 03 | 1 | INSP-04 | unit | `npx jest --testPathPattern="inspections"` | ❌ W0 | ⬜ pending |
| 3-03-02 | 03 | 1 | INSP-04 | manual | device: PATCH fires on rating/comment change | — | ⬜ pending |
| 3-04-01 | 04 | 1 | INSP-05 | manual | device: photo upload + thumbnail visible | — | ⬜ pending |
| 3-04-02 | 04 | 1 | INSP-06 | unit | `npx jest --testPathPattern="inspections"` | ❌ W0 | ⬜ pending |
| 3-04-03 | 04 | 1 | INSP-06 | manual | device: close/reopen updates status + penalty score | — | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `__tests__/services/objects.test.ts` — stubs for INSP-01
- [ ] `__tests__/services/inspections.test.ts` — stubs for INSP-02, INSP-03, INSP-04, INSP-06 (checklist updates covered here)
- [ ] `__tests__/services/photos.test.ts` — stubs for INSP-05

*Existing jest-expo infrastructure from Phase 1 covers framework setup.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Paginated object list with search filter | INSP-01 | Requires real device + network | Open Objects tab, scroll, type partial name |
| 409 conflict surfaces error + existing inspection nav target | INSP-02 | Requires real backend state (open inspection exists) | Create inspection, force create again for same object |
| My Inspections sorted by scheduled date descending | INSP-03 | Requires multiple inspections in backend | Create 2+ inspections with different dates, verify order |
| PATCH fires immediately on rating/comment change | INSP-04 | Network call timing, requires device | Fill rating, check network tab or backend log |
| Photo capture via OS camera + thumbnail visible | INSP-05 | Requires real device camera | Tap "Take Photo", capture, verify thumbnail |
| Close/reopen inspection updates status + penalty score | INSP-06 | Requires real backend snapshot logic | Close inspection, verify score appears |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-04-09
