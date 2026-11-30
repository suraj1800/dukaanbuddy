# Smart Kirana AI — OpenAPI 3.0 API Specification

This document defines the complete REST API contract for the Smart Kirana AI Backend (`/backend`), including internal proxy communication to the Models Service (`/models`).

---

## OpenAPI 3.0.3 Specification (YAML)

```yaml
openapi: 3.0.3
info:
  title: Smart Kirana AI Backend API
  description: |
    Voice-first digital ledger (khata) API for small kirana stores in India.
    Supports English, Tamil, and Hindi intent parsing, offline synchronization,
    strict confirmation guards, and financial transactions recorded in integer paise.
  version: 1.0.0
  contact:
    name: DukaanBuddy Engineering Team
    url: https://github.com/suraj1800/dukaanbuddy

servers:
  - url: http://localhost:4000/api
    description: Local Development Server
  - url: https://api.dukaanbuddy.in/api
    description: Production Server (HTTPS enforced)

tags:
  - name: Health
    description: Service health and readiness probes
  - name: Auth
    description: Mobile phone + OTP login and JWT token management
  - name: Parse
    description: Spoken utterance intent and entity parsing proxy
  - name: Customers
    description: Customer management and balances
  - name: Transactions
    description: Ledger debit/credit entries with mandatory confirmation
  - name: Purchase List
    description: Wholesale reorder and shopping list
  - name: Summary
    description: Daily business summaries
  - name: Sync
    description: Offline-first bulk synchronization

components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
      description: Enter standard JWT access token obtained from /auth/otp/verify
    ServiceApiKey:
      type: apiKey
      in: header
      name: X-Service-API-Key
      description: Internal secret key used for Backend-to-Models service communication

  parameters:
    IdempotencyKey:
      name: Idempotency-Key
      in: header
      required: true
      schema:
        type: string
        format: uuid
        example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
      description: Unique client-generated UUID to guarantee once-only transaction processing

  schemas:
    ErrorResponse:
      type: object
      required:
        - success
        - error
      properties:
        success:
          type: boolean
          example: false
        error:
          type: object
          required:
            - code
            - message
          properties:
            code:
              type: string
              example: "VALIDATION_ERROR"
            message:
              type: string
              example: "Invalid phone number format."
            details:
              type: array
              items:
                type: string

    Customer:
      type: object
      required:
        - id
        - shopId
        - name
        - balancePaise
        - aliases
      properties:
        id:
          type: string
          format: uuid
          example: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11"
        shopId:
          type: string
          format: uuid
        name:
          type: string
          example: "Ramesh"
        phone:
          type: string
          nullable: true
          example: "+919876543210"
        balancePaise:
          type: integer
          description: Total balance in integer paise (e.g. ₹500.00 = 50000 paise)
          example: 50000
        balanceRupees:
          type: number
          example: 500.00
        aliases:
          type: array
          items:
            type: string
          example: ["ரமேஷ்", "रमेश", "Ramesh Kumar"]
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time

    Transaction:
      type: object
      required:
        - id
        - shopId
        - customerId
        - type
        - amountPaise
        - source
        - confirmed
      properties:
        id:
          type: string
          format: uuid
        shopId:
          type: string
          format: uuid
        customerId:
          type: string
          format: uuid
        customerName:
          type: string
          example: "Ramesh"
        type:
          type: string
          enum: [credit, payment]
          example: "credit"
        amountPaise:
          type: integer
          example: 25000
        amountRupees:
          type: number
          example: 250.00
        source:
          type: string
          enum: [voice, typed, sync]
          example: "voice"
        rawTranscript:
          type: string
          nullable: true
          example: "Ramesh ku 250 kadan pannunga"
        confirmed:
          type: boolean
          example: true
        idempotencyKey:
          type: string
          example: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
        createdAt:
          type: string
          format: date-time

paths:
  /health:
    get:
      tags: [Health]
      summary: Service Health Check
      responses:
        '200':
          description: Service is healthy
          content:
            application/json:
              example:
                status: "healthy"
                service: "dukaanbuddy-backend"
                uptimeSeconds: 3600
                timestamp: "2026-11-30T10:00:00Z"

  /auth/otp/request:
    post:
      tags: [Auth]
      summary: Request SMS OTP for Shop Login
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [phone]
              properties:
                phone:
                  type: string
                  pattern: '^\+91[6-9]\d{9}$'
                  example: "+919876543210"
      responses:
        '200':
          description: OTP dispatched
          content:
            application/json:
              example:
                success: true
                message: "OTP sent successfully"
                expiresInSeconds: 300
                debugOtp: "123456" # Returned only in development mode

  /auth/otp/verify:
    post:
      tags: [Auth]
      summary: Verify OTP and issue JWT access + refresh tokens
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [phone, otp]
              properties:
                phone:
                  type: string
                  example: "+919876543210"
                otp:
                  type: string
                  example: "123456"
      responses:
        '200':
          description: Successfully authenticated
          content:
            application/json:
              example:
                success: true
                accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                refreshToken: "dGhpcy1pcy1hLXJlZnJlc2gtdG9rZW4..."
                expiresIn: 3600
                shop:
                  id: "f47ac10b-58cc-4372-a567-0e02b2c3d479"
                  name: "Murugan Maligai Kadai"
                  ownerPhone: "+919876543210"
                  language: "ta"

  /parse:
    post:
      tags: [Parse]
      security:
        - BearerAuth: []
      summary: Parse voice transcript or typed text into intent and entities
      description: |
        Proxies request to Python models service with internal authentication.
        Falls back to rule-based heuristics if models service is unreachable.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [transcript, language]
              properties:
                transcript:
                  type: string
                  example: "Ramesh ku 250 kadan pannunga"
                language:
                  type: string
                  enum: [en, ta, hi]
                  example: "ta"
                customers:
                  type: array
                  items:
                    type: string
                  example: ["Ramesh", "Suresh", "Lakshmi"]
      responses:
        '200':
          description: Extracted intent and slot data
          content:
            application/json:
              example:
                intent: "add_credit"
                customer: "Ramesh"
                amount: 250
                amountPaise: 25000
                items: []
                confidence: 0.98
                needs_clarification: false
                clarification_question: null

  /customers:
    get:
      tags: [Customers]
      security:
        - BearerAuth: []
      summary: List all active customers for the shop
      responses:
        '200':
          description: List of customers with balances
          content:
            application/json:
              example:
                success: true
                customers:
                  - id: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11"
                    name: "Ramesh"
                    balancePaise: 50000
                    balanceRupees: 500
                    aliases: ["ரமேஷ்", "रमेश"]
                  - id: "b1ffcd88-8d1a-4fe9-aa7e-7cc8ae491b22"
                    name: "Suresh"
                    balancePaise: 120000
                    balanceRupees: 1200
                    aliases: ["சுரேஷ்", "सुरेश"]
                totalPendingPaise: 170000
                totalPendingRupees: 1700
    post:
      tags: [Customers]
      security:
        - BearerAuth: []
      summary: Create a new customer
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [name]
              properties:
                name:
                  type: string
                  example: "Anand"
                phone:
                  type: string
                  example: "+919812345678"
                aliases:
                  type: array
                  items:
                    type: string
                  example: ["ஆனந்த்", "आनंद"]
      responses:
        '201':
          description: Customer created
    patch:
      tags: [Customers]
      security:
        - BearerAuth: []
      summary: Update customer details or aliases
      parameters:
        - name: id
          in: query
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                name:
                  type: string
                phone:
                  type: string
                aliases:
                  type: array
                  items:
                    type: string
      responses:
        '200':
          description: Customer updated
    delete:
      tags: [Customers]
      security:
        - BearerAuth: []
      summary: Soft-delete a customer
      parameters:
        - name: id
          in: query
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Customer deleted successfully

  /customers/{id}/balance:
    get:
      tags: [Customers]
      security:
        - BearerAuth: []
      summary: Get real-time balance for a customer
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        '200':
          description: Customer balance details
          content:
            application/json:
              example:
                success: true
                customerId: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11"
                customerName: "Ramesh"
                balancePaise: 50000
                balanceRupees: 500.00
                lastTransactionDate: "2026-11-28T14:32:00Z"

  /transactions:
    post:
      tags: [Transactions]
      security:
        - BearerAuth: []
      summary: Record an udhaar credit or payment transaction
      description: |
        Financial write operation. STRICTLY requires confirmed=true.
        Requires Idempotency-Key header to prevent duplicate debit/credit.
      parameters:
        - $ref: '#/components/parameters/IdempotencyKey'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - customerName
                - type
                - amount
                - confirmed
              properties:
                customerName:
                  type: string
                  example: "Ramesh"
                type:
                  type: string
                  enum: [credit, payment, clear]
                  example: "credit"
                amount:
                  type: number
                  description: Amount in Rupees (e.g. 250)
                  example: 250
                amountPaise:
                  type: integer
                  description: Amount in Paise (e.g. 25000)
                  example: 25000
                confirmed:
                  type: boolean
                  enum: [true]
                  description: Must be explicitly true. Rejects if false.
                  example: true
                source:
                  type: string
                  enum: [voice, typed, sync]
                  default: voice
                  example: "voice"
                rawTranscript:
                  type: string
                  example: "Ramesh ku 250 kadan pannunga"
      responses:
        '201':
          description: Transaction recorded and balance updated
          content:
            application/json:
              example:
                success: true
                transaction:
                  id: "e2c34a98-8921-4f90-8e12-32456789abcd"
                  customerId: "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11"
                  customerName: "Ramesh"
                  type: "credit"
                  amountPaise: 25000
                  amountRupees: 250.00
                  newBalancePaise: 75000
                  newBalanceRupees: 750.00
                  createdAt: "2026-11-30T10:15:30Z"
        '400':
          description: Confirmation missing or amount invalid
          content:
            application/json:
              example:
                success: false
                error:
                  code: "CONFIRMATION_REQUIRED"
                  message: "Money actions are NEVER saved without confirmed=true"

  /purchase-list:
    get:
      tags: [Purchase List]
      security:
        - BearerAuth: []
      summary: Get the wholesale reorder list
      responses:
        '200':
          description: List of items
          content:
            application/json:
              example:
                success: true
                items:
                  - id: "1"
                    name: "Rice (25kg bag)"
                    checked: false
                  - id: "2"
                    name: "Sugar (50kg)"
                    checked: false
    post:
      tags: [Purchase List]
      security:
        - BearerAuth: []
      summary: Add one or more items to the purchase list
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: string
                  example: ["Rice", "Sugar", "Dal"]
      responses:
        '201':
          description: Items added successfully
    delete:
      tags: [Purchase List]
      security:
        - BearerAuth: []
      summary: Remove an item or clear purchase list
      parameters:
        - name: id
          in: query
          required: false
          description: If omitted, clears entire list
          schema:
            type: string
      responses:
        '200':
          description: Item removed

  /summary/daily:
    get:
      tags: [Summary]
      security:
        - BearerAuth: []
      summary: Get daily closing khata summary
      responses:
        '200':
          description: Aggregated metrics for today
          content:
            application/json:
              example:
                success: true
                date: "2026-11-30"
                creditCount: 8
                creditTotalPaise: 285000
                creditTotalRupees: 2850
                paymentCount: 5
                paymentTotalPaise: 190000
                paymentTotalRupees: 1900
                netChangePaise: 95000
                netChangeRupees: 950
                totalStoreOutstandingPaise: 1845000
                totalStoreOutstandingRupees: 18450
                purchaseListCount: 4

  /sync:
    post:
      tags: [Sync]
      security:
        - BearerAuth: []
      summary: Offline bulk synchronization
      description: |
        Accepts queued offline actions (transactions, customers, purchase items)
        and returns the latest server state since lastSyncTimestamp.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required: [lastSyncTimestamp, actions]
              properties:
                lastSyncTimestamp:
                  type: integer
                  description: Epoch millisecond of last successful sync
                  example: 1732958400000
                actions:
                  type: array
                  items:
                    type: object
                    required: [idempotencyKey, type, payload]
                    properties:
                      idempotencyKey:
                        type: string
                      type:
                        type: string
                        enum: [ADD_TRANSACTION, ADD_CUSTOMER, ADD_PURCHASE_ITEM]
                      payload:
                        type: object
      responses:
        '200':
          description: Sync results with processed IDs and fresh state
          content:
            application/json:
              example:
                success: true
                processedKeys:
                  - "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
                serverTimestamp: 1732962000000
                customers: []
                transactions: []
                purchaseItems: []
```

