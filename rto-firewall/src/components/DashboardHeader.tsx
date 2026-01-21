"use client";

export default function DashboardHeader() {
  return (
    <header className="dashboard-top-header">
      <div className="header-left">
        <h1 className="page-title">Dashboard</h1>
        <span className="header-badge live">🟢 Live</span>
      </div>
      
      <div className="header-right">
        <div className="header-stat">
          <span className="header-stat-label">Today's Savings</span>
          <span className="header-stat-value">₹47,250</span>
        </div>
        
        <button className="header-btn">
          <span>🔔</span>
        </button>
        
        <button className="header-btn primary">
          Connect Store
        </button>
      </div>
    </header>
  );
}
