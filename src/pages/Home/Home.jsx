import React, { useMemo, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Line, Bar, Pie } from "react-chartjs-2";
import "./Home.css";
import AdminReviews from "../AdminReviews/AdminReviews";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
);

/* ---------- Lightweight Modal ---------- */
const Modal = ({ title, open, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="adm-modal-backdrop" onClick={onClose}>
      <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="adm-modal-header">
          <h4>{title}</h4>
          <button className="adm-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="adm-modal-body">{children}</div>
      </div>
    </div>
  );
};

/* ---------- Dummy data generator ---------- */
const makeDummy = () => {
  const revenue = Array.from({ length: 12 }, (_, i) =>
    Math.round(80000 + Math.random() * 70000),
  );
  const ordersByMeal = { breakfast: 120, lunch: 320, dinner: 260 };
  const topItems = [
    { name: "Chicken Biryani", count: 150 },
    { name: "Karahi", count: 90 },
    { name: "Beef Kebab", count: 75 },
    { name: "Falooda", count: 50 },
  ];
  const recentOrders = Array.from({ length: 6 }, (_, i) => ({
    id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
    customer: ["Ali", "Sara", "Hamza", "Zainab", "Bilal", "Ayesha"][i % 6],
    total: Math.round(200 + Math.random() * 1500),
    status: ["placed", "approved", "delivered", "rejected"][i % 4],
    time: `${9 + i}:0${i} AM`,
  }));
  return { revenue, ordersByMeal, topItems, recentOrders };
};

