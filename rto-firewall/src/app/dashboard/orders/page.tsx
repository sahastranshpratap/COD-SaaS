"use client";

import { useState } from "react";

const mockOrders = [
  { id: "ORD-7823", customer: "Rahul S.", phone: "98XXX-XXXXX", amount: "₹2,450", pincode: "110001", risk: "high", status: "blocked", time: "2 min ago" },
  { id: "ORD-7822", customer: "Priya M.", phone: "87XXX-XXXXX", amount: "₹1,299", pincode: "400001", risk: "low", status: "confirmed", time: "5 min ago" },
  { id: "ORD-7821", customer: "Amit K.", phone: "99XXX-XXXXX", amount: "₹8,500", pincode: "560001", risk: "medium", status: "pending", time: "8 min ago" },
  { id: "ORD-7820", customer: "Sneha R.", phone: "91XXX-XXXXX", amount: "₹899", pincode: "122001", risk: "low", status: "confirmed", time: "12 min ago" },
  { id: "ORD-7819", customer: "Unknown", phone: "Invalid", amount: "₹4,999", pincode: "700001", risk: "high", status: "blocked", time: "15 min ago" },
  { id: "ORD-7818", customer: "Vikram T.", phone: "90XXX-XXXXX", amount: "₹3,200", pincode: "600001", risk: "medium", status: "pending", time: "20 min ago" },
  { id: "ORD-7817", customer: "Ananya B.", phone: "88XXX-XXXXX", amount: "₹1,599", pincode: "411001", risk: "low", status: "confirmed", time: "25 min ago" },
  { id: "ORD-7816", customer: "Rohan D.", phone: "92XXX-XXXXX", amount: "₹2,100", pincode: "500001", risk: "low", status: "confirmed", time: "30 min ago" },
];

export default function OrdersPage() {
  const [filter, setFilter] = useState("all");

  const filteredOrders = filter === "all" 
    ? mockOrders 
    : mockOrders.filter(o => o.status === filter);

  return (
    <>
      <div className="page-header">
        <h2>Orders</h2>
        <p>View and manage all COD orders processed by RTO Firewall</p>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {[
          { key: "all", label: "All Orders", count: mockOrders.length },
          { key: "confirmed", label: "Confirmed", count: mockOrders.filter(o => o.status === "confirmed").length },
          { key: "pending", label: "Pending", count: mockOrders.filter(o => o.status === "pending").length },
          { key: "blocked", label: "Blocked", count: mockOrders.filter(o => o.status === "blocked").length },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            style={{
              padding: "0.5rem 1rem",
              background: filter === tab.key ? "rgba(0, 255, 136, 0.1)" : "var(--bg-card)",
              border: `1px solid ${filter === tab.key ? "rgba(0, 255, 136, 0.3)" : "rgba(255, 255, 255, 0.05)"}`,
              borderRadius: "0.5rem",
              color: filter === tab.key ? "var(--accent-primary)" : "var(--text-secondary)",
              cursor: "pointer",
              fontWeight: 500,
              fontSize: "0.875rem",
            }}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Amount</th>
              <th>Pincode</th>
              <th>Risk Score</th>
              <th>Status</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.map((order) => (
              <tr key={order.id}>
                <td style={{ fontWeight: 600 }}>{order.id}</td>
                <td>{order.customer}</td>
                <td style={{ fontFamily: "monospace", fontSize: "0.8rem" }}>{order.phone}</td>
                <td style={{ fontWeight: 600 }}>{order.amount}</td>
                <td>{order.pincode}</td>
                <td>
                  <span className={`risk-badge ${order.risk}`}>
                    {order.risk === "high" && "🔴"}
                    {order.risk === "medium" && "🟡"}
                    {order.risk === "low" && "🟢"}
                    {" "}{order.risk.charAt(0).toUpperCase() + order.risk.slice(1)}
                  </span>
                </td>
                <td>
                  <span className={`status-badge ${order.status}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </td>
                <td style={{ color: "var(--text-muted)" }}>{order.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
