# System Architecture & Technical Design
## Smart Kirana AI — Voice-First Monorepo Architecture

---

## 1. System Overview & Monorepo Structure

Smart Kirana AI is organized as a clean, unified monorepo divided into three specialized service domains:

```
dukaanbuddy/
├── docs/                 # PRD, OpenAPI, Architecture, ERD, Setup, Deployment, Issues
├── frontend/             # React 18 + Vite + Tailwind CSS PWA (Offline-first, Web Speech)
├── backend/              # Node.js + Express + TypeScript REST API (Prisma, Auth, Sync)
├── models/               # Python (FastAPI) AI Service (Claude NLP, Fuzzy Matching, Eval)
├── docker-compose.yml    # Single-command local dev orchestration
└── README.md             # Project landing page and quickstart
```

```mermaid
graph TB
    subgraph Client ["Client Device (Android / Chrome)"]
        UI["React + Vite PWA (Tailwind UI)"]
        SW["Service Worker & Offline Cache"]
        IDB["IndexedDB / Offline Action Queue"]
        WSA["Speech Adapter (Web Speech API / Cloud STT)"]
        PL["parseLocal (Regex Fallback Parser)"]
    end

    subgraph Backend ["Backend Gateway (Node.js + Express + TypeScript)"]
        Auth["Auth Controller (Phone + OTP, JWT)"]
        RateLimit["Rate Limiter (Per-IP & Per-Shop)"]
        ZodVal["Zod Input Validation Middleware"]
        LedgerCtrl["Ledger & Transaction Controller"]
        SyncCtrl["Offline Sync Controller"]
        AuditSvc["Audit Logger (Transcripts Masked)"]
        Prisma["Prisma ORM (Client Connection Pool)"]
    end

    subgraph Database ["Persistence Layer"]
        PG[(PostgreSQL 16 Database)]
    end

    subgraph Models ["AI Models Service (Python FastAPI)"]
        FastAPIApp["FastAPI Endpoint (/api/parse)"]
        PromptGuard["Prompt Injection Defense & Schema Guard"]
        ClaudeClient["Anthropic Claude 3.5 Haiku (JSON Mode)"]
        FuzzyRes["Cross-Script Fuzzy Resolver (Phonetic + Levenshtein)"]
        EvalSuite["Automated Accuracy Evaluation Engine"]
    end

    UI --> WSA
    UI --> SW
    UI <--> IDB
    UI -. Offline Fallback .-> PL

    UI -- HTTPS REST + JWT --> RateLimit
    RateLimit --> ZodVal
    ZodVal --> Auth
    ZodVal --> LedgerCtrl
    ZodVal --> SyncCtrl

    LedgerCtrl --> Prisma
    SyncCtrl --> Prisma
    Auth --> Prisma
    AuditSvc --> Prisma
    Prisma --> PG

    ZodVal -- Internal HTTP (X-Service-API-Key) --> FastAPIApp
    FastAPIApp --> PromptGuard
    PromptGuard --> ClaudeClient
    PromptGuard --> FuzzyRes
```

---

## 2. Technology Stack & Architectural Justification

### 2.1 Backend Service: Node.js + Express + TypeScript
We evaluated **Node.js + Express + TypeScript** versus Python FastAPI for the main application backend. We chose **Node.js + Express + TypeScript** for `/backend` while maintaining Python for `/models`:

1. **Optimized for High-Concurrency I/O & Mobile Sync:** The backend primarily orchestrates network calls, validates tokens, queues offline transaction syncs, and reads/writes to PostgreSQL. Node.js non-blocking event-driven runtime delivers superior throughput under thousands of concurrent lightweight I/O requests from mobile devices.
2. **End-to-End TypeScript Type Safety:** Data schemas written with Zod and TypeScript interfaces on the backend easily share contract alignment with the frontend React application.
3. **Prisma ORM Migration Rigor:** Prisma provides auto-generated type-safe queries, migration history, and connection management for multi-tenant relational data models.
4. **Clean Decoupling of Web vs. Machine Learning:** Isolating LLM parsing, NLP tokenization, and vector evaluations in a separate Python FastAPI container (`/models`) prevents expensive Python AI CPU workloads from blocking API gateway request handling.

### 2.2 Models Service: Python + FastAPI
- **Python Ecosystem:** Industry standard for NLP libraries (e.g., phonetic distance, fuzzy string algorithms, Levenshtein, Claude Anthropic SDK).
- **FastAPI:** High-performance asynchronous ASGI framework with automated OpenAPI docs and strict Pydantic validation.
- **Anthropic Claude 3.5 Haiku:** Fast, cost-efficient model (~$0.25/M tokens) returning strict JSON representations of vernacular mixed-language utterances.

