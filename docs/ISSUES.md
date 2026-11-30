# Prioritized GitHub Issues & Milestone Execution Plan
## Smart Kirana AI — Engineering Backlog

---

## Milestone Overview

| Milestone | Target Horizon | Focus Area | Story Points |
| :--- | :--- | :--- | :--- |
| **M1: Core Monorepo & MVP** | Weeks 1 – 4 | Voice parser, confirmation flow, backend ledger, offline PWA | 48 SP |
| **M2: Sync & Reliability** | Weeks 5 – 6 | Offline IndexedDB queue, idempotency, evaluation CI gate | 34 SP |
| **M3: WhatsApp & Payments** | Weeks 7 – 8 | Vernacular reminder messages, UPI Razorpay links, SMS OTP | 26 SP |
| **M4: Wholesale & Intelligence** | Weeks 9 – 12 | Stock forecasting, invoice OCR, cloud STT integration | 38 SP |

---

## Detailed GitHub Issues

### Issue #1: [P0] Setup Monorepo Structure, Root Orchestration & Secret Scanning
- **Priority:** P0 (Blocker)
- **Milestone:** M1
- **Estimate:** 3 SP
- **Labels:** `infrastructure`, `devops`, `security`
- **Description:** Scaffold the root monorepo holding `/frontend`, `/backend`, and `/models`. Configure `.gitignore` to prevent any `.env` leak. Add `.gitleaks.toml` and GitHub Actions CI workflow to reject commits with API keys.
- **Acceptance Criteria:**
  - `docker-compose up` boots frontend, backend, models, and postgres.
  - Pre-commit secret scanning halts commits with simulated API tokens.
  - CI fails if secret leak detected.

### Issue #2: [P0] Claude Structured Parser with Tanglish, Hinglish, & English Support
- **Priority:** P0 (Blocker)
- **Milestone:** M1
- **Estimate:** 8 SP
- **Labels:** `models`, `ai`, `nlp`
- **Description:** Implement FastAPI `/parse` endpoint calling Claude 3.5 Haiku with structured JSON schema. Include few-shot prompt examples for Tanglish ("Ramesh-ku 250 kadan pannunga"), Hinglish ("Ramesh ke naam 250 udhar jodo"), and English.
- **Acceptance Criteria:**
  - Correctly extracts intent, customer name, and amount across Tamil, Hindi, and English.
  - Handles vernacular number words ("இருநூறு", "दो सौ", "two fifty") and shorthand ("2k").
  - Falls back to local regex heuristic parser if Anthropic is unreachable or API key absent.

### Issue #3: [P0] Cross-Script Fuzzy Customer Matching & Disambiguation Safety
- **Priority:** P0 (Blocker)
- **Milestone:** M1
- **Estimate:** 5 SP
- **Labels:** `models`, `algorithms`
- **Description:** Implement phonetic + Levenshtein distance resolver matching spoken names against shop customer lists and aliases (in English, Tamil, and Devanagari scripts).
- **Acceptance Criteria:**
  - Resolves "ரமேஷ்" or "Ramesh" to the correct customer record.
  - If match confidence is ambiguous (< 0.85), returns `needs_clarification: true` with a clarification question rather than guessing.

### Issue #4: [P0] Node.js Express REST API & Prisma Multi-Tenant Schema
- **Priority:** P0 (Blocker)
- **Milestone:** M1
- **Estimate:** 8 SP
- **Labels:** `backend`, `database`, `api`
- **Description:** Build Express TypeScript backend with Prisma ORM and PostgreSQL schema. Implement Phone+OTP login, JWT access/refresh tokens, shop scoping, and customers CRUD.
- **Acceptance Criteria:**
  - Money stored as integer paise in all tables.
  - Customer queries scoped by `shopId` with soft-delete filter.
  - Zod validation on all endpoints.

### Issue #5: [P0] Mandatory Confirmation Gate & Idempotent Transactions API
- **Priority:** P0 (Blocker)
- **Milestone:** M1
- **Estimate:** 5 SP
- **Labels:** `backend`, `finance`, `security`
- **Description:** Implement `POST /api/transactions` with strict requirement for `confirmed=true` and `Idempotency-Key` header. Update customer balances atomically.
- **Acceptance Criteria:**
  - Returns HTTP 400 `CONFIRMATION_REQUIRED` if `confirmed` is false or missing.
  - Duplicate requests with same `Idempotency-Key` return identical response without double balance deduction.
  - Maximum transaction limit enforced at ₹1,00,000 (10,000,000 paise).

### Issue #6: [P0] React + Vite + Tailwind High-Contrast PWA Frontend
- **Priority:** P0 (Blocker)
- **Milestone:** M1
- **Estimate:** 8 SP
- **Labels:** `frontend`, `pwa`, `ui`
- **Description:** Migrate `index.html` to a modular React + Vite PWA with Tailwind CSS. Maintain 100% feature parity (all 8 intents, 3 languages, speech recognition, speech synthesis, confirmation flows, hints, purchase list, daily summary).
- **Acceptance Criteria:**
  - High-contrast black/white styling (WCAG AAA compliant).
  - Web Speech API integration for STT and TTS with audio voice switching.
  - Responsive layout optimized for mobile screens.

### Issue #7: [P1] Offline IndexedDB Queue & Background Synchronization
- **Priority:** P1 (High)
- **Milestone:** M2
- **Estimate:** 8 SP
- **Labels:** `frontend`, `backend`, `offline`
- **Description:** Implement client-side IndexedDB queue that intercepts transactions when offline, commits optimistic local UI updates, and replays actions via `POST /api/sync` when connectivity resumes.
- **Acceptance Criteria:**
  - Shopkeeper can add credit while in Airplane Mode.
  - Actions automatically drain to server upon reconnect without user intervention.

### Issue #8: [P1] Automated Evaluation Harness with 300+ Vernacular Utterances
- **Priority:** P1 (High)
- **Milestone:** M2
- **Estimate:** 5 SP
- **Labels:** `models`, `testing`, `ci`
- **Description:** Build `models/tests/evaluate.py` testing 100+ English, 100+ Tamil, and 100+ Hindi utterances. Compute Intent Accuracy, Amount Accuracy, and Customer Match Accuracy.
- **Acceptance Criteria:**
  - Evaluation script runs in CI workflow.
  - Passes threshold check: Intent ≥ 90%, Amount ≥ 90%, Customer ≥ 85%.

### Issue #9: [P2] WhatsApp & SMS Native-Language Payment Reminder Generator
- **Priority:** P2 (Medium)
- **Milestone:** M3
- **Estimate:** 5 SP
- **Labels:** `models`, `notifications`
- **Description:** Design and stub endpoints for generating polite, localized reminder messages in Tamil, Hindi, and English (e.g. "வணக்கம் Ramesh, உங்கள் Murugan கடையில் பாக்கி ₹250 உள்ளது...").
- **Acceptance Criteria:**
  - Generates culturally polite reminders formatted with customer name, amount, and shop name.

### Issue #10: [P2] Wholesale Stock Reorder Suggestions & Invoice OCR
- **Priority:** P2 (Medium)
- **Milestone:** M4
- **Estimate:** 8 SP
- **Labels:** `models`, `computer-vision`
- **Description:** Stub and design endpoints for low-stock reorder suggestions based on purchase history and invoice camera capture OCR.
- **Acceptance Criteria:**
  - Clear OpenAPI contract and stub endpoint returning mock detected items from invoice upload.
