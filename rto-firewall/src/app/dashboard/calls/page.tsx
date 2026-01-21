"use client";

const mockCalls = [
  { 
    id: "CALL-4521", 
    orderId: "ORD-7822", 
    customer: "Priya M.", 
    phone: "87XXX-XXXXX",
    duration: "0:45",
    status: "completed",
    result: "confirmed",
    language: "Hindi",
    time: "5 min ago"
  },
  { 
    id: "CALL-4520", 
    orderId: "ORD-7821", 
    customer: "Amit K.", 
    phone: "99XXX-XXXXX",
    duration: "0:32",
    status: "completed",
    result: "suspicious",
    language: "English",
    time: "8 min ago"
  },
  { 
    id: "CALL-4519", 
    orderId: "ORD-7819", 
    customer: "Unknown", 
    phone: "Invalid",
    duration: "0:00",
    status: "failed",
    result: "unreachable",
    language: "-",
    time: "15 min ago"
  },
  { 
    id: "CALL-4518", 
    orderId: "ORD-7817", 
    customer: "Ananya B.", 
    phone: "88XXX-XXXXX",
    duration: "0:38",
    status: "completed",
    result: "confirmed",
    language: "Hindi",
    time: "25 min ago"
  },
  { 
    id: "CALL-4517", 
    orderId: "ORD-7816", 
    customer: "Rohan D.", 
    phone: "92XXX-XXXXX",
    duration: "0:41",
    status: "completed",
    result: "confirmed",
    language: "English",
    time: "30 min ago"
  },
];

export default function CallLogsPage() {
  return (
    <>
      <div className="page-header">
        <h2>Call Logs</h2>
        <p>View all AI voice verification calls and their outcomes</p>
      </div>

      {/* Stats Row */}
      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.5rem" }}>
        <div className="metric-card" style={{ flex: 1 }}>
          <div className="metric-card-icon success">📞</div>
          <div className="metric-card-value">89%</div>
          <div className="metric-card-label">Call Connect Rate</div>
        </div>
        <div className="metric-card" style={{ flex: 1 }}>
          <div className="metric-card-icon">⏱️</div>
          <div className="metric-card-value">38s</div>
          <div className="metric-card-label">Avg. Call Duration</div>
        </div>
        <div className="metric-card" style={{ flex: 1 }}>
          <div className="metric-card-icon success">✅</div>
          <div className="metric-card-value">76%</div>
          <div className="metric-card-label">Confirmation Rate</div>
        </div>
      </div>

      {/* Calls Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Call ID</th>
              <th>Order</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Duration</th>
              <th>Language</th>
              <th>Status</th>
              <th>Result</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {mockCalls.map((call) => (
              <tr key={call.id}>
                <td style={{ fontWeight: 600 }}>{call.id}</td>
                <td style={{ color: "var(--accent-primary)" }}>{call.orderId}</td>
                <td>{call.customer}</td>
                <td style={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{call.phone}</td>
                <td>{call.duration}</td>
                <td>{call.language}</td>
                <td>
                  <span className={`status-badge ${call.status === "completed" ? "confirmed" : "blocked"}`}>
                    {call.status === "completed" ? "✓ Completed" : "✗ Failed"}
                  </span>
                </td>
                <td>
                  <span className={`risk-badge ${
                    call.result === "confirmed" ? "low" : 
                    call.result === "suspicious" ? "medium" : "high"
                  }`}>
                    {call.result.charAt(0).toUpperCase() + call.result.slice(1)}
                  </span>
                </td>
                <td>
                  <button 
                    style={{
                      padding: "0.25rem 0.75rem",
                      background: "var(--bg-secondary)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "0.375rem",
                      color: "var(--text-secondary)",
                      cursor: "pointer",
                      fontSize: "0.75rem"
                    }}
                    disabled={call.status === "failed"}
                  >
                    🎧 Play
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