### 2.3 Frontend Client: React + Vite + Tailwind CSS PWA
- **Sub-Second Boot:** Vite bundler produces minimal tree-shaken JS payloads (<180 KB gzip).
- **High-Contrast Design System:** Custom Tailwind palette tuned for pure black (`#000000`) on white (`#ffffff`) with tactile 2px borders, adhering to WCAG 2.1 AAA contrast for bright sunlight visibility.
- **Pluggable Speech Adapter:** Decoupled `SpeechAdapter` interface allows immediate use of the browser's built-in `webkitSpeechRecognition` with zero external cost, with zero-friction upgrade to cloud providers (Google, Azure, Sarvam AI, Bhashini).
- **Zero-Drop Offline Queue:** Failed requests automatically fall back to browser storage and background sync.

---

## 3. Core Sequence Diagrams

### 3.1 End-to-End Voice Flow ("Ramesh ku 250 kadan pannunga")

```mermaid
sequenceDiagram
    autonumber
    actor User as Shopkeeper
    participant UI as Frontend PWA
    participant BE as Backend Gateway
    participant AI as Models Service (FastAPI)
    participant Claude as Anthropic Claude Haiku
    participant DB as PostgreSQL

    User->>UI: Speaks "Ramesh ku 250 kadan pannunga"
    UI->>UI: WebSpeech converts speech to text
    UI->>BE: POST /api/parse {transcript, language: "ta", customers: ["Ramesh", ...]}
    BE->>AI: Internal POST /parse (with X-Service-API-Key)
    AI->>Claude: Formulate Prompt with Tanglish Few-Shot + JSON schema
    Claude-->>AI: {intent: "add_credit", customer: "Ramesh", amount: 250}
    AI->>AI: Fuzzy Customer Match against ["Ramesh", "Suresh", "Lakshmi"]
    AI-->>BE: {intent: "add_credit", customer: "Ramesh", amount: 250, confidence: 0.98}
    BE-->>UI: Proposed Intent & Entities

    Note over UI,User: Critical Safety Gate: User MUST confirm
    UI->>User: Audio & Visual Prompt: "Ramesh கணக்கில் ₹250 கடன். சேமிக்கட்டுமா?"
    User->>UI: Speaks "ஆம்" (Yes) or clicks "Yes"
    UI->>BE: POST /api/transactions (Idempotency-Key: uuid, confirmed: true)
    BE->>DB: Atomic Tx: Insert Transaction + Update Customer Balance (+25000 paise)
    DB-->>BE: New Balance: 75000 paise (₹750.00)
    BE-->>UI: 201 Created {newBalance: 750}
    UI->>User: Spoken Confirmation: "சேமித்துவிட்டேன். Ramesh பாக்கி ₹750."
    UI->>UI: Live Dashboard Card updates
```

---

### 3.2 Offline Sync Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Shopkeeper
    participant UI as Frontend PWA
    participant SW as Service Worker / Queue
    participant BE as Backend /sync
    participant DB as PostgreSQL

    Note over UI: Network drops (Offline)
    User->>UI: Speaks "Suresh paid 100"
    UI->>UI: Server unreachable -> Call local parseLocal(transcript)
    UI->>User: Spoken Prompt: "₹100 payment received from Suresh. Save it?"
    User->>UI: Spoken "Yes"
    UI->>SW: Enqueue {idempotencyKey, type: "ADD_TRANSACTION", payload} in IndexedDB
    UI->>UI: Optimistically update local dashboard

    Note over UI: Internet connection restores
    SW->>BE: POST /api/sync {lastSyncTimestamp, actions: [...]}
    BE->>DB: Validate customer ownership & process actions idempotently
    DB-->>BE: Updated server state
    BE-->>SW: {success: true, processedKeys: [...], serverTimestamp}
    SW->>UI: Reconcile client cache with cloud state
```

---

## 4. Security & Privacy Architecture

1. **Zero Secret Leakage in Client Bundles:** Only public configuration like `VITE_API_BASE_URL` is compiled into the client. The Anthropic API key resides exclusively inside the private `/models` container.
2. **Backend-to-Models Mutual Secret:** The backend and models service authenticate via an internal `X-Service-API-Key` header. Direct internet access to the models service port is closed.
3. **Prompt Injection Armor:** User input (`transcript`, customer names) is strictly treated as untrusted data within user prompt blocks. The Claude prompt instructs the model to return typed JSON only and forbids instruction overrides.
4. **Data Minimization (DPDP Compliance):**
   - Transcripts are scrubbed from default production logs.
   - PII (customer names, phone numbers) is accessible only to the authenticated shop owner.
   - Soft-delete mechanisms allow permanent customer erasure upon request.
5. **Financial Guardrails:**
   - Transactions require `confirmed: true`.
   - Idempotency keys (`UUIDv4`) prevent duplicate debit/credit on network retransmits.
   - Upper amount cap enforced server-side: ₹1,00,000 (10,000,000 paise) per transaction.
