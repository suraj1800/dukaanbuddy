# Entity Relationship Diagram (ERD) & Database Schema
## Smart Kirana AI — Multi-Tenant PostgreSQL Schema

---

## 1. Mermaid Entity-Relationship Diagram

```mermaid
erDiagram
    SHOPS ||--o{ USERS : "employs"
    SHOPS ||--o{ CUSTOMERS : "manages"
    SHOPS ||--o{ TRANSACTIONS : "records"
    SHOPS ||--o{ PURCHASE_ITEMS : "stocks"
    SHOPS ||--o{ PARSE_LOGS : "invokes"
    SHOPS ||--o{ AUDIT_LOGS : "tracks"

    CUSTOMERS ||--o{ CUSTOMER_ALIASES : "has"
    CUSTOMERS ||--o{ TRANSACTIONS : "involves"

    SHOPS {
        uuid id PK
        string name
        string owner_phone UK
        string default_language
        string address
        timestamp created_at
        timestamp updated_at
    }

    USERS {
        uuid id PK
        uuid shop_id FK
        string phone UK
        string name
        string role "OWNER | ASSISTANT"
        timestamp last_login_at
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMERS {
        uuid id PK
        uuid shop_id FK
        string name
        string phone
        bigint balance_paise "Integer paise (e.g. 50000 = ₹500.00)"
        boolean is_deleted "Soft delete flag"
        timestamp deleted_at
        timestamp created_at
        timestamp updated_at
    }

    CUSTOMER_ALIASES {
        uuid id PK
        uuid customer_id FK
        string alias "e.g. ரமேஷ், रमेश"
        string language "en | ta | hi"
        timestamp created_at
    }

    TRANSACTIONS {
        uuid id PK
        uuid shop_id FK
        uuid customer_id FK
        uuid user_id FK
        string type "credit | payment | clear"
        bigint amount_paise "Integer paise (strictly positive)"
        bigint previous_balance_paise
        bigint new_balance_paise
        string source "voice | typed | sync"
        string raw_transcript "Transient transcript (optional)"
        boolean confirmed "MUST be true to write"
        string idempotency_key UK
        boolean is_deleted "Soft delete flag"
        timestamp deleted_at
        timestamp created_at
    }

    PURCHASE_ITEMS {
        uuid id PK
        uuid shop_id FK
        string item_name
        integer quantity
        string unit "kg | liter | packets"
        boolean checked "Purchased flag"
        timestamp created_at
        timestamp updated_at
    }

    PARSE_LOGS {
        uuid id PK
        uuid shop_id FK
        string language
        string parser_type "claude_haiku | regex_fallback"
        float confidence
        string detected_intent
        boolean clarification_needed
        integer latency_ms
        timestamp created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid shop_id FK
        uuid user_id FK
        string action "TRANSACTION_CREATED | CUSTOMER_DELETED | BALANCE_CLEARED"
        string entity_type
        uuid entity_id
        jsonb metadata
        string ip_address
        timestamp created_at
    }
```

---

## 2. Table Specifications & Rules

### 2.1 Currency Rule: Integer Paise
- **Rule:** Floating-point representations (`float`, `double`) are strictly prohibited for monetary values.
- **Implementation:** All amounts are stored as 64-bit BigInts representing **Indian Paise** (1 Rupee = 100 Paise).
  - ₹250.00 is stored as `25000`.
  - ₹0.50 is stored as `50`.
- **Conversion:**
  $$\text{Rupees} = \frac{\text{Paise}}{100.0}$$
  $$\text{Paise} = \text{round}(\text{Rupees} \times 100)$$

### 2.2 Soft Deletes
- Both `CUSTOMERS` and `TRANSACTIONS` tables incorporate `is_deleted` and `deleted_at` fields.
- Queries for balances and customer lookups automatically filter `WHERE is_deleted = false`.
- Soft-deletion preserves immutable financial audit records required by commercial tax and bookkeeping practices.

### 2.3 Idempotency Key Constraint
- Every transaction write requires an `idempotency_key` unique index (`UNIQUE (shop_id, idempotency_key)`).
- If network flakiness causes the client to retransmit a `POST /transactions` or `POST /sync`, the second request returns the existing transaction without executing double balance deductions.
