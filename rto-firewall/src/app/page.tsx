"use client";

import { useState } from "react";

export default function Home() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      question: "How fast does the AI verify orders?",
      answer: "Our AI Risk Engine processes orders within 30 seconds of receiving them. For voice verification, calls are placed immediately and typically completed within 2 minutes."
    },
    {
      question: "What if the customer doesn't answer the call?",
      answer: "Unanswered calls automatically increase the risk score. We attempt up to 3 calls. Orders with no response are flagged for manual review or auto-cancelled based on your threshold settings."
    },
    {
      question: "Which languages does the voice AI support?",
      answer: "Currently we support Hindi and English with native Indian accents. Regional languages like Tamil, Telugu, Marathi, and Bengali are coming soon."
    },
    {
      question: "How accurate is the RTO risk prediction?",
      answer: "Our AI achieves 85%+ accuracy by analyzing 20+ signals including pincode history, order patterns, phone verification, and call responses. Accuracy improves with your store's data."
    },
    {
      question: "How do I connect my Shopify store?",
      answer: "Simple 2-minute setup: Create a Custom App in Shopify, generate API credentials, and paste them in RTO Firewall dashboard. We handle the rest automatically."
    }
  ];

  return (
    <>
      {/* Navigation */}
      <nav className="nav">
        <div className="container nav-content">
          <div className="logo">
            <div className="logo-icon">🛡️</div>
            <span>RTO <span className="highlight">Firewall</span></span>
          </div>
          <ul className="nav-links">
            <li><a href="#how-it-works">How It Works</a></li>
            <li><a href="#benefits">Benefits</a></li>
            <li><a href="#faq">FAQ</a></li>
            <li><a href="#cta" className="btn btn-primary">Calculate My RTO Loss</a></li>
          </ul>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <div className="container hero-content">
          <div className="hero-text fade-in-up">
            <div className="badge">
              <span>🇮🇳</span>
              <span>Built for Indian D2C Brands</span>
            </div>
            <h1>
              Stop Shipping <span className="gradient-text">Fake COD Orders.</span>
            </h1>
            <p>
              We block high-risk COD orders before dispatch and recover 20–40% of your monthly RTO losses automatically.
            </p>
            <div className="hero-cta">
              <a href="#cta" className="btn btn-primary btn-large">
                Calculate My RTO Loss →
              </a>
              <a href="#how-it-works" className="btn btn-secondary btn-large">
                See How It Works
              </a>
            </div>
            <div className="hero-stats">
              <div className="stat">
                <div className="stat-value">20-40%</div>
                <div className="stat-label">RTO Reduction</div>
              </div>
              <div className="stat">
                <div className="stat-value">30 sec</div>
                <div className="stat-label">Order Verification</div>
              </div>
              <div className="stat">
                <div className="stat-value">₹2L+</div>
                <div className="stat-label">Monthly Savings</div>
              </div>
            </div>
          </div>
          <div className="hero-visual fade-in-up" style={{ animationDelay: "0.2s" }}>
            <div className="dashboard-preview animate-float">
              <div className="dashboard-header">
                <div className="dashboard-dot red"></div>
                <div className="dashboard-dot yellow"></div>
                <div className="dashboard-dot green"></div>
              </div>
              <div className="dashboard-body">
                <div className="dashboard-metric">
                  <span className="metric-label">💰 Money Saved Today</span>
                  <span className="metric-value">₹47,250</span>
                </div>
                <div className="dashboard-metric">
                  <span className="metric-label">🛡️ Fake Orders Blocked</span>
                  <span className="metric-value">23</span>
                </div>
                <div className="dashboard-metric">
                  <span className="metric-label">✅ Confirmed Orders</span>
                  <span className="metric-value">156</span>
                </div>
                <div className="dashboard-metric">
                  <span className="metric-label">⚠️ Flagged for Review</span>
                  <span className="metric-value warning">8</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pain Points Section */}
      <section className="pain-section">
        <div className="container">
          <div className="section-header">
            <h2>The RTO Problem is <span className="highlight">Bleeding Your Revenue</span></h2>
            <p>Indian COD businesses lose crores every year to fake orders and returns. Here's what's happening to your profits:</p>
          </div>
          <div className="pain-grid">
            <div className="pain-card">
              <div className="pain-icon">💸</div>
              <h3>Fake COD Orders</h3>
              <p>Fraudsters place orders with no intent to receive. You pay for shipping, packaging, and lose inventory.</p>
              <div className="pain-stat">10-35% loss</div>
            </div>
            <div className="pain-card">
              <div className="pain-icon">📦</div>
              <h3>Courier Penalties</h3>
              <p>RTOs attract reverse logistics fees, re-stocking charges, and damaged product write-offs.</p>
              <div className="pain-stat">₹150-500/order</div>
            </div>
            <div className="pain-card">
              <div className="pain-icon">⏰</div>
              <h3>Cash Flow Blocked</h3>
              <p>Your money is stuck for 7-14 days per RTO order. That's capital you can't reinvest.</p>
              <div className="pain-stat">7-14 days</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works">
        <div className="container">
          <div className="section-header">
            <h2>How <span className="gradient-text">RTO Firewall</span> Works</h2>
            <p>Three simple steps to eliminate fake COD orders from your Shopify store</p>
          </div>
          <div className="steps-grid">
            <div className="step-card card">
              <div className="step-number">1</div>
              <h3>Connect Shopify</h3>
              <p>Create a Custom App, paste your API key. Takes 2 minutes. We automatically receive all new COD orders.</p>
              <span className="step-arrow">→</span>
            </div>
            <div className="step-card card">
              <div className="step-number">2</div>
              <h3>AI Risk Engine Verifies</h3>
              <p>Voice confirmation + 20+ fraud signals analyzed. Pincode history, order patterns, phone verification - all in 30 seconds.</p>
              <span className="step-arrow">→</span>
            </div>
            <div className="step-card card">
              <div className="step-number">3</div>
              <h3>Auto Decision</h3>
              <p>High-risk orders auto-cancelled. Medium-risk flagged. Confirmed orders ship with confidence. You get notified.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="pain-section">
        <div className="container">
          <div className="section-header">
            <h2>Why D2C Brands <span className="highlight">Love RTO Firewall</span></h2>
            <p>Built specifically for Indian ecommerce. Every feature designed to save you money.</p>
          </div>
          <div className="benefits-grid">
            <div className="benefit-card card">
              <div className="benefit-icon">💰</div>
              <div className="benefit-content">
                <h3>Save ₹500-₹2000 Per Fake Order</h3>
                <p>Every blocked fake order saves shipping, packaging, courier penalties, and product damage costs.</p>
              </div>
            </div>
            <div className="benefit-card card">
              <div className="benefit-icon">🤖</div>
              <div className="benefit-content">
                <h3>Fully Automated</h3>
                <p>No manual calling. No spreadsheets. AI handles verification 24/7 while you focus on growth.</p>
              </div>
            </div>
            <div className="benefit-card card">
              <div className="benefit-icon">📞</div>
              <div className="benefit-content">
                <h3>Hindi/English Voice AI</h3>
                <p>Native Indian accent voice calls. Customers think they're talking to your team, not a robot.</p>
              </div>
            </div>
            <div className="benefit-card card">
              <div className="benefit-icon">⚡</div>
              <div className="benefit-content">
                <h3>30-Second Verification</h3>
                <p>Orders verified before you even see them. No delays in shipping legitimate orders.</p>
              </div>
            </div>
            <div className="benefit-card card">
              <div className="benefit-icon">📊</div>
              <div className="benefit-content">
                <h3>ROI Dashboard</h3>
                <p>See exactly how much money you're saving daily. Track blocked orders, confirmations, and RTO reduction.</p>
              </div>
            </div>
            <div className="benefit-card card">
              <div className="benefit-icon">🎯</div>
              <div className="benefit-content">
                <h3>Pincode Intelligence</h3>
                <p>Risk database of 19,000+ pincodes. We know which areas have high RTO rates before you ship.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="proof-section">
        <div className="container">
          <div className="section-header">
            <h2>Trusted by <span className="gradient-text">Growing D2C Brands</span></h2>
          </div>
          <div className="proof-stats">
            <div className="proof-stat">
              <div className="proof-stat-value">₹15L+</div>
              <div className="proof-stat-label">RTO Losses Prevented</div>
            </div>
            <div className="proof-stat">
              <div className="proof-stat-value">10K+</div>
              <div className="proof-stat-label">Fake Orders Blocked</div>
            </div>
            <div className="proof-stat">
              <div className="proof-stat-value">50+</div>
              <div className="proof-stat-label">Stores Protected</div>
            </div>
            <div className="proof-stat">
              <div className="proof-stat-value">85%</div>
              <div className="proof-stat-label">Fraud Detection Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq">
        <div className="container">
          <div className="section-header">
            <h2>Frequently Asked <span className="highlight">Questions</span></h2>
          </div>
          <div className="faq-list">
            {faqs.map((faq, index) => (
              <div key={index} className="faq-item">
                <button 
                  className="faq-question"
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                >
                  <span>{faq.question}</span>
                  <span>{openFaq === index ? "−" : "+"}</span>
                </button>
                {openFaq === index && (
                  <div className="faq-answer">{faq.answer}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section id="cta" className="cta-section">
        <div className="container">
          <h2>See How Much You're <span className="gradient-text">Losing</span></h2>
          <p>Enter your monthly orders and average order value. We'll calculate your hidden RTO losses.</p>
          <a href="#" className="btn btn-primary btn-large animate-pulse-glow">
            Calculate My RTO Loss →
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-content">
          <div className="logo">
            <div className="logo-icon">🛡️</div>
            <span>RTO Firewall</span>
          </div>
          <ul className="footer-links">
            <li><a href="#">Privacy Policy</a></li>
            <li><a href="#">Terms of Service</a></li>
            <li><a href="#">Contact</a></li>
          </ul>
          <div style={{ color: "var(--text-muted)" }}>
            © 2026 RTO Firewall. Made in India 🇮🇳
          </div>
        </div>
      </footer>
    </>
  );
}
