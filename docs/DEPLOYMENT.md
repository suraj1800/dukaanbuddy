# Cloud Deployment & Hosting Guide
## Smart Kirana AI — Production & Free/Low-Cost Cloud Tiers

---

## 1. Hosting Architecture Overview

Smart Kirana AI is architected to run on generous free and cost-effective cloud tiers:

| Component | Recommended Free/Low-Cost Host | Alternative Options | Enforced Protocol |
| :--- | :--- | :--- | :--- |
| **Frontend PWA** | **Vercel** / **Netlify** | Cloudflare Pages, GitHub Pages | **HTTPS Only** |
| **Backend API** | **Render** (Web Service) | Railway, Fly.io | **HTTPS Only** |
| **PostgreSQL DB** | **Supabase** (Free Tier) | Neon.tech, Render Managed DB | TLS Encrypted |
| **Models Service** | **Render** (Background/Web) | Fly.io, Modal.com, Koyeb | **HTTPS Only** |

---

## 2. CRITICAL: The HTTPS Microphone Requirement

> [!CAUTION]
> **Microphone Security Boundary:** Modern web browsers (Google Chrome, Chromium on Android, Safari) strictly forbid microphone audio access (`navigator.mediaDevices.getUserMedia` and `webkitSpeechRecognition`) on unencrypted HTTP connections.
> The microphone **will fail** if accessed via `http://` on any remote IP or domain.
> Microphones are permitted **ONLY** on:
> 1. `https://*` (Valid SSL certificate)
> 2. `http://localhost` or `http://127.0.0.1` (Designated secure developer origins)

Both Vercel, Netlify, and Render automatically provide free automated SSL certificates (Let's Encrypt), fulfilling this requirement out of the box.

---

## 3. Step-by-Step Deployment Instructions

### 3.1 Deploying the PostgreSQL Database (Supabase)
1. Sign up for [Supabase](https://supabase.com).
2. Create a new project (e.g. `dukaanbuddy-prod`) in the `ap-south-1` (Mumbai) region for lowest latency.
3. In the Database settings, copy the **Transaction Pooler Connection String** (`DATABASE_URL`).
4. Ensure the connection string includes `?sslmode=require`.

### 3.2 Deploying the Models Service (Render / Fly.io)
1. In [Render](https://render.com), create a **New Web Service**.
2. Connect your GitHub repository and set:
   - **Root Directory:** `models`
   - **Environment:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
3. Add Environment Variables:
   - `ANTHROPIC_API_KEY`: Your production Anthropic API key (`sk-ant-...`)
   - `PARSER_MODEL`: `claude-3-5-haiku-20241022`
   - `SERVICE_API_KEY`: Generate a high-entropy secret (e.g., `openssl rand -hex 32`)
4. Copy the assigned URL (e.g., `https://dukaanbuddy-models.onrender.com`).

### 3.3 Deploying the Backend API (Render / Railway)
1. In Render, create another **New Web Service**.
2. Connect the repository and configure:
   - **Root Directory:** `backend`
   - **Environment:** `Node`
   - **Build Command:** `npm install && npx prisma generate && npm run build`
   - **Start Command:** `npm start`
3. Configure Environment Variables:
   - `DATABASE_URL`: Your Supabase connection string.
   - `JWT_SECRET`: High-entropy 64-char string.
   - `JWT_REFRESH_SECRET`: High-entropy 64-char string.
   - `MODELS_SERVICE_URL`: URL of the models service deployed above.
   - `MODELS_SERVICE_API_KEY`: Identical secret set in `models`.
   - `CORS_ORIGIN`: Your frontend URL (e.g., `https://dukaanbuddy.vercel.app`).
4. Run Prisma database migration on deployment:
   ```bash
   npx prisma migrate deploy
   ```

### 3.4 Deploying the Frontend PWA (Vercel / Netlify)
1. In [Vercel](https://vercel.com), import the Git repository.
2. Configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variable:
   - `VITE_API_BASE_URL`: `https://dukaanbuddy-api.onrender.com/api`
4. Click **Deploy**. Vercel will build the PWA, generate the service worker, and publish the HTTPS link.
5. On your Android phone, open the Vercel HTTPS URL in Chrome, tap the three dots menu, and tap **"Install App"** / **"Add to Home Screen"** to run as an offline PWA!

---

## 4. Monitoring & Secret Rotation

- **Key Rotation:** Rotate `JWT_SECRET` and `SERVICE_API_KEY` every 90 days.
- **Anthropic Cost Monitoring:** Configure a spend limit on the Anthropic Console dashboard ($5.00/mo cap for pilot tests).
- **Error Tracking:** Set `SENTRY_DSN` in both backend and models for zero-latency crash alerts.
