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
    new Date().toISOString().split("T")[0],
  );

  // ================= FETCH ORDERS =================
  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${url}/api/admin/orders?deliveryDate=${selectedDate}`,
        { headers: { token } },
      );

      if (res.data.success) {
        if (res.data.data.length === 0) {
          toast.info("No orders for selected date");
        }
        setOrders(res.data.data);
      }
    } catch {
      toast.error("Error fetching orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!admin || !token) {
      navigate("/");
      return;
    }
    fetchOrders();
  }, [admin, token, selectedDate]);

  // ================= GROUP BY AREA =================
  const groupedByArea = orders.reduce((acc, order) => {
    if (!order.user || !order.user.areaId) return acc;

    const areaId = order.user.areaId._id;
    const areaName = order.user.areaId.name;

    if (!acc[areaId]) {
      acc[areaId] = { areaName, orders: [] };
    }
    acc[areaId].orders.push(order);
    return acc;
  }, {});

  // ================= EXPORT AREA EXCEL =================
  const exportToExcel = (areaName, areaOrders, onlyPlaced) => {
    const dataOrders = onlyPlaced
      ? areaOrders.filter((o) => o.status === "placed")
      : areaOrders;

    if (dataOrders.length === 0) {
      toast.error("No orders found");
      return;
    }

    const data = dataOrders.map((order, idx) => ({
      "#": idx + 1,
      Customer: order.user?.name,
      Phone: order.user?.phone,
      Address: order.user?.address,
      Items: order.items.map((i) => `${i.name} x ${i.quantity}`).join(", "),
      Total: order.totalAmount,
      Status: order.status.toUpperCase(),
      "Delivery Date": selectedDate,
    }));

    const sheet = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Orders");

    XLSX.writeFile(
      wb,
      `${areaName}_${onlyPlaced ? "PLACED_ONLY" : "ALL"}_${selectedDate}.xlsx`,
    );
  };

  // ================= KITCHEN LIST =================
  const exportKitchenList = () => {
    const placedOrders = orders.filter((o) => o.status === "placed");

    if (placedOrders.length === 0) {
      toast.error("No placed orders for selected date");
      return;
    }

    const itemMap = new Map();
    placedOrders.forEach((order) => {
      order.items.forEach((item) => {
        const prev = itemMap.get(item.name) || 0;
        itemMap.set(item.name, prev + Number(item.quantity));
      });
    });

    const data = Array.from(itemMap.entries()).map(([name, qty]) => ({
      Item: name,
      Quantity: qty,
    }));

    const sheet = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Kitchen List");

    XLSX.writeFile(wb, `Kitchen_List_${selectedDate}.xlsx`);
    toast.success("Kitchen list generated");
  };

  // ================= UPDATE SINGLE ORDER STATUS =================
  const updateStatus = async (id, status) => {
    let reason = "";

    if (status === "rejected") {
      reason = prompt("Enter rejection reason:");
      if (!reason) return;
    }

    if (status === "delivered") {
      if (!window.confirm("Are you sure you want to complete this order?"))
        return;
    }

    try {
      const res = await axios.put(
        `${url}/api/admin/orders/status/${id}`,
        { status, reason },
        { headers: { token } },
      );

      if (res.data.success) {
        toast.success(`Order ${status}`);
        fetchOrders();
      }
    } catch {
      toast.error("Update failed");
    }
  };

  // ================= BULK UPDATE (AREA + DATE) =================
  const markAreaAsDelivered = async (areaId, areaName) => {
    if (
      !window.confirm(
        `Mark all placed orders in ${areaName} for ${selectedDate}?`,
      )
    )
      return;

    try {
      const res = await axios.post(
        `${url}/api/admin/orders/bulk-update`,
        {
          areaId,
          fromStatus: "placed",
          toStatus: "delivered",
          deliveryDate: selectedDate,
        },
        { headers: { token } },
      );

      if (res.data.success) {
        toast.success(`${res.data.updatedCount} orders updated`);
        fetchOrders();
      }
    } catch {
      toast.error("Bulk update failed");
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="list add flex-col">
      <div className="list-title-flex">
        <h2>Admin Order Management</h2>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />

        <button onClick={fetchOrders}>🔄 Refresh</button>
        <button className="kitchen-list-btn" onClick={exportKitchenList}>
          🍳 Kitchen List
        </button>
      </div>

      {orders.length === 0 && (
        <p style={{ marginTop: "20px", color: "red" }}>
          No orders for selected date
        </p>
      )}

      {Object.entries(groupedByArea).map(([areaId, area]) => {
        const hasPlaced = area.orders.some((o) => o.status === "placed");
        const totalOrders = area.orders.length;

        return (
          <section key={areaId} className="area-section">
            <div className="area-header">
              <h3>
                {area.areaName} ({totalOrders} orders)
              </h3>

              {hasPlaced && (
                <button
                  onClick={() => markAreaAsDelivered(areaId, area.areaName)}
                >
                  ✅ Mark All Delivered
                </button>
              )}

              <button
                onClick={() => exportToExcel(area.areaName, area.orders, true)}
              >
                📝 Export Placed
              </button>

              <button
                onClick={() => exportToExcel(area.areaName, area.orders, false)}
              >
                📥 Export All
              </button>
            </div>

            <div className="orders-grid">
              {area.orders.map((order, idx) => (
                <div key={order._id} className={`order-card ${order.status}`}>
                  <p>
                    <b>Order #:</b> {idx + 1}
                  </p>
                  <p>
                    <b>User:</b> {order.user?.name}
                  </p>
                  <p>
                    <b>Items:</b>{" "}
                    {order.items
                      .map((i) => `${i.name} x ${i.quantity}`)
                      .join(", ")}
                  </p>
                  <p>
                    <b>Total:</b> Rs {order.totalAmount}
                  </p>

                  {order.status === "placed" && (
                    <>
                      <button
                        onClick={() => updateStatus(order._id, "delivered")}
                      >
                        Complete
                      </button>
                      <button
                        onClick={() => updateStatus(order._id, "rejected")}
                      >
                        Reject
                      </button>
                    </>
                  )}

                  <button
                    onClick={() =>
                      navigate(`/admin/user-history/${order.user?._id}`)
                    }
                  >
                    View History
                  </button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default List;
