# OliveCalc — Project Status

**Project:** OliveCalc (DIY AI Scientific Calculator)  
**Target Device:** itel Super Guru 4G Max (IT9310), Cloud Phone 3.1  
**Viewport:** `240 × 320 px` (`DPR 1.0`, Zoom `1.0`, Portrait)  
**Visible LCD Window:** `top: 58px; left: 0px; width: 240px; height: 84px;`  
**Calibration Reference (Unmodified):** `https://olivecalc-calibration.ashokchorghade95.workers.dev`  
**Final GitHub Repo (To Create):** `https://github.com/ASHOK-95-WEB/olivecalc`  
**Final Worker Name (To Deploy):** `olivecalc`

## Completed Phases (Locally Built & Verified)
- **Phase 1 — Calculator Homepage:** Fixed `240 × 320 px` frame, `#000000` outer background, exact `240 × 84 px` LCD at `Y = 58–141 px`, olive-green palette (`#AEB99A`, `#96A571`, `#263329`, `#586B50`), no `<input type="range">`, explicit `:focus`/`:focus-visible`.
- **Phase 2 — Four Arithmetic Operations:** Safe eval-free shunting-yard engine (`public/js/calculator.js`) with precedence, decimals, negatives, clear, backspace, div-by-zero, overflow. Unit tests passing.
- **Phase 3 — Hidden AI Menu:** Secret sequence `2580` (configurable), desktop `M` fallback, optional PIN screen, olive-green 4-item menu (`ChatGPT`, `Gemini`, `Claude`, `Back to Calc`).
- **Phase 4 — Custom AI Interface:** Compact `240 × 84 px` view with 4-line response pagination and multi-tap input (`2–9`, `0`, `1`, `*`, `#`, `Enter`).
- **Phase 5 — Multi-Provider Backend:** Official REST adapters for OpenAI (`gpt-6.1-terra`), Google Gemini (`gemini-3.1-flash-lite`), and Anthropic Claude (`claude-haiku-5-5`).
- **Phase 6 — Budget & Cost Controls:** `AI_MODE=mock` default in `wrangler.jsonc`; zero automatic paid calls; encrypted Worker secrets only.
- **Phase 7 — Camera Module:** Rear-camera `getUserMedia` probe + file-capture fallback + JPEG canvas compression (`<= 640 px`).
- **Phase 8 — Cloudflare Workers Architecture:** Clean separation of `public/` (static assets) and `src/` (Worker API routes `/api/health`, `/api/chat`).
- **Phase 11 & 12 — Guides & Test Report:** `DEPLOYMENT_GUIDE.md`, `HARDWARE_ASSEMBLY_GUIDE.md`, `TEST_REPORT.md` complete.

## Current Phase
- **Checkpoint:** Ready for GitHub upload, Cloudflare Workers deployment, and real-device IT9310 verification.

## Known Hardware Limitations & Notes
- Only `ArrowDown` (`keyCode 40`) is confirmed on the real IT9310 so far. All other numeric/symbol/softkey events require real-device confirmation in Diag mode.
- Cloud Phone 3.1 renders `<input type="range">` as a plain text box (avoided throughout).
- Camera access (`getUserMedia` vs `<input type="file" capture="environment">`) is **not yet tested** on the physical IT9310.
- Free tier note: Google Gemini (`gemini-3.1-flash-lite`) currently offers a Free Tier (data may be used to improve products); OpenAI and Anthropic require API billing credits separate from consumer ChatGPT/Claude subscriptions.

## Required Manual Actions
1. Extract `olivecalc-app-full.zip` to `C:\OliveCalc\olivecalc-app\`.
2. Run `npm test` locally in Windows CMD.
3. Create the separate GitHub repo `ASHOK-95-WEB/olivecalc` and push (instructions in `DEPLOYMENT_GUIDE.md`).
4. Connect `ASHOK-95-WEB/olivecalc` to a new Cloudflare Worker named `olivecalc` (never overwrite `olivecalc-calibration`).
5. Open the live `olivecalc` HTTPS URL on the IT9310 and test keypad, mock AI, and camera.
6. Optionally add encrypted secrets (e.g. `GEMINI_API_KEY`, `APP_ACCESS_PIN`) and switch `AI_MODE` to `"live"` only when ready.
