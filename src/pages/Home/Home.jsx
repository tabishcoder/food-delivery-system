import { useContext, useEffect, useMemo, useState, useCallback } from "react";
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
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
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

const PIE_COLORS = [
  "#2d8cf0",
  "#34c38f",
  "#f6c94b",
  "#ff7979",
  "#a29bfe",
  "#fd79a8",
  "#00b894",
  "#e17055",
];

const Home = ({ url }) => {
  const { token } = useContext(StoreContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);

  const loadStats = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${url}/api/admin/dashboard-stats`, {
        headers: { token },
      });
      if (res.data?.success) {
        setStats(res.data.data);
      } else {
        setError(res.data?.message || "Could not load dashboard");
      }
    } catch (e) {
      console.error(e);
      setError("Failed to load dashboard metrics");
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [url, token]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const lineData = useMemo(() => {
    const c = stats?.charts?.revenueLast7Days;
    if (!c) {
      return {
        labels: [],
        datasets: [
          {
            label: "Revenue (PKR)",
            data: [],
            borderColor: "#2d8cf0",
            backgroundColor: "rgba(45,140,240,0.08)",
            tension: 0.3,
            fill: true,
            pointRadius: 3,
          },
        ],
      };
    }
    return {
      labels: c.labels,
      datasets: [
        {
          label: "Revenue (PKR)",
          data: c.values,
          borderColor: "#2d8cf0",
          backgroundColor: "rgba(45,140,240,0.08)",
          tension: 0.3,
          fill: true,
          pointRadius: 3,
        },
      ],
    };
  }, [stats]);

  const barData = useMemo(() => {
    const o = stats?.charts?.ordersByStatusToday || {};
    const labels = ["Placed", "Approved", "Delivered", "Rejected"];
    const keys = ["placed", "approved", "delivered", "rejected"];
    return {
      labels,
      datasets: [
        {
          label: "Orders (today’s delivery window)",
          data: keys.map((k) => o[k] ?? 0),
          backgroundColor: ["#2d8cf0", "#34c38f", "#2b7a2d", "#ff6b6b"],
        },
      ],
    };
  }, [stats]);

  const pieData = useMemo(() => {
    const items = stats?.charts?.topItems || [];
    if (!items.length) {
      return {
        labels: ["No item sales in the last 30 days"],
        datasets: [
          {
            data: [1],
            backgroundColor: ["#e8ecf1"],
          },
        ],
      };
    }
    return {
      labels: items.map((t) => t.name),
      datasets: [
        {
          data: items.map((t) => t.quantity),
          backgroundColor: items.map((_, i) => PIE_COLORS[i % PIE_COLORS.length]),
        },
      ],
    };
  }, [stats]);

  const handleWhatsApp = () => {
    const msg = encodeURIComponent(
      "Hello from Ghar Ka Khana — we have an update about your order area. Reply here if you need help.",
    );
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  const handleExportCSV = () => {
    const rows = stats?.recentOrders || [];
    if (!rows.length) {
      toast.info("No orders to export");
      return;
    }
    const csv = [
      ["Order ID", "Customer", "Total (PKR)", "Status", "Delivery date", "Created (PK)"],
      ...rows.map((r) => [
        r.id,
        r.customer,
        r.total,
        r.status,
        r.deliveryDate || "",
        r.createdAt
          ? new Date(r.createdAt).toLocaleString("en-PK", {
              timeZone: "Asia/Karachi",
            })
          : "",
      ]),
    ]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = `recent_orders_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(blobUrl);
  };

  const kpis = stats?.kpis;
  const recent = stats?.recentOrders || [];
  const activity = stats?.activity || [];

  return (
    <div className="adm-root">
      <AdminReviews url={url} />

      <div className="adm-top">
        <div>
          <h1>Operations dashboard</h1>
          {stats?.focusDeliveryDate && (
            <p className="adm-subtitle">
              Delivery focus date:{" "}
              <strong>{stats.focusDeliveryDate}</strong>
              <span className="adm-subtitle-hint">
                {" "}
                (today’s dinner / pipeline — matches order list date logic)
              </span>
            </p>
          )}
        </div>
        <div className="adm-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={loadStats}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh data"}
          </button>
        </div>
      </div>

      {loading && !stats && (
        <div className="dashboard-loading" role="status">
          Loading live metrics…
        </div>
      )}

      {error && (
        <div className="dashboard-error" role="alert">
          {error}
        </div>
      )}

      {stats && (
        <div className="adm-grid">
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-title">Orders (delivery day)</div>
              <div className="kpi-value">{kpis?.ordersToday ?? 0}</div>
              <div className="kpi-sub">All statuses for focus date above</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-title">Revenue (same day)</div>
              <div className="kpi-value">
                Rs. {(kpis?.revenueToday ?? 0).toLocaleString()}
              </div>
              <div className="kpi-sub">Sum of order totals</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-title">Active pipeline</div>
              <div className="kpi-value">{kpis?.activeOrders ?? 0}</div>
              <div className="kpi-sub">Placed + approved</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-title">Avg order value</div>
              <div className="kpi-value">
                Rs. {(kpis?.avgOrderValue ?? 0).toLocaleString()}
              </div>
              <div className="kpi-sub">On focus delivery date</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-title">Total customers</div>
              <div className="kpi-value">{kpis?.totalCustomers ?? 0}</div>
              <div className="kpi-sub">Registered users (role: user)</div>
            </div>

            <div className="kpi-card">
              <div className="kpi-title">Fulfillment (30 days)</div>
              <div className="kpi-value">
                {kpis?.fulfillmentRate30d != null
                  ? `${kpis.fulfillmentRate30d}%`
                  : "—"}
              </div>
              <div className="kpi-sub">
                Delivered ÷ (delivered + rejected), by order date
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-title">Today terminal mix</div>
              <div className="kpi-value kpi-value-sm">
                {kpis?.fulfillmentRateToday != null
                  ? `${kpis.fulfillmentRateToday}% success`
                  : "—"}
              </div>
              <div className="kpi-sub">
                Delivered {kpis?.deliveredToday ?? 0} · Rejected{" "}
                {kpis?.rejectedToday ?? 0}
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-title">Reviews</div>
              <div className="kpi-value kpi-value-sm">
                {kpis?.reviewsTotal ?? 0}{" "}
                <span className="kpi-inline">
                  · Avg {kpis?.avgRating ?? 0}★
                </span>
              </div>
              <div className="kpi-sub">All-time feedback</div>
            </div>
          </div>

          <div className="charts-row">
            <div className="card chart-card">
              <div className="card-head">
                <h3>Revenue (last 7 days)</h3>
                <small>By order placed time (Asia/Karachi)</small>
              </div>
              <Line data={lineData} options={{ responsive: true }} />
            </div>

            <div className="card side-cards">
              <div className="card chart-card small">
                <h4>Today’s orders by status</h4>
                <Bar
                  data={barData}
                  options={{
                    responsive: true,
                    plugins: { legend: { display: false } },
                  }}
                />
              </div>

              <div className="card chart-card small">
                <h4>Top items (30 days, by qty)</h4>
                <Pie data={pieData} options={{ responsive: true }} />
              </div>
            </div>
          </div>

          <div className="bottom-row">
            <div className="card table-card">
              <div className="card-head">
                <h3>Recent orders</h3>
                <div className="card-actions">
                  <button
                    type="button"
                    className="btn small ghost"
                    onClick={() => navigate("/list")}
                  >
                    View all
                  </button>
                  <button
                    type="button"
                    className="btn small"
                    onClick={handleExportCSV}
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    className="btn small ghost"
                    onClick={handleWhatsApp}
                  >
                    WhatsApp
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
                    <th>Placed (PKT)</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="table-empty">
                        No orders yet.
                      </td>
                    </tr>
                  ) : (
                    recent.map((r) => (
                      <tr key={r.id}>
                        <td>…{r.shortId}</td>
                        <td>{r.customer}</td>
                        <td>Rs.{r.total?.toLocaleString?.() ?? r.total}</td>
                        <td>
                          <span className={`status ${r.status}`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="cell-muted">
                          {r.createdAt
                            ? new Date(r.createdAt).toLocaleString("en-PK", {
                                timeZone: "Asia/Karachi",
                                hour: "2-digit",
                                minute: "2-digit",
                                month: "short",
                                day: "numeric",
                              })
                            : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="card activity-card">
              <h3>Quick links</h3>
              <ul className="actions-list">
                <li>
                  <Link to="/list" className="action-link">
                    List &amp; manage orders
                  </Link>
                </li>
                <li>
                  <Link to="/users" className="action-link">
                    Customers &amp; blocking
                  </Link>
                </li>
                <li>
                  <Link to="/add" className="action-link">
                    Menu &amp; catalog
                  </Link>
                </li>
                <li>
                  <Link to="/settings" className="action-link">
                    Areas &amp; dinner config
                  </Link>
                </li>
              </ul>

              <h4 className="activity-feed-title">Live activity</h4>
              <div className="feed">
                {activity.length === 0 ? (
                  <div className="feed-item">No recent activity.</div>
                ) : (
                  activity.map((item, idx) => (
                    <div key={`${item.type}-${idx}`} className="feed-item">
                      <span className={`feed-tag feed-tag--${item.type}`}>
                        {item.type}
                      </span>{" "}
                      {item.text}
                      <div className="feed-time">
                        {item.at
                          ? new Date(item.at).toLocaleString("en-PK", {
                              timeZone: "Asia/Karachi",
                            })
                          : ""}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ height: 48 }} />
    </div>
  );
};

export default Home;
