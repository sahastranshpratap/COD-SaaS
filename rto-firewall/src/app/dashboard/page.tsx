"use client";

export default function DashboardOverview() {
  const metrics = [
    { 
      icon: "💰", 
      value: "₹47,250", 
      label: "Money Saved Today", 
      trend: "+12%", 
      trendUp: true,
      highlight: true 
    },
    { 
      icon: "🛡️", 
      value: "23", 
      label: "Fake Orders Blocked", 
      trend: "+8%", 
      trendUp: true,
      iconClass: "danger" 
    },
    { 
      icon: "✅", 
      value: "156", 
      label: "Orders Confirmed", 
      trend: "+5%", 
      trendUp: true,
      iconClass: "success" 
    },
    { 
      icon: "⚠️", 
      value: "8", 
      label: "Flagged for Review", 
      trend: "-3%", 
      trendUp: false,
      iconClass: "warning" 
    },
  ];

  const recentActivity = [
    { 
      id: "ORD-7823", 
      action: "Blocked", 
      reason: "High-risk pincode + no phone verification",
      time: "2 min ago",
      type: "blocked"
    },
    { 
      id: "ORD-7822", 
      action: "Confirmed", 
      reason: "Voice verification successful",
      time: "5 min ago",
      type: "confirmed"
    },
    { 
      id: "ORD-7821", 
      action: "Flagged", 
      reason: "Order value above threshold",
      time: "8 min ago",
      type: "flagged"
    },
    { 
      id: "ORD-7820", 
      action: "Confirmed", 
      reason: "Repeat customer, low risk",
      time: "12 min ago",
      type: "confirmed"
    },
    { 
      id: "ORD-7819", 
      action: "Blocked", 
      reason: "Fake phone number detected",
      time: "15 min ago",
      type: "blocked"
    },
  ];

  return (
    <>
      {/* Metrics Grid */}
      <div className="metrics-grid">
        {metrics.map((metric, index) => (
          <div key={index} className="metric-card">
            <div className="metric-card-header">
              <div className={`metric-card-icon ${metric.iconClass || ""}`}>
                {metric.icon}
              </div>
              <span className={`metric-card-trend ${metric.trendUp ? "up" : "down"}`}>
                {metric.trend}
              </span>
            </div>
            <div className={`metric-card-value ${metric.highlight ? "highlight" : ""}`}>
              {metric.value}
            </div>
            <div className="metric-card-label">{metric.label}</div>
          </div>
        ))}
      </div>

      {/* Charts & Activity */}
      <div className="charts-grid">
        <div className="chart-card">
          <div className="chart-card-header">
            <h3 className="chart-card-title">Order Verification Trend</h3>
            <select className="setting-input" style={{ width: "auto" }}>
              <option>Last 7 days</option>
              <option>Last 30 days</option>
              <option>Last 90 days</option>
            </select>
          </div>
          <div className="chart-placeholder">
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>📈</div>
              <div>Chart visualization coming soon</div>
              <div style={{ fontSize: "0.75rem", marginTop: "0.5rem", color: "var(--text-muted)" }}>
                Blocked: 127 | Confirmed: 892 | Flagged: 45
              </div>
            </div>
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-card-header">
            <h3 className="chart-card-title">Risk Distribution</h3>
          </div>
          <div className="chart-placeholder">
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>🎯</div>
              <div>Risk breakdown</div>
              <div style={{ marginTop: "1rem", fontSize: "0.875rem" }}>
                <div style={{ color: "var(--success)" }}>● Low: 72%</div>
                <div style={{ color: "var(--warning)" }}>● Medium: 18%</div>
                <div style={{ color: "var(--danger)" }}>● High: 10%</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="activity-card">
        <div className="activity-header">
          <h3 className="activity-title">Recent Activity</h3>
          <a href="/dashboard/orders" style={{ color: "var(--accent-primary)", textDecoration: "none", fontSize: "0.875rem" }}>
            View all →
          </a>
        </div>
        <div className="activity-list">
          {recentActivity.map((activity) => (
            <div key={activity.id} className="activity-item">
              <div className={`activity-icon ${activity.type}`}>
                {activity.type === "blocked" && "🚫"}
                {activity.type === "confirmed" && "✅"}
                {activity.type === "flagged" && "⚠️"}
              </div>
              <div className="activity-details">
                <div className="activity-order">{activity.id} - {activity.action}</div>
                <div className="activity-desc">{activity.reason}</div>
              </div>
              <div className="activity-time">{activity.time}</div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
