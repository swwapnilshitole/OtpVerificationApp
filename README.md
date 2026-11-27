# OTP Verification App

A production-minded **OTP Verification Screen** built with React Native CLI + TypeScript, designed as a reusable component for a FinTech app — the same screen powers **Login**, **Payment Authorization**, and **Passcode Reset**, each with its own copy, masked target, and success behaviour.

> Demo OTP for every flow: **`1234`**

## Overview

The task description deliberately keeps the brief ("build an OTP screen") simple, but calls out that this exact component is often reused for payments and passcode changes — so the brief for this submission is treated as *"build one OTP screen, usable in three different trust contexts"* rather than three separate screens.

That drove the main design goal: **one `OtpVerificationScreen` component, driven entirely by props**, with no per-flow branching logic inside the component itself. `App.tsx` is just a demo harness (a segmented Login/Payment/Passcode switcher) so a reviewer can see the reuse instantly, in a single app run.

## Folder structure

```
src/
  types/
    otp.ts                        # Shared types + per-purpose copy config
  hooks/
    useOtpTimer.ts                 # Reusable 60s countdown (timestamp + AppState based)
  services/
    mockOtpApi.ts                  # Mock network layer (verify / resend)
  components/
    OtpVerification/
      OtpInputBoxes.tsx            # The 4 (configurable) digit boxes - no 3rd-party OTP lib
      OtpVerificationScreen.tsx    # The reusable screen: layout, verify/resend flow, lockout
__tests__/
  OtpVerification.test.tsx         # RTL tests for the acceptance criteria
App.tsx                           # Demo harness: Login/Payment/Passcode switcher
```

### Responsibility of each module

| File | Responsibility |
|---|---|
| `src/types/otp.ts` | Single source of truth for the `OtpPurpose` union (`'login' \| 'payment' \| 'passcode'`) and `OTP_FLOW_CONFIG`, a small lookup table mapping each purpose to its title/subtitle/button copy. Adding a 4th flow (e.g. "Add new device") is a one-line config change, not a new component. |
| `src/hooks/useOtpTimer.ts` | Encapsulates the 60-second resend cooldown as a standalone, screen-agnostic hook. |
| `src/services/mockOtpApi.ts` | Stands in for a real backend. `verifyOtp` resolves only for `"1234"` (rejects with a user-friendly message otherwise) after a 1.2s delay and logs the submitted code; `resendOtp` simulates an 0.8s resend call. Swapping this for a real API client later means touching this one file only. |
| `src/components/OtpVerification/OtpInputBoxes.tsx` | The hand-built digit boxes: focus management, backspace navigation, paste/SMS-autofill handling, accessibility labels. Pure, controlled, and has no knowledge of verification/timers/purpose - it only deals with "N digits in, N digits out". |
| `src/components/OtpVerification/OtpVerificationScreen.tsx` | The actual reusable screen. Owns the verify flow (loading state, error banner, shake animation, attempt lockout), the resend flow (timer + API call), and the layout chrome (`SafeAreaView`, `KeyboardAvoidingView`, tap-outside-to-dismiss). |
| `App.tsx` | Not part of the reusable component - just a demo host that lets a reviewer flip between the three purposes and see a success banner once verified. |

## Key engineering decisions & trade-offs

**Timestamp + `AppState` timer, instead of a naive `setInterval` counter**
A countdown implemented as `setInterval(() => setSeconds(s => s - 1), 1000)` drifts and — worse — keeps "ticking" in the JS sense while the app is backgrounded, but timers are throttled/paused by the OS. If a user backgrounds the app to check their SMS app for the code and comes back 70 seconds later, a naive counter would still show something like "12s left" because it only decremented while the app was foregrounded. `useOtpTimer` instead stores a fixed `expiresAt = Date.now() + duration * 1000` and derives `secondsLeft = Math.ceil((expiresAt - Date.now()) / 1000)` on every tick, so the remaining time is always correct relative to wall-clock time. An `AppState` listener forces an immediate re-sync the moment the app returns to `active`, so the UI never shows stale data after a background/foreground cycle.

**An array of native `TextInput`s, instead of one hidden input + 4 visual boxes**
A common alternative pattern is a single invisible `TextInput` capturing all keystrokes, with 4 `Text` elements drawn on top purely for display. That's less code, but it loses native text-editing affordances (cursor, selection, real caret blinking) and makes iOS/Android SMS autofill (`textContentType="oneTimeCode"` / `autoComplete="sms-otp"`) less reliable, since those APIs are designed around real, focusable `TextInput`s. This implementation uses 4 real `TextInput`s instead, each with `maxLength` set to the *full* OTP length (not `1`). That one detail is what lets a single `onChangeText` handler uniformly cover both "user typed one digit" and "user pasted/autofilled all 4 digits into one box" without separate paste-detection code — if more than one digit lands in the callback, it's split across the remaining boxes.

**3-attempt lockout**
Since this screen can gate a login, a payment, or a passcode reset, an attacker (or a confused user) shouldn't get unlimited tries against the mocked "right answer". After 3 wrong submissions the Verify button and inputs are disabled with a dedicated message, and the only way to proceed is Resend (which also resets the attempt counter) - mirroring how most banking apps behave.

**Accessibility**
Each digit box has an explicit `accessibilityLabel` (`"OTP digit 1 of 4"`), the Verify button correctly reports `disabled` via `accessibilityState`, and the keyboard is `number-pad` only, so VoiceOver/TalkBack users and screen-reader testing tools (and this test suite) can find and drive every control without relying on visual position.

## Setup

```bash
# use the pinned Node version (RN 0.88 requires Node >=22)
nvm use

npm install
```

### iOS

```bash
bundle install          # first time only, installs CocoaPods via the Gemfile
cd ios && pod install && cd ..
npx react-native run-ios
```

### Android

```bash
npx react-native run-android
```

### Tests & type-checking

```bash
npm test          # Jest + React Native Testing Library
npx tsc --noEmit   # TypeScript, zero emit, used as a pure type-check gate
```

`__tests__/OtpVerification.test.tsx` covers the acceptance criteria directly:
- renders 4 OTP boxes by default,
- the Verify button stays disabled until all 4 digits are entered,
- submitting `"1234"` logs the code to the console and calls `onVerifySuccess`,
- Resend is disabled with a visible countdown and becomes enabled once the 60s timer elapses.

## Using the component elsewhere

```tsx
<OtpVerificationScreen
  purpose="payment"                 // 'login' | 'payment' | 'passcode'
  maskedTarget="+974 •••• 4821"
  length={4}                        // optional, defaults to 4
  onVerifySuccess={(otp) => { /* navigate on success */ }}
  onResend={() => { /* e.g. analytics */ }}
/>
```
