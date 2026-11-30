# Local Development Setup Guide
## Smart Kirana AI — Getting Started

Follow these steps to run the complete stack locally (Frontend PWA, Backend REST API, Python Models Service, and PostgreSQL database).

---

## Quickstart with Docker Compose (< 5 Commands)

Ensure you have Docker and Docker Compose installed on your system.

```bash
# 1. Clone repository and navigate into project directory
git clone https://github.com/suraj1800/dukaanbuddy.git
cd dukaanbuddy

# 2. Copy environment variable templates
cp .env.example .env
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
cp models/.env.example models/.env

# 3. (Optional) Insert your Anthropic API Key in models/.env
# Note: If omitted, the system automatically uses the local regex NLP fallback!

# 4. Spin up all containers
docker-compose up --build
```

That's it! The services will be accessible at:
- **Frontend PWA:** http://localhost:5173
- **Backend REST API:** http://localhost:4000/api/health
- **Models Service:** http://localhost:8000/health
- **PostgreSQL Database:** `localhost:5432`

---

## Manual Local Setup (Without Docker)

### Prerequisites
- Node.js v18+ & npm
- Python 3.10+ & pip
- PostgreSQL 15+ running locally (or SQLite for local dev)

### Step 1: Start Models Service (Python FastAPI)
```bash
cd models
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
Verify: `curl http://localhost:8000/health` -> `{"status":"ok","service":"models"}`

### Step 2: Start Backend REST API (Node.js + TypeScript)
```bash
cd ../backend
npm install
cp .env.example .env
npx prisma generate
npx prisma db push # Or run migrations
npm run dev
```
Verify: `curl http://localhost:4000/api/health` -> `{"status":"healthy"}`

### Step 3: Start Frontend PWA (React + Vite)
```bash
cd ../frontend
npm install
cp .env.example .env
npm run dev
```
Open **http://localhost:5173** in Google Chrome (Chrome is recommended for browser speech recognition).

---

## Verifying the End-to-End Flow

1. Open http://localhost:5173 in Google Chrome.
2. Ensure Language is set to **தமிழ் (Tamil)** or **English**.
3. Click the suggestion chip: **"Ramesh-ku 250 kadan pannunga"** or click the microphone and speak.
4. Observe the assistant audio and prompt:
   *"Ramesh கணக்கில் ₹250 கடன். சேமிக்கட்டுமா?"*
5. Click **"Yes"** or speak *"ஆம்"*.
6. Watch the Ramesh customer row update instantly from ₹500 to ₹750!
