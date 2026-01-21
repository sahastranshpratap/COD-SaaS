import Sidebar from "@/components/Sidebar";
import DashboardHeader from "@/components/DashboardHeader";
import "./dashboard.css";

export const metadata = {
  title: "Dashboard | RTO Firewall",
  description: "Monitor your RTO savings, order verifications, and fraud detection in real-time.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="dashboard-container">
      <Sidebar />
      <main className="dashboard-main">
        <DashboardHeader />
        <div className="dashboard-content">
          {children}
        </div>
      </main>
    </div>
  );
}
