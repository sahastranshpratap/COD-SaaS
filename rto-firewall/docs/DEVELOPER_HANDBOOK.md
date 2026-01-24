# RTO Firewall - Developer Handbook 📘

**Version**: 1.0.0
**Status**: Production Ready (Backend)

## 1. Project Overview

**RTO Firewall** is an intelligent middleware backend designed to reduce Return-to-Origin (RTO) rates for Cash-on-Delivery (COD) orders in India. It intercepts Shopify orders, evaluates risk in real-time, and triggers automated verification actions without manual intervention.

### Core Philosophy

1.  **Decision-Only Architecture**: The backend _decides_ but never _acts_ directly (no Shopify cancellations, no calls). It emits **Events**.
2.  **Zero-Trust Audio**: We do not store raw audio recordings. We process verification outcomes as structured data.
3.  **Event-Driven**: All external side-effects are handled by an automation layer (n8n) listening to database events.

---

## 2. Tech Stack

- **Framework**: Next.js 14 (App Router) - Hosted on Vercel.
- **Language**: TypeScript (Strict Mode).
- **Database**: Firebase Firestore (NoSQL) - Multi-tenant data store.
- **Security**: AES-256-GCM - For encrypting sensitive Store Access Tokens.
- **Verification**: Retell AI (via n8n) - For voice AI calls.

---

## 3. Code Structure 📂

A map of the most important files in the repository.

```
rto-firewall/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── webhooks/
│   │   │   │   ├── orders-create/      # [ENTRY] Shopify Webhook Handler
│   │   │   │   │   └── route.ts
│   │   │   │   └── voice-callback/     # [CALLBACK] n8n Voice Outcome Handler
│   │   │   │       └── route.ts
│   ├── lib/
│   │   ├── firebase.ts                 # Firestore Admin SDK Initialization
│   │   ├── encryption.ts               # AES-256-GCM Utilities
│   │   ├── types.ts                    # [CRITICAL] All TypeScript Interfaces & Enums
│   │   ├── store-service.ts            # Secure Store Lookup & Token Decryption
│   │   ├── risk-engine.ts              # [LOGIC] The Brain (Pincode/Phone/Value checks)
│   │   ├── order-processor.ts          # [LOGIC] Orchestrator (Loads data -> Risk Engine -> Emits Event)
│   │   └── shopify-webhook.ts          # HMAC Verification Utility
├── scripts/
│   ├── seed-db.ts                      # [TOOL] Populates local DB with Test Merchant/Store
│   └── test-webhook.ts                 # [TOOL] Simulates a real Shopify Order Event
└── .env.local                          # Environment Variables (Secrets)
```

---

## 4. System Architecture 🏗️

```mermaid
graph TD
    Shopify[Shopify Store] -- Webhook --> API[RTO Firewall API]
    API -- 1. Lookup Store --> Firestore[(Firestore)]
    API -- 2. Save Order (Pending) --> Firestore
    API -- 3. Calculate Risk --> RiskEngine[Risk Engine]
    RiskEngine -- 4. Save Decision --> Firestore
    RiskEngine -- 5. Emit Event --> Firestore

    subgraph Automation Layer
        Firestore -- Listener --> n8n[n8n Automation]
        n8n -- Confirmed/Denied --> Callback[Voice Callback API]
        n8n -- Cancel Order --> Shopify
        n8n -- Make Call --> Customer[Customer]
    end

    Callback -- Update Order --> Firestore
```

### Data Flow

1.  **Ingest**: Order arrives at `/api/webhooks/orders-create`. Validated via HMAC.
2.  **Persist**: Saved to `orders` collection.
3.  **Assess**: `OrderProcessor` loads `risk_settings` from `stores` and runs `RiskScoringEngine`.
4.  **Emit**: An `AutomationEvent` is written to DB. **Backend job done.**
5.  **Act**: n8n detects the event and performs the action (Call/SMS/Email/Cancel).

---

## 5. Database Schema (Firestore)

We use a normalized schema to handle multi-tenancy.

**`merchants`**

- Agency or Brand Owner account.

**`stores`**

- `domain`: e.g., `shop.myshopify.com`
- `shopify_access_token`: _Encrypted String_
- `webhook_secret`: _String_
- `risk_settings`: `{ highRiskThreshold: 75, ... }`

**`orders`**

- `id`: `shopifyId_storeId` (Composite Key)
- `risk_score`: `0-100`
- `status`: `PENDING` | `PROCESSED` | `FINALIZED`
- `decision`: `SHIP` | `HOLD` | `DONT_SHIP`

**`automation_events`** (The Action Queue)

- `type`: `ORDER_SHIP_APPROVED` | `ORDER_HIGH_RISK_CANCEL` | `ORDER_REQUIRES_VERIFICATION`
- `payload`: JSON data needed for the action.
- `processed`: boolean

---

## 6. API Reference 📡

### Incoming Webhook: `POST /api/webhooks/orders-create`

- **Source**: Shopify
- **Headers**: `x-shopify-hmac-sha256`, `x-shopify-shop-domain`
- **Action**: Validates, saves order, and triggers risk assessment.

### Voice Callback: `POST /api/webhooks/voice-callback`

- **Source**: n8n / Retell
- **Headers**: `x-api-key`
- **Body**:
  ```json
  {
    "orderId": "...",
    "storeId": "...",
    "outcome": "confirmed" | "denied"
  }
  ```
- **Action**: Updates `call_logs` and potentially re-triggers assessment.

---

## 7. Getting Started

### Prerequisites

- Node.js v18+
- Firebase Project (Service Account Key)

### Setup

1.  **Clone**: `git clone ...`
2.  **Install**: `npm install`
3.  **Env**: Create `.env.local`:
    ```env
    FIREBASE_SERVICE_ACCOUNT='{...}'
    ENCRYPTION_KEY=32_byte_hex_string
    INTERNAL_API_KEY=secret
    ```
4.  **Seed**: `npx ts-node scripts/seed-db.ts` (Creates test store)
5.  **Run**: `npm run dev`

### Verification

Run the test script to simulate a Shopify order flow:

```bash
npx ts-node scripts/test-webhook.ts
```

---

## 8. Frontend Integration (Next Steps)

The backend is ready. To build the UI:

1.  Go to `src/app/dashboard/orders`.
2.  Replace `mockOrders` with a specific Firestore listener:
    ```typescript
    import { collection, query, where, onSnapshot } from "firebase/firestore";
    // Listen to 'orders' where store_id == current_user_store
    ```
3.  Display `risk_score` and `decision` in the columns.
