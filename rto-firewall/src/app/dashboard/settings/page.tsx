"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [autoCancel, setAutoCancel] = useState(true);
  const [autoConfirm, setAutoConfirm] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  return (
    <>
      <div className="page-header">
        <h2>Settings</h2>
        <p>Configure your RTO Firewall thresholds and preferences</p>
      </div>

      <div className="settings-grid">
        {/* Shopify Connection */}
        <div className="settings-card">
          <div className="settings-card-header">
            <h3 className="settings-card-title">🔗 Shopify Connection</h3>
            <p className="settings-card-desc">Connect your Shopify store to start blocking fake orders</p>
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">Store URL</div>
              <div className="setting-hint">Your Shopify store domain</div>
            </div>
            <input 
              type="text" 
              className="setting-input" 
              placeholder="mystore.myshopify.com"
              style={{ width: "250px" }}
            />
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">API Access Token</div>
              <div className="setting-hint">From your Shopify Custom App</div>
            </div>
            <input 
              type="password" 
              className="setting-input" 
              placeholder="shpat_xxxxx"
              style={{ width: "250px" }}
            />
          </div>

          <div style={{ marginTop: "1rem" }}>
            <button className="btn btn-primary">
              Connect Store
            </button>
          </div>
        </div>

        {/* Risk Thresholds */}
        <div className="settings-card">
          <div className="settings-card-header">
            <h3 className="settings-card-title">🎯 Risk Thresholds</h3>
            <p className="settings-card-desc">Configure when to auto-cancel, flag, or confirm orders</p>
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">High Risk Threshold</div>
              <div className="setting-hint">Orders above this score are auto-cancelled</div>
            </div>
            <input type="number" className="setting-input" defaultValue="75" />
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">Medium Risk Threshold</div>
              <div className="setting-hint">Orders between this and high risk are flagged</div>
            </div>
            <input type="number" className="setting-input" defaultValue="40" />
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">Max Order Value (₹)</div>
              <div className="setting-hint">Orders above this value get extra verification</div>
            </div>
            <input type="number" className="setting-input" defaultValue="5000" />
          </div>
        </div>

        {/* Auto Actions */}
        <div className="settings-card">
          <div className="settings-card-header">
            <h3 className="settings-card-title">⚡ Auto Actions</h3>
            <p className="settings-card-desc">Automatic order handling based on risk scores</p>
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">Auto-Cancel High Risk</div>
              <div className="setting-hint">Automatically cancel orders with high risk scores</div>
            </div>
            <div 
              className={`toggle ${autoCancel ? "active" : ""}`}
              onClick={() => setAutoCancel(!autoCancel)}
            />
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">Auto-Confirm Low Risk</div>
              <div className="setting-hint">Automatically confirm orders with low risk scores</div>
            </div>
            <div 
              className={`toggle ${autoConfirm ? "active" : ""}`}
              onClick={() => setAutoConfirm(!autoConfirm)}
            />
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">Voice Verification</div>
              <div className="setting-hint">Enable AI voice calls for order confirmation</div>
            </div>
            <div 
              className={`toggle ${voiceEnabled ? "active" : ""}`}
              onClick={() => setVoiceEnabled(!voiceEnabled)}
            />
          </div>
        </div>

        {/* Notifications */}
        <div className="settings-card">
          <div className="settings-card-header">
            <h3 className="settings-card-title">🔔 Notifications</h3>
            <p className="settings-card-desc">Get alerts when important events happen</p>
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">Email Alerts</div>
              <div className="setting-hint">Send email for high-risk orders</div>
            </div>
            <input 
              type="email" 
              className="setting-input" 
              placeholder="you@example.com"
              style={{ width: "220px" }}
            />
          </div>
          
          <div className="setting-row">
            <div>
              <div className="setting-label">Webhook URL</div>
              <div className="setting-hint">POST alerts to your custom endpoint</div>
            </div>
            <input 
              type="url" 
              className="setting-input" 
              placeholder="https://..."
              style={{ width: "220px" }}
            />
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div style={{ marginTop: "1.5rem", display: "flex", gap: "1rem" }}>
        <button className="btn btn-primary">Save Settings</button>
        <button className="btn btn-secondary">Reset to Defaults</button>
      </div>
    </>
  );
}
