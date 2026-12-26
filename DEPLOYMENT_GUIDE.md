# OliveCalc — Deployment Guide (Windows CMD + GitHub + Cloudflare)

Keep this deployment **completely separate** from `olivecalc-calibration`.

## 1. Extract & Test Locally
1. Extract `olivecalc-app-full.zip` so files sit directly inside `C:\OliveCalc\olivecalc-app\`.
2. Open **Windows CMD** and run:
```cmd
cd C:\OliveCalc\olivecalc-app
npm test
```
Expected: both `calculator & keypad tests` and `backend tests` pass.

## 2. Create Separate GitHub Repository (`ASHOK-95-WEB/olivecalc`)
1. Go to GitHub → **+** → **New repository**.
2. Name: **`olivecalc`** (check it does not already exist). Visibility: **Public** or **Private**.
3. Click **Create repository** (do not initialize with README).
4. In **Windows CMD** inside `C:\OliveCalc\olivecalc-app`:
```cmd
git init
git add .
git commit -m "OliveCalc initial full implementation (mock mode default)"
git branch -M main
git remote add origin https://github.com/ASHOK-95-WEB/olivecalc.git
git push -u origin main
```
*(If Git asks to sign in, complete the official browser prompt — never paste tokens into chat.)*

## 3. Connect to Cloudflare Workers Builds
1. Open Cloudflare Dashboard → **Workers & Pages** → **Create** → **Import a repository**.
2. Select **`ASHOK-95-WEB/olivecalc`**.
3. Verify:
   - **Worker Name:** `olivecalc`
   - **Build command:** *(leave blank)*
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/`
4. Click **Save and Deploy**.
5. After deployment succeeds, verify the health endpoint in your browser:
   `https://olivecalc.<your-subdomain>.workers.dev/api/health`
   It should report `"mode": "mock"`.

## 4. Provider Pricing & Free-Tier Summary (India)
Consumer subscriptions (ChatGPT Plus, Claude Pro, Gemini Advanced) are **separate** from developer API billing.

- **Default Mock Mode (`AI_MODE="mock"`):** Free forever, zero API keys needed.
- **Google Gemini (`gemini-3.1-flash-lite`):** Offers a **Free Tier** in Google AI Studio (note: Google may use Free Tier prompts to improve products). Paid tier: `$0.25 / 1M input`, `$1.50 / 1M output`.
- **OpenAI (`gpt-6.1-terra`):** Requires API billing credits. Pricing: `$1.00 / 1M input`, `$5.00 / 1M output`.
- **Anthropic Claude (`claude-haiku-5-5`):** Requires API billing credits. Pricing: from `$0.10 / 1M input`, `$0.50 / 1M output` (up to 100K tokens).

## 5. Adding Encrypted Secrets Later (Optional — Only When You Approve Live API Calls)
Never put API keys in HTML, CSS, JS, `wrangler.jsonc`, or GitHub. Run in CMD:
```cmd
npx wrangler login
npx wrangler secret put APP_ACCESS_PIN
npx wrangler secret put GEMINI_API_KEY
```
Optional (only if you have paid credits):
```cmd
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put ANTHROPIC_API_KEY
```
To switch from free mock mode to live mode, change `"AI_MODE": "mock"` to `"AI_MODE": "live"` in `wrangler.jsonc`, commit, and push to GitHub.
