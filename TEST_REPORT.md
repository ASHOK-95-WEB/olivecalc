# OliveCalc — Test Report

Status legend: **Passed** (verified locally/automated), **Failed**, **Not tested** (requires physical IT9310 or live API credentials).

## A. Calculator Engine (`tests/calculator.test.js`)
| Test Case | Status |
|---|---|
| Addition, subtraction, multiplication, division | Passed |
| Operator precedence (`*`, `/` before `+`, `-`) | Passed |
| Decimal precision (`0.1 + 0.2 = 0.3`) | Passed |
| Negative numbers & leading unary minus | Passed |
| Clear (`AC`) and Backspace (`BS`) | Passed |
| Division by zero (`Math Error`) & overflow (`Overflow`) | Passed |
| No `eval()` or `new Function()` used | Passed |

## B. Interface (`240 × 320 px` / `240 × 84 px`)
| Test Case | Status |
|---|---|
| Outer `#000000` background, LCD window at `Y = 58–141 px` | Passed (sandbox render) |
| Olive-green palette (`#AEB99A`, `#96A571`, `#263329`, `#586B50`) | Passed (sandbox render) |
| Zero `<input type="range">` elements | Passed |
| Explicit `:focus` / `:focus-visible` states | Passed (CSS verified) |
| Physical alignment inside `55 × 16 mm` bezel opening | Not tested (real IT9310) |

## C. Keypad & Navigation
| Test Case | Status |
|---|---|
| `ArrowDown` (`keyCode 40`) event detection on real IT9310 | Passed (prior calibration test) |
| Secret sequence `2580` triggers hidden menu | Passed (unit test) |
| Numeric keys `0–9`, `*`, `#`, `OK/Enter`, `ArrowUp/Left/Right` on IT9310 | Not tested (real IT9310) |
| Multi-tap text entry usability on IT9310 physical keypad | Not tested (real IT9310) |

## D. AI Backend & Security (`tests/backend.test.js`)
| Test Case | Status |
|---|---|
| Mock mode returns normalized response with zero API keys | Passed |
| Rejects unsupported provider & empty/oversized message | Passed |
| Fails safely (`503`) in live mode when key missing | Passed |
| Access PIN header enforced when `APP_ACCESS_PIN` set | Passed |
| Per-IP rate limiter enforces cap | Passed |
| Long AI response paginates into 4-line pages | Passed |
| Zero API keys in frontend assets / Git repo | Passed |
| Live OpenAI / Gemini / Claude network calls | Not tested (awaiting keys & approval) |

## E. Camera Integration
| Test Case | Status |
|---|---|
| Rear-camera `getUserMedia` probe + graceful fallback code | Passed (code review) |
| `<input type="file" capture="environment">` fallback present | Passed (code review) |
| Real IT9310 camera capture, compression, & upload | Not tested (real IT9310) |
