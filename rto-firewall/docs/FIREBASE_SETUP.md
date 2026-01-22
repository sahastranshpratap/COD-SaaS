# Firebase Setup Guide

## For New Developers

### 1. Get Firebase Credentials

Ask project admin for:

- `firebase-service-account.json` (DO NOT commit)
- `ENCRYPTION_KEY`
- `INTERNAL_API_KEY`

### 2. Setup Environment

```bash
# Copy example
cp .env.example .env.local

# Edit .env.local and paste credentials
3. Test Connection
bash
npx ts-node scripts/test-firebase.ts
4. Seed Database (First Time Only)
bash
npx ts-node scripts/seed-db.ts
Database Collections
merchants: Brand owners

stores: Shopify stores

orders: COD orders processed

automation_events: Action queue for n8n

call_logs: Verification call outcomes

See DATABASE_SCHEMA.md for detailed schema.

Common Issues
Error: Permission denied
→ Check Firebase rules allow server-side access
→ Verify service account has Firestore permissions

Error: Invalid credentials
→ Check FIREBASE_SERVICE_ACCOUNT is valid JSON
→ Regenerate service account key if expired

Indexes not working
→ Go to Firebase Console → Firestore → Indexes
→ Create required indexes (see DATABASE_SCHEMA.md)
```