---

## Example JSON Payloads

### 1. `POST /api/parse`
**Request:**
```json
{
  "transcript": "Ramesh ku 250 kadan pannunga",
  "language": "ta",
  "customers": ["Ramesh", "Suresh", "Lakshmi"]
}
```
**Response:**
```json
{
  "intent": "add_credit",
  "customer": "Ramesh",
  "amount": 250,
  "amountPaise": 25000,
  "items": [],
  "confidence": 0.98,
  "needs_clarification": false,
  "clarification_question": null
}
```

### 2. `POST /api/transactions` (Commit Credit)
**Header:** `Idempotency-Key: a1b2c3d4-e5f6-7890-abcd-ef1234567890`  
**Request:**
```json
{
  "customerName": "Ramesh",
  "type": "credit",
  "amount": 250,
  "amountPaise": 25000,
  "confirmed": true,
  "source": "voice",
  "rawTranscript": "Ramesh ku 250 kadan pannunga"
}
```
**Response (201 Created):**
```json
{
  "success": true,
  "transaction": {
    "id": "e2c34a98-8921-4f90-8e12-32456789abcd",
    "customerId": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
    "customerName": "Ramesh",
    "type": "credit",
    "amountPaise": 25000,
    "amountRupees": 250.0,
    "newBalancePaise": 75000,
    "newBalanceRupees": 750.0,
    "createdAt": "2026-11-30T10:15:30.000Z"
  }
}
```

### 3. Rejection When `confirmed=false`
**Request:**
```json
{
  "customerName": "Ramesh",
  "type": "credit",
  "amount": 250,
  "confirmed": false
}
```
**Response (400 Bad Request):**
```json
{
  "success": false,
  "error": {
    "code": "CONFIRMATION_REQUIRED",
    "message": "Financial actions require explicit confirmed=true."
  }
}
```
