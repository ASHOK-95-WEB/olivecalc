# OliveCalc — DIY AI Scientific Calculator

Compact scientific calculator and multi-provider AI interface engineered for the **itel Super Guru 4G Max (IT9310)** running **Cloud Phone 3.1** (`240 × 320 px` portrait, `DPR 1.0`).

## Confirmed Hardware & Pixel Coordinates
- **Calculator display opening:** `55 × 16 mm`
- **itel screen area:** `46 × 61 mm` (`240 × 320 px` native)
- **Top hidden (`11 mm`):** `Y = 0–57 px` (`58 px`, `#000000`)
- **Visible LCD (`16 mm`):** `X = 0–239 px`, `Y = 58–141 px` (`240 × 84 px`)
- **Bottom hidden (`34 mm`):** `Y = 142–319 px` (`178 px`, `#000000`)
- **Horizontal mask:** `9 mm` total (`4.5 mm` black sticker per side)

## Features Included
1. **Scientific calculator homepage** (zero AI branding, safe eval-free `+`, `-`, `×`, `÷`, decimals, precedence, negatives, `AC`, `BS`, division-by-zero & overflow guards).
2. **Hidden AI menu** (secret key sequence default `2580`, or `M` on desktop, or `Menu` test button; optional PIN lock).
3. **Custom olive-green AI chat UI** inside `240 × 84 px` with 4-line pagination and feature-phone multi-tap input (`2–9` letters, `0` space, `*` case, `#` delete, `Enter` send).
4. **Camera capture module** (`getUserMedia` rear-camera probe + `<input type="file" accept="image/*" capture="environment">` fallback + JPEG canvas compression to `<= 640 px`).
5. **Cloudflare Worker backend** (`src/`) supporting **OpenAI**, **Google Gemini**, and **Anthropic Claude** via encrypted secrets, **defaulting to free `AI_MODE=mock`**.

## Quick Local Commands (Windows CMD)
```cmd
cd C:\OliveCalc\olivecalc-app
npm test
npx wrangler dev
```

## Documentation
- `PROJECT_STATUS.md` — Current status, verified checks, and pending hardware checkpoints
- `DEPLOYMENT_GUIDE.md` — Exact Windows CMD steps for GitHub + Cloudflare Workers Builds + optional secrets
- `HARDWARE_ASSEMBLY_GUIDE.md` — Non-destructive assembly, masking, keypad, camera, and thermal guide
- `TEST_REPORT.md` — Unit test, simulated UI, and real-device test matrix