const Home = ({ url }) => {
  // dummy state — replace with API calls
  const [d] = useState(makeDummy());
  const [azureOpen, setAzureOpen] = useState(false);
  const [mongoOpen, setMongoOpen] = useState(false);

  const kpis = {
    activeOrders: 42,
    revenueToday: 125000,
    avgOrderValue: 2980,
    pendingFeedback: 8,
    inactiveUsers: 15,
  };

  // Line chart data (Revenue over months)
  const lineData = useMemo(
    () => ({
      labels: [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ],
      datasets: [
        {
          label: "Revenue (PKR)",
          data: d.revenue,
          borderColor: "#2d8cf0",
          backgroundColor: "rgba(45,140,240,0.08)",
          tension: 0.3,
          fill: true,
          pointRadius: 3,
        },
      ],
    }),
    [d],
  );

  // Bar chart (orders by meal)
  const barData = useMemo(
    () => ({
      labels: ["Breakfast", "Lunch", "Dinner"],
      datasets: [
        {
          label: "Orders",
          data: [
            d.ordersByMeal.breakfast,
            d.ordersByMeal.lunch,
            d.ordersByMeal.dinner,
          ],
          backgroundColor: ["#34c38f", "#f6c94b", "#ff7979"],
        },
      ],
    }),
    [d],
  );

  // Pie chart (top items)
  const pieData = useMemo(
    () => ({
      labels: d.topItems.map((t) => t.name),
      datasets: [
        {
          data: d.topItems.map((t) => t.count),
          backgroundColor: ["#2d8cf0", "#34c38f", "#f6c94b", "#ff7979"],
        },
      ],
    }),
    [d],
  );

  // Whatsapp quick message (open in new tab)
  const handleWhatsApp = () => {
    const msg = encodeURIComponent(
      "Hello! We miss you — enjoy a 20% discount on your next order. Reply STOP to opt-out.",
    );
    // Example: open whatsapp web -> you might craft list of numbers server-side in real app
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  const handleExportCSV = () => {
    // dummy export: generate simple CSV from recent orders
    const csv = [
      ["Order ID", "Customer", "Total", "Status", "Time"],
      ...d.recentOrders.map((r) => [
        r.id,
        r.customer,
        r.total,
        r.status,
        r.time,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const urlBlob = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = urlBlob;
    a.download = "recent_orders.csv";
    a.click();
    URL.revokeObjectURL(urlBlob);
  };

  return (
    <div className="adm-root">
      <AdminReviews url="http://localhost:4000"/>
      {console.log(url)}
      <div className="adm-top">
        <h1>Admin Dashboard</h1>
      
      </div>

      <div className="adm-grid">
        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-title">Active Orders Today</div>
            <div className="kpi-value">{kpis.activeOrders}</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-title">Total Revenue Today</div>
            <div className="kpi-value">
              Rs. {kpis.revenueToday.toLocaleString()}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-title">Avg Order Value</div>
            <div className="kpi-value">
              Rs. {kpis.avgOrderValue.toLocaleString()}
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-title">Pending Feedback</div>
            <div className="kpi-value">{kpis.pendingFeedback}</div>
          </div>
        </div>

        {/* Charts and Insights */}
        <div className="charts-row">
          <div className="card chart-card">
            <div className="card-head">
              <h3>Revenue (Last 12 months)</h3>
              <small>Monthly gross revenue (dummy)</small>
            </div>
            <Line data={lineData} />
          </div>

          <div className="card side-cards">
            <div className="card chart-card small">
              <h4>Orders by Meal</h4>
              <Bar data={barData} />
            </div>

            <div className="card chart-card small">
              <h4>Top Selling Items</h4>
              <Pie data={pieData} />
            </div>
          </div>
        </div>

        {/* Recent Orders + Activity */}
        <div className="bottom-row">
          <div className="card table-card">
            <div className="card-head">
              <h3>Recent Orders</h3>
              <div className="card-actions">
                <button
                  className="btn small ghost"
                  onClick={() => alert("Open full orders page")}
                >
                  View all
                </button>
                <button className="btn small" onClick={handleWhatsApp}>
                  Contact Inactive
                </button>
              </div>
            </div>

            <table className="recent-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {d.recentOrders.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td>{r.customer}</td>
                    <td>Rs.{r.total}</td>
                    <td className={`status ${r.status}`}>{r.status}</td>
                    <td>{r.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card activity-card">
            <h3>Admin Quick Actions</h3>
            <ul className="actions-list">
              <li>
                <button
                  className="btn small"
                  onClick={() => alert("Open create promo modal")}
                >
                  Create Promo
                </button>
              </li>
              <li>
                <button
                  className="btn small ghost"
                  onClick={() => alert("Open backup")}
                >
                  Trigger Backup
                </button>
              </li>
              <li>
                <button
                  className="btn small"
                  onClick={() => alert("Open logs")}
                >
                  Open System Logs
                </button>
              </li>
              <li>
                <button
                  className="btn small"
                  onClick={() => alert("Open user management")}
                >
                  Manage Users
                </button>
              </li>
              <li>
                <button
                  className="btn small"
                  onClick={() => alert("Open price rules")}
                >
                  Adjust Price Rules
                </button>
              </li>
            </ul>

            <h4 style={{ marginTop: 18 }}>Activity Feed</h4>
            <div className="feed">
              <div className="feed-item">
                New order <strong>ORD-1234</strong> placed by Ali
              </div>
              <div className="feed-item">
                User <strong>Sara</strong> left feedback
              </div>
              <div className="feed-item">Daily backup completed</div>
              <div className="feed-item">
                Inventory low: <strong>Chicken</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        title="Azure Analytics (dummy)"
        open={azureOpen}
        onClose={() => setAzureOpen(false)}
      >
        <p>
          This area will show detailed metrics from :contentReference[oaicite:4]
           (VMs, App Service telemetry, cost insights).
        </p>
        <ul>
          <li>Resource health: OK</li>
          <li>App response time: 240ms</li>
          <li>Estimated monthly cost: $123.45</li>
        </ul>
      </Modal>

      <Modal
        title="MongoDB Atlas (dummy)"
        open={mongoOpen}
        onClose={() => setMongoOpen(false)}
      >
        <p>Sample Atlas stats (dummy):</p>
        <ul>
          <li>Connections: 48</li>
          <li>Ops/sec: 120</li>
          <li>Disk usage: 12.3 GB</li>
        </ul>
      </Modal>

      {/* small footer spacing */}
      <div style={{ height: 48 }} />
    </div>
  );
};

export default Home;
