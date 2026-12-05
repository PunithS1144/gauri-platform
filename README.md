# G.A.U.R.I — Generative AI Unified Risk Intelligence

> **Stop Scams Before They Cost Anything.**

---

## Problem Statement
Modern scams use SMS, WhatsApp, email, voice calls, AI voice cloning, deepfake video calls, fake bank alerts, fake police/digital-arrest threats, and doctored payment screenshots paired with extreme urgency, fear, and psychological manipulation. Everyday users—especially elderly parents, students, job seekers, and first-time smartphone users—lose savings and digital identity before they realize they are being manipulated.

## Chosen Vertical
**Consumer Cybersecurity, Anti-Fraud FinTech & Personal AI Safety** — protecting vulnerable individuals and families across messaging, voice, video, and payment screenshots before money or personal data leaves their device.

## Approach
G.A.U.R.I combines multi-modal threat detection (Text, Voice, Video, Screenshot OCR), psychometric manipulation profiling, an Explainable Unified Risk Engine, and an interactive **AI Risk Twin™** consequence simulator so users see *why* a message is dangerous and *what happens if they trust it*—all in plain, human-friendly language without technical jargon.

## Architecture
- **Single-URL Experience (`frontend/`)**: Next.js 15 App Router, React 19, TypeScript, TailwindCSS, ShadCN UI, Recharts. Proxies `/api/*` via `next.config.ts` rewrites when `BACKEND_INTERNAL_URL` is configured so judges access the entire platform from **one public URL**.
- **Backend (`backend/`)**: Node.js + Express + TypeScript binding `0.0.0.0:$PORT`, JWT authentication, rate limiting, security headers, XSS/CSRF/prompt-injection guards, WebSockets (`/ws`), and automatic Server-Sent Events (`/api/events/stream`) fallback.
- **Database (`PostgreSQL`)**: Connects to cloud PostgreSQL via `DATABASE_URL` (with automatic SSL for remote hosts), and seamlessly falls back to embedded PostgreSQL (`@electric-sql/pglite`) when running without an external DB—auto-seeding demo personas and threat datasets on first boot.
- **Event Pipeline & Automation**: Every scan/voice/video event updates the Unified Risk Engine, persists to PostgreSQL, broadcasts over WebSockets/SSE, and automatically triggers Investigation + Executive & User Reports + SMS (`Twilio → MSG91 → Fast2SMS`) + Email (`SendGrid → Gmail SMTP → Outlook SMTP`) whenever risk `≥ 90%`.

## Datasets
- **CIC-IDS2017** (Network & phishing anomaly telemetry)
- **UNSW-NB15** (Multi-vector hybrid attack signatures)
- **Credit Card Fraud Detection Dataset** (ULB — transaction velocity & financial risk calibration)
- **Built-in Demo Media Library & Scam Knowledge Base** (Fake Bank KYC, Digital Arrest, Fake Police, Courier, Lottery, Investment, Job, and Deepfake Relative scams)

## AI Models
- **Primary**: Google Gemini (`gemini-2.5-flash`)
- **Fallback 1**: OpenAI GPT (`gpt-4o-mini`)
- **Fallback 2**: Anthropic Claude (`claude-3-5-haiku-latest`)
- **Fallback 3**: Open Source Sentinel (`gauri-oss-sentinel-v2`, zero-failure local engine)

## Features
- **AI Scam Lab (`/scam-lab`)**: Interactive Text, Voice, Video & Screenshot OCR sandbox + 1-click **Demo Media Library** (`Try Demo` cards) + **AI Scam Coach**
- **Trust Meter**: Large 5-stage visual gauge (`Safe → Low Risk → Medium Risk → Suspicious → Critical Scam`) across the platform
- **Scam Personality Detector**: Quantifies Urgency, Fear, Authority Impersonation, Trust Building, and Social Engineering Signals
- **AI Risk Twin™ (`/risk-twin`)**: Animated attack consequence graph (`Scam Message → Victim Trust → OTP Shared → Account Access → Money Lost`)
- **Voice Intelligence (`/voice`)**: Live mic recording (`MediaRecorder`), audio upload, waveform, deepfake forensics & Voice Investigation Reports
- **Alert Center (`/alerts`)**: Triage queue, ≥90% Auto-Investigations, SMS/Email delivery pipelines, and Centralized Event Timeline
- **Testing & Evaluation Center (`/testing`)**: Unit/Integration/API/Validation/Security test suites, Code Quality, WCAG 2.1 AA Accessibility Audit, and 14-section README Generator

## Demo Flow
1. Open the deployed single URL (auto-authenticates into Demo Mode — **no account creation required**).
2. Click **JUDGE MODE** in the top navigation bar (60–90s guided flow):
   `Scam SMS → Analysis → Risk Score → AI Copilot Explanation → AI Risk Twin → Alert Generation → Report Generation`
3. Or open **Scam Lab (`/scam-lab`)** and click **Try Demo** on any scenario (Fake Bank KYC, Digital Arrest, Deepfake Relative Voice, or Video Call) to see live results in under 30 seconds.

## Deployment Instructions (Single Public URL)

### Step 1: Deploy Backend + PostgreSQL (Render Blueprint / Railway / Fly.io)
- **Option A — Render (1-Click Blueprint via `render.yaml`)**:
  1. Push this repository to GitHub.
  2. In Render, choose **New → Blueprint**, connect your repo, and Render provisions `gauri-db` (PostgreSQL) + `gauri-backend` (`backend/`).
  3. Set optional env vars from `backend/.env.example` (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `FRONTEND_URL`).
  4. Verify backend health at `https://<your-backend>.onrender.com/api/health`.
- **Option B — Railway / Fly.io (Docker)**:
  Use `backend/Dockerfile` with `PORT=4000`, `DATABASE_URL=<postgres-url>`, and `JWT_SECRET=<random-32-char-secret>`.

### Step 2: Deploy Frontend to Vercel (Single Public URL)
1. Import the repository in **Vercel** and set **Root Directory** to `frontend`.
2. Add environment variable:
   - `BACKEND_INTERNAL_URL=https://<your-backend>.onrender.com` (proxies `/api/*` cleanly through Vercel so users visit **only your Vercel URL**!)
   - *(Optional)* `NEXT_PUBLIC_WS_URL=wss://<your-backend>.onrender.com/ws` (if omitted, automatic SSE fallback works over the same Vercel URL).
3. Update `FRONTEND_URL=https://<your-app>.vercel.app` on the backend service.
4. Open `https://<your-app>.vercel.app` — ready immediately with zero login or local setup!

## Security Considerations
- Zod environment & payload validation, `x-powered-by` disabled, and safe global error handling
- HTTP security headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`)
- Sliding-window rate limiting (`X-RateLimit-*` headers)
- Origin-validated CSRF protection supporting configured `FRONTEND_URL` / Vercel / Render / Railway / Fly.io domains
- XSS sanitization & prompt-injection delimiter wrapping (`<UNTRUSTED_USER_CONTENT>`)
- JWT session verification & `bcryptjs` password hashing

## Assumptions
- If optional external LLM or SMS/Email provider keys (`GEMINI_API_KEY`, `TWILIO_ACCOUNT_SID`, `SENDGRID_API_KEY`, etc.) are not supplied, G.A.U.R.I automatically uses its local Open Source Sentinel engine and sandboxed delivery relays so all demos succeed reliably.

## Future Scope
- Mobile OS call-screening & SMS accessibility overlay for Android/iOS
- Pre-transaction bank/UPI API risk-check webhook
- Multilingual regional scam detection
