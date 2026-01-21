# API Reference 📡

## Webhooks (Incoming)

### 1. Order Creation

**Endpoint**: `POST /api/webhooks/orders-create`

Receives `orders/create` webhook payload from Shopify.

**Headers**:

- `x-shopify-topic`: `orders/create`
- `x-shopify-shop-domain`: `your-shop.myshopify.com`
- `x-shopify-hmac-sha256`: `(Signature)`

**Behavior**:

- **200 OK**: Order accepted and queued.
- **401 Unauthorized**: Invalid HMAC signature or unknown store.

---

### 2. Voice Callback (Internal/n8n)

**Endpoint**: `POST /api/webhooks/voice-callback`

Receives updates from the automation layer (n8n) regarding voice call outcomes.

**Headers**:

- `x-api-key`: `(Internal API Key)`

**Payload**:

```json
{
  "orderId": "12345_store_abc",
  "storeId": "store_abc",
  "status": "completed",
  "outcome": "confirmed", // or "denied", "suspicious"
  "duration": 45,
  "recordingUrl": "https://..."
}
```

**Behavior**:

- Logs the call in `call_logs`.
- Triggers re-evaluation of the order risk score if the order is not yet finalized.
