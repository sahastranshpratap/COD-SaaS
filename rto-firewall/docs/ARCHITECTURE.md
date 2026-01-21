# System Architecture 🏗️

RTO Firewall is designed as a **Decision Engine**, separating "Thinking" (Risk Analysis) from "Doing" (Shopify Actions/Voice Calls).

## High-Level Overview

```mermaid
graph LR
    Shopify[Shopify Store] -- Webhook (Order Create) --> API[RTO Firewall API]
    API -- Read Config --> Firestore[(Firebase Firestore)]
    API -- Write Order --> Firestore
    API -- Emit Event --> Firestore

    Firestore -- Listen (Event) --> n8n[n8n Automation]
    n8n -- Voice Call --> Customer
    n8n -- Cancel/Tag --> Shopify

    Customer -- Callback --> n8n
    n8n -- Update Result --> API
```

## 🗄️ Database Schema (Firestore)

We use a normalized NoSQL structure in Firestore.

### `merchants`

Represents the SaaS customer (Agency/Brand owner).

- `id`: Auto-generated
- `email`: string
- `created_at`: Timestamp

### `stores`

Represents a specific Shopify store instance.

- `id`: Auto-generated
- `merchant_id`: string (Ref: merchants)
- `domain`: string (Unique, e.g., `shop.myshopify.com`)
- `shopify_access_token`: string (**Encrypted**)
- `webhook_secret`: string
- `risk_settings`: Object (Thresholds for Low/Medium/High)

### `orders`

The core entity. Stores the order state and risk decision.

- `id`: `{shopify_order_id}_{store_id}` (Composite Key for Idempotency)
- `shopify_id`: number
- `risk_score`: number (0-100)
- `decision`: `SHIP` | `HOLD` | `DONT_SHIP`
- `status`: `PENDING` | `PROCESSED` | `FINALIZED`

### `automation_events`

**The Output Layer.** The system does not act; it emits these events.

- `type`:
  - `ORDER_SHIP_APPROVED`
  - `ORDER_HIGH_RISK_CANCEL`
  - `ORDER_REQUIRES_VERIFICATION`
- `payload`: JSON (Contains order details required for the action)
- `processed`: boolean (n8n marks this true after handling)

## 🔄 Event-Driven Flow

1.  **Ingestion**: Webhook received from Shopify. Validated via HMAC.
2.  **Persistence**: Order saved to DB immediately (Status: PENDING).
3.  **Risk Analysis**:
    - **Pincode Check**: Matches against High-RTO database.
    - **Phone Check**: Validates structure and fake patterns (e.g., 9999999999).
    - **History Check**: Checks if customer is new or repeat.
4.  **Decision**: A specific `AutomationEvent` is written to Firestore.
5.  **Execution (External)**: n8n listens to the `automation_events` collection and executes the necessary side effect (e.g., Calling Retell AI or cancelling the Shopify order).

## 🔐 Security

- **Encryption**: All sensitive tokens (Shopify Access Tokens) are encrypted at rest using **AES-256-GCM**.
- **Validation**: All incoming webhooks are strictly validated using the Store's specific HMAC secret.
- **Isolation**: All queries are scoped by `store_id` (Multi-tenant design).
