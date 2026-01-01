import React, { useEffect, useState, useContext } from "react";
import "./List.css";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";

const List = ({ url }) => {
  const navigate = useNavigate();
  const { token, admin } = useContext(StoreContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  ); // YYYY-MM-DD format

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/admin/orders`, {
        headers: { token },
      });
      if (res.data.success) setOrders(res.data.data);
    } catch (err) {
      toast.error("Error fetching orders");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (orderId, status) => {
    let reason = "";
    if (status === "rejected") {
      reason = prompt("Please enter rejection reason:");
      if (!reason) return;
    }

    try {
      const res = await axios.put(
        `${url}/api/admin/orders/status/${orderId}`,
        { status, reason },
        { headers: { token } }
      );
      if (res.data.success) {
        toast.success(`Order ${status}`);
        fetchOrders();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    }
  };

  const markAreaAsDelivered = async (areaId, areaName) => {
    if (
      !window.confirm(`Mark all 'Placed' orders in ${areaName} as Delivered?`)
    )
      return;

    try {
      const res = await axios.post(
        `${url}/api/admin/orders/bulk-update`,
        {
          areaId,
          fromStatus: "placed",
          toStatus: "delivered",
        },
        { headers: { token } }
      );

      if (res.data.success) {
        toast.success(`${res.data.updatedCount} orders updated in ${areaName}`);
        fetchOrders();
      }
    } catch (err) {
      toast.error("Bulk update failed");
    }
  };

  const exportToExcel = (areaName, areaOrders, onlyPlaced = false) => {
    const filteredOrders = onlyPlaced
      ? areaOrders.filter((order) => order.status === "placed")
      : areaOrders;

    if (filteredOrders.length === 0) {
      toast.error("No orders found matching this criteria");
      return;
    }

    const data = filteredOrders.map((order) => ({
      Customer: order.user?.name,
      Phone: order.user?.phone,
      Address: order.user?.address,
      Items: order.items.map((i) => `${i.name} x ${i.quantity}`).join(", "),
      Total: order.totalAmount,
      Status: order.status.toUpperCase(),
      "Delivery Date": order.deliveryDate,
      "Order Date": new Date(order.createdAt).toLocaleDateString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Orders");

    const fileName = onlyPlaced ? `${areaName}_PLACED_ONLY` : `${areaName}_ALL`;
    XLSX.writeFile(
      workbook,
      `${fileName}_${new Date().toLocaleDateString()}.xlsx`
    );
  };

  useEffect(() => {
    if (!admin || !token) navigate("/");
    fetchOrders();
  }, [admin, token]);

  // Filter orders by selected date
  // Filter orders by selected delivery date
  const filteredOrders = orders.filter((order) => {
    if (!order.deliveryDate) return false;
    const orderDate = new Date(order.deliveryDate);
    const orderYear = orderDate.getFullYear();
    const orderMonth = orderDate.getMonth() + 1; // months are 0-indexed
    const orderDay = orderDate.getDate();

    const [selectedYear, selectedMonth, selectedDay] = selectedDate
      .split("-")
      .map(Number);

    return (
      orderYear === selectedYear &&
      orderMonth === selectedMonth &&
      orderDay === selectedDay
    );
  });

  const groupedByArea = filteredOrders.reduce((acc, order) => {
    // ❌ Skip orders with deleted user or missing area
    if (!order.user || !order.user.areaId) return acc;

    const areaId = order.user.areaId._id;
    const areaName = order.user.areaId.name;

    // ❌ Extra safety: skip "Unknown Area"
    if (areaName === "Unknown Area") return acc;

    if (!acc[areaId]) {
      acc[areaId] = { areaName, orders: [] };
    }

    acc[areaId].orders.push(order);
    return acc;
  }, {});

  if (loading) return <p className="loading-text">Loading orders...</p>;

  return (
    <div className="list add flex-col">
      <div className="list-title-flex">
        <h2>Admin Order Management</h2>
        <div className="date-filter">
          <label>
            Select Date:{" "}
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </label>
        </div>
        <button className="refresh-btn" onClick={fetchOrders}>
          🔄 Refresh
        </button>
      </div>

      {Object.entries(groupedByArea).map(([areaId, areaData]) => {
        const hasDeliverableOrders = areaData.orders.some(
          (o) => o.status === "placed"
        );

        return (
          <section key={areaId} className="area-section">
            <div className="area-header">
              <div className="area-info-title">
                <h3>{areaData.areaName}</h3>
                <span className="order-count-badge">
                  {areaData.orders.length} Orders
                </span>
              </div>
              <div className="area-actions">
                {hasDeliverableOrders && (
                  <button
                    className="mark-all-btn"
                    onClick={() =>
                      markAreaAsDelivered(areaId, areaData.areaName)
                    }
                  >
                    ✅ Mark All Delivered
                  </button>
                )}
                <button
                  className="export-btn placed-only"
                  onClick={() =>
                    exportToExcel(areaData.areaName, areaData.orders, true)
                  }
                >
                  📝 Export Placed Only
                </button>
                <button
                  className="export-btn"
                  onClick={() =>
                    exportToExcel(areaData.areaName, areaData.orders, false)
                  }
                >
                  📥 Export All
                </button>
              </div>
            </div>

            <div className="orders-grid">
              {areaData.orders.map((order) => (
                <div key={order._id} className={`order-card ${order.status}`}>
                  <div className="order-info">
                    <p>
                      <strong>User:</strong> {order.user?.name}
                    </p>
                    <p>
                      <strong>Phone:</strong> {order.user?.phone}
                    </p>
                    <p>
                      <strong>Delivery Date:</strong>{" "}
                      <span className="date-highlight">
                        {order.deliveryDate}
                      </span>
                    </p>
                    <p>
                      <strong>Items:</strong>{" "}
                      {order.items
                        .map((i) => `${i.name} x ${i.quantity}`)
                        .join(", ")}
                    </p>
                    <p>
                      <strong>Total:</strong> Rs {order.totalAmount}
                    </p>
                    <p className={`status-text ${order.status}`}>
                      ● {order.status.toUpperCase()}
                    </p>
                  </div>

                  <div className="order-btns">
                    {order.status === "placed" && (
                      <>
                        <button
                          className="btn-complete"
                          onClick={() => updateStatus(order._id, "delivered")}
                        >
                          Complete
                        </button>
                        <button
                          className="btn-reject"
                          onClick={() => updateStatus(order._id, "rejected")}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    <button
                      className="btn-history"
                      onClick={() =>
                        navigate(`/admin/user-history/${order.user?._id}`)
                      }
                    >
                      View History
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      <div className="spacer-div">&nbsp;</div>
    </div>
  );
};

export default List;
