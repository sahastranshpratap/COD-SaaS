# RTO Firewall 🛡️

> **Stop RTO (Return-to-Origin) before it happens.**
> An intelligent backend system for Indian E-commerce brands to detect high-risk COD orders and automate verification.

## 🚀 What is this?

**RTO Firewall** is a risk assessment engine that sits between your Shopify Store and your operations. When a customer places a Cash-on-Delivery (COD) order, this system:

1.  **Analyzes the Order**: Checks pincode RTO history, phone number validity, and customer behavior.
2.  **Assigns a Risk Score**: Categorizes orders as `LOW`, `MEDIUM`, or `HIGH` risk.
3.  **Decides**: Automatically approves safe orders or flags risky ones for verification.
4.  **Connects**: Emits events for external automation (like n8n) to trigger WhatsApp checks or Voice Calls.

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Language**: TypeScript
- **Database**: Firebase Firestore (NoSQL)
- **Security**: AES-256-GCM Encryption for keys
- **Architecture**: Event-Driven (Webhooks -> Decision Engine -> Events)

## 📂 Documentation

We have detailed documentation to help you understand and contribute to the project:

- [**Contribution Guide**](./docs/CONTRIBUTING.md) - How to set up the project locally and start coding.
- [**System Architecture**](./docs/ARCHITECTURE.md) - How the "Brain" works (Database, Flow, Security).
- [**API Reference**](./docs/API.md) - Details on Webhooks and Endpoints.

## ⚡ Quick Start

1.  **Clone the repo**:

    ```bash
    git clone https://github.com/sahastranshpratap/COD-SaaS.git
    cd COD-SaaS/rto-firewall
    ```

2.  **Install dependencies**:

    ```bash
    npm install
    ```

3.  **Setup Environment**:
    Copy `.env.example` to `.env.local` and add your keys (see Contributing Guide).

4.  **Run Development Server**:
    ```bash
    npm run dev
    ```

## 🤝 Contributing

We welcome contributions! Please read our [Contributing Guide](./docs/CONTRIBUTING.md) to get started.

## 📄 License

Private / Proprietary.
