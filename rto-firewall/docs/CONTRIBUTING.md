# Contributing to RTO Firewall

Thank you for your interest in contributing! This guide will help you set up your local development environment and understand our workflow.

## 📋 Prerequisites

Before you start, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://www.npmjs.com/) (usually comes with Node.js)
- [Git](https://git-scm.com/)

## 🛠️ Local Setup

1.  **Clone the Repository**

    ```bash
    git clone https://github.com/sahastranshpratap/COD-SaaS.git
    cd COD-SaaS/rto-firewall
    ```

2.  **Install Dependencies**

    ```bash
    npm install
    ```

3.  **Environment Variables**
    Create a file named `.env.local` in the root directory (`rto-firewall/`).

    You will need the following variables:

    ```env
    # Firebase Admin SDK (Service Account JSON stringified)
    # You can get this from Firebase Console > Project Settings > Service Accounts
    FIREBASE_SERVICE_ACCOUNT='{"type": "service_account", ...}'

    # Encryption Key (32-byte string for AES-256)
    # Generate one using: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    ENCRYPTION_KEY=your_generated_32_byte_hex_key

    # Webhook Secret (for local testing mostly, or specific store fallback)
    SHOPIFY_WEBHOOK_SECRET=test_secret_123

    # Internal API Key (for Voice Ops validation)
    INTERNAL_API_KEY=my_secure_internal_key
    ```

## 🚀 Running the Project

### Development Server

Start the Next.js development server:

```bash
npm run dev
```

The app will be running at `http://localhost:3000`.

### Database Seeding (Local)

To populate your local Firestore (or connected project) with dummy data for testing:

```bash
# Ensure you are in rto-firewall directory
npx ts-node scripts/seed-db.ts
```

This creates a test Merchant and a Store (`test-store.myshopify.com`) with valid risk settings.

### Testing Webhooks

We have a script to simulate a real Shopify Webhook payload locally:

```bash
# Ensure server is running on localhost:3000
npx ts-node scripts/test-webhook.ts
```

If successful, you should see a `200 OK` response and logs in your server terminal indicating the order was processed and an Event was emitted.

## 📂 Project Structure

- `src/app/api`: API Routes (Webhooks)
- `src/lib`: Core logic (Risk Engine, Store Service, Firestore)
- `scripts/`: Helper scripts for testing and seeding

## 🔒 Security Best Practices

- **Never commit secrets**: Check `.gitignore` to ensure `.env` files are ignored.
- **Use Encryption**: Always use the `encrypt()` utility from `src/lib/encryption.ts` when handling Store Access Tokens.

Happy Coding! 🚀
