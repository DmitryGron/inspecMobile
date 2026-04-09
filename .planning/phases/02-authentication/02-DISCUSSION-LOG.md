# Phase 2: Authentication - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-09
**Phase:** 02-authentication
**Areas discussed:** Login screen UI, Error display, Cold-start stale tokens, Profile screen

---

## Login Screen UI

| Option | Description | Selected |
|--------|-------------|----------|
| Branded + centered card | App logo/name at top, white card with email+password fields, primary-colored submit button | ✓ |
| Minimal / utilitarian | No logo, plain form on white background | |

**User's choice:** Branded + centered card

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — spinner in button | Button shows ActivityIndicator while request is in flight; inputs disabled | ✓ |
| You decide | Claude picks approach | |

**User's choice:** Spinner in button during loading

**Notes:** Password show/hide toggle (eye icon) implied by the card mockup selection.

---

## Error Display

| Option | Description | Selected |
|--------|-------------|----------|
| Inline error below form | Red text line below submit button | ✓ |
| Red banner at top of card | Dismissible red banner at top of card | |
| Toast / snackbar | Floating toast (requires library) | |

**User's choice:** Inline error below form

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — different messages | 401 → "Invalid email or password." / network → "Couldn't reach server" | ✓ |
| Single generic message | One message for all failures | |

**User's choice:** Contextual error messages distinguishing auth failures from network failures

---

## Cold-Start Stale Tokens

| Option | Description | Selected |
|--------|-------------|----------|
| Silent refresh first | Call POST /auth/refresh before routing; fail → login | ✓ |
| Go straight to login | Any expired access token → login immediately | |

**User's choice:** Silent refresh first

| Option | Description | Selected |
|--------|-------------|----------|
| Decode exp claim first | Check expiry before network call; skip refresh if token is still valid | ✓ |
| Always attempt refresh | Always call /auth/refresh if tokens present | |

**User's choice:** Decode exp claim first — skip network call if access token is still valid

---

## Profile Screen

| Option | Description | Selected |
|--------|-------------|----------|
| Email + role + logout | Show email, role label, logout button | ✓ |
| Logout button only | Just a logout button | |
| You decide | Claude decides | |

**User's choice:** Email + role + logout button

| Option | Description | Selected |
|--------|-------------|----------|
| No confirmation — tap to log out | Immediate logout on tap | ✓ |
| Yes — confirm dialog | "Log out?" modal with Cancel / Log Out | |

**User's choice:** No confirmation dialog — immediate logout

---

## Claude's Discretion

- Exact nativewind class choices (colors, spacing, typography)
- Whether to extract a shared ProfileScreen component or duplicate across route groups
- KeyboardAvoidingView behavior per platform (iOS vs Android)

## Deferred Ideas

None.
