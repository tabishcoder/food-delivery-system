import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./ManageCoupons.css";

const emptyForm = {
  code: "",
  applyPriceDiscount: true,
  applyDeliveryDiscount: false,
  firstOrderOnly: false,
  valueType: "percent",
  discountValue: "",
  description: "",
  expiresAt: "",
};

// eslint-disable-next-line react/prop-types -- router passes url
const ManageCoupons = ({ url }) => {
  const { token, admin } = useContext(StoreContext);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const headers = { headers: { token } };

  const fetchList = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/admin/coupons`, headers);
      if (res.data.success) setList(res.data.data || []);
    } catch {
      toast.error("Failed to load coupons");
    } finally {
      setLoading(false);
    }
  }, [token, url]);

  useEffect(() => {
    if (admin && token) fetchList();
  }, [admin, token, fetchList]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const dv = Number(form.discountValue);
    if (!form.code.trim() || form.code.trim().length < 3) {
      toast.error("Code must be at least 3 characters");
      return;
    }
    if (!form.applyPriceDiscount && !form.applyDeliveryDiscount) {
      toast.error("Select at least one discount target (price and/or delivery)");
      return;
    }
    if (!Number.isFinite(dv) || dv <= 0) {
      toast.error("Enter a valid discount value");
      return;
    }
    try {
      setSaving(true);
      await axios.post(
        `${url}/api/admin/coupons`,
        {
          code: form.code.trim(),
          applyPriceDiscount: Boolean(form.applyPriceDiscount),
          applyDeliveryDiscount: Boolean(form.applyDeliveryDiscount),
          firstOrderOnly: Boolean(form.firstOrderOnly),
          valueType: form.valueType,
          discountValue: dv,
          description: form.description,
          expiresAt: form.expiresAt || undefined,
        },
        headers,
      );
      toast.success("Coupon created");
      setForm(emptyForm);
      fetchList();
    } catch (err) {
      toast.error(err.response?.data?.message || "Create failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (id, next) => {
    try {
      await axios.patch(
        `${url}/api/admin/coupons/${id}`,
        { isActive: next },
        headers,
      );
      toast.success(next ? "Coupon enabled" : "Coupon disabled");
      fetchList();
    } catch {
      toast.error("Update failed");
    }
  };

  return (
    <div className="manage-coupons">
      <h1 className="manage-coupons__title">Coupons</h1>
      <p className="manage-coupons__lead">
        Create marketing codes, track usage and discount given. Coupons are never
        deleted—disable them instead.
      </p>

      <section className="manage-coupons__panel">
        <h2>New coupon</h2>
        <form className="manage-coupons__form" onSubmit={handleCreate}>
          <label>
            Code
            <input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="WELCOME10"
              maxLength={32}
              required
            />
          </label>
          <label>
            Applies to
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, paddingTop: 6 }}>
              <label style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.applyPriceDiscount)}
                  onChange={(e) =>
                    setForm({ ...form, applyPriceDiscount: e.target.checked })
                  }
                />
                Off order value
              </label>
              <label style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.applyDeliveryDiscount)}
                  onChange={(e) =>
                    setForm({ ...form, applyDeliveryDiscount: e.target.checked })
                  }
                />
                Off delivery fee
              </label>
              <label style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={Boolean(form.firstOrderOnly)}
                  onChange={(e) =>
                    setForm({ ...form, firstOrderOnly: e.target.checked })
                  }
                />
                First order only
              </label>
            </div>
          </label>
          <label>
            Value type
            <select
              value={form.valueType}
              onChange={(e) => setForm({ ...form, valueType: e.target.value })}
            >
              <option value="percent">Percent</option>
              <option value="fixed">Fixed Rs</option>
            </select>
          </label>
          <label>
            {form.valueType === "percent" ? "Percent off" : "Amount (Rs)"}
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.discountValue}
              onChange={(e) =>
                setForm({ ...form, discountValue: e.target.value })
              }
              required
            />
          </label>
          <label>
            Description (internal)
            <input
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              maxLength={500}
            />
          </label>
          <label>
            Expires (optional)
            <input
              type="datetime-local"
              value={form.expiresAt}
              onChange={(e) =>
                setForm({ ...form, expiresAt: e.target.value })
              }
            />
          </label>
          <button type="submit" className="manage-coupons__btn" disabled={saving}>
            {saving ? "Saving…" : "Create coupon"}
          </button>
        </form>
      </section>

      <section className="manage-coupons__panel">
        <h2>All coupons</h2>
        {loading ? (
          <p>Loading…</p>
        ) : list.length === 0 ? (
          <p>No coupons yet.</p>
        ) : (
          <div className="manage-coupons__table-wrap">
            <table className="manage-coupons__table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Type</th>
                  <th>Value</th>
                  <th>Active</th>
                  <th>Uses (doc)</th>
                  <th>Discount given (doc)</th>
                  <th>Orders (DB)</th>
                  <th>Unique users</th>
                  <th>Revenue (post-coupon)</th>
                  <th>Expires</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <strong>{c.code}</strong>
                    </td>
                    <td>
                      {c.applyPriceDiscount && c.applyDeliveryDiscount
                        ? "Price + Delivery"
                        : c.applyDeliveryDiscount
                          ? "Delivery"
                          : "Price"}
                      {c.firstOrderOnly ? " · First order only" : ""}
                    </td>
                    <td>
                      {c.valueType === "percent"
                        ? `${c.discountValue}%`
                        : `Rs ${c.discountValue}`}
                    </td>
                    <td>{c.isActive ? "Yes" : "No"}</td>
                    <td>{c.usageCount ?? 0}</td>
                    <td>Rs {c.totalDiscountGiven ?? 0}</td>
                    <td>{c.statsFromOrders?.orderCount ?? 0}</td>
                    <td>{c.statsFromOrders?.uniqueUserCount ?? 0}</td>
                    <td>Rs {c.statsFromOrders?.revenueAfterCoupon ?? 0}</td>
                    <td>
                      {c.expiresAt
                        ? new Date(c.expiresAt).toLocaleString()
                        : "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="manage-coupons__btn manage-coupons__btn--ghost"
                        onClick={() => toggleActive(c._id, !c.isActive)}
                      >
                        {c.isActive ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default ManageCoupons;
