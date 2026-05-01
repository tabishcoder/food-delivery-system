import { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./ConfigSettings.css";

// eslint-disable-next-line react/prop-types -- legacy page; router supplies `url`
const ConfigSettings = ({ url }) => {
  const { token } = useContext(StoreContext);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(false);

  const [areaForm, setAreaForm] = useState({
    _id: null,
    name: "",
    deliveryFee: 0,
    deliveryDiscountExceptFirstOrder: 0,
    deliveryDiscountFirstOrder: 0,
    firstOrderDiscountOnItems: 0,
    discountOnAllItemsExceptFirstOrder: 0,
    deliveryTime: "",
    deliveryTimeDinner: "",
    deliveryTimeLunch: "",
    orderClosingHour: 13,
    orderClosingMinute: 0,
    nextDinnerDisplayHour: 15,
    nextDinnerDisplayMinute: 0,
    showCurrDinner: true,
    dinnerPreviewClosesSameDay: false,
    dinnerPreviewOpensSameDay: true,
    lunchOrderClosingHour: 11,
    lunchOrderClosingMinute: 0,
    nextLunchDisplayHour: 13,
    nextLunchDisplayMinute: 0,
    showCurrLunch: true,
    lunchPreviewClosesSameDay: false,
    lunchPreviewOpensSameDay: true,
    announcementMessage: "", // ✅ NEW
    announcementActive: false, // ✅ NEW
  });

  const [isEditing, setIsEditing] = useState(false);
  const headers = { headers: { token } };

  /* ---------------- HELPERS ---------------- */
  const convertTo24 = (time12h) => {
    if (!time12h) return "00:00";
    const [time, modifier] = time12h.split(" ");
    let [hours, minutes] = time.split(":").map(Number);
    if (modifier === "PM" && hours < 12) hours += 12;
    if (modifier === "AM" && hours === 12) hours = 0;
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}`;
  };

  const format12Hour = (hours, minutes) => {
    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${hour12}:${minutes.toString().padStart(2, "0")} ${period}`;
  };

  const callApi = async (fn) => {
    try {
      setLoading(true);
      await fn();
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- FETCH AREAS ---------------- */
  const fetchAreas = async () => {
    // Fetch all areas (unblocked and blocked)
    const res = await axios.get(`${url}/api/user/areas`, headers);
    const blockedRes = await axios.get(`${url}/api/areas/blocked`, headers);
    setAreas([...res.data.areas, ...blockedRes.data.areas]);
  };

  useEffect(() => {
    if (token) {
      callApi(fetchAreas);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when admin token appears
  }, [token]);

  const handleNumber = (name, value, max = null) => {
    let num = Number(value);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (max !== null && num > max) num = max;
    setAreaForm((prev) => ({ ...prev, [name]: num }));
  };

  /* ---------------- ADD/UPDATE AREA ---------------- */
  const handleSaveArea = async () => {
    if (!areaForm.name.trim()) return toast.error("Area name is required");
    if (!areaForm.deliveryTime) return toast.error("Delivery time is required");
    if (areaForm.dinnerPreviewOpensSameDay !== false) {
      const dClose =
        Number(areaForm.orderClosingHour) * 60 +
        Number(areaForm.orderClosingMinute ?? 0);
      const dOpen =
        Number(areaForm.nextDinnerDisplayHour) * 60 +
        Number(areaForm.nextDinnerDisplayMinute ?? 0);
      if (dOpen <= dClose) {
        return toast.error(
          "Dinner preview open time must be after closing time (same-day open)."
        );
      }
    }
    if (areaForm.lunchPreviewOpensSameDay !== false) {
      const lClose =
        Number(areaForm.lunchOrderClosingHour) * 60 +
        Number(areaForm.lunchOrderClosingMinute ?? 0);
      const lOpen =
        Number(areaForm.nextLunchDisplayHour) * 60 +
        Number(areaForm.nextLunchDisplayMinute ?? 0);
      if (lOpen <= lClose) {
        return toast.error(
          "Lunch preview open time must be after closing time (same-day open)."
        );
      }
    }

    await callApi(async () => {
      // Flatten payload to match backend schema
      const areaPayload = {
        name: areaForm.name,
        deliveryFee: areaForm.deliveryFee,
        deliveryDiscountExceptFirstOrder:
          areaForm.deliveryDiscountExceptFirstOrder,
        deliveryDiscountFirstOrder: areaForm.deliveryDiscountFirstOrder,
        firstOrderDiscountOnItems: areaForm.firstOrderDiscountOnItems,
        discountOnAllItemsExceptFirstOrder:
          areaForm.discountOnAllItemsExceptFirstOrder,
        deliveryTime: areaForm.deliveryTime,
        deliveryTimeDinner: areaForm.deliveryTimeDinner,
        deliveryTimeLunch: areaForm.deliveryTimeLunch,
        orderClosingHour: Number(areaForm.orderClosingHour),
        orderClosingMinute: Number(areaForm.orderClosingMinute ?? 0),
        nextDinnerDisplayHour: Number(areaForm.nextDinnerDisplayHour),
        nextDinnerDisplayMinute: Number(areaForm.nextDinnerDisplayMinute ?? 0),
        showCurrDinner: Boolean(areaForm.showCurrDinner),
        dinnerPreviewClosesSameDay: Boolean(areaForm.dinnerPreviewClosesSameDay),
        dinnerPreviewOpensSameDay: Boolean(areaForm.dinnerPreviewOpensSameDay),
        lunchOrderClosingHour: Number(areaForm.lunchOrderClosingHour),
        lunchOrderClosingMinute: Number(areaForm.lunchOrderClosingMinute ?? 0),
        nextLunchDisplayHour: Number(areaForm.nextLunchDisplayHour),
        nextLunchDisplayMinute: Number(areaForm.nextLunchDisplayMinute ?? 0),
        showCurrLunch: Boolean(areaForm.showCurrLunch),
        lunchPreviewClosesSameDay: Boolean(areaForm.lunchPreviewClosesSameDay),
        lunchPreviewOpensSameDay: Boolean(areaForm.lunchPreviewOpensSameDay),
        announcementMessage: areaForm.announcementMessage, // flat field
        announcementActive: areaForm.announcementActive, // flat field
      };

      if (isEditing && areaForm._id) {
        await axios.patch(
          `${url}/api/areas/${areaForm._id}`,
          areaPayload,
          headers
        );
        toast.success("Area updated");
      } else {
        await axios.post(`${url}/api/areas`, areaPayload, headers);
        toast.success("Area added");
      }

      // Reset form
      setAreaForm({
        _id: null,
        name: "",
        deliveryFee: 0,
        deliveryDiscountExceptFirstOrder: 0,
        deliveryDiscountFirstOrder: 0,
        firstOrderDiscountOnItems: 0,
        discountOnAllItemsExceptFirstOrder: 0,
        deliveryTime: "",
        deliveryTimeDinner: "",
        deliveryTimeLunch: "",
        orderClosingHour: 13,
        orderClosingMinute: 0,
        nextDinnerDisplayHour: 15,
        nextDinnerDisplayMinute: 0,
        showCurrDinner: true,
        dinnerPreviewClosesSameDay: false,
        dinnerPreviewOpensSameDay: true,
        lunchOrderClosingHour: 11,
        lunchOrderClosingMinute: 0,
        nextLunchDisplayHour: 13,
        nextLunchDisplayMinute: 0,
        showCurrLunch: true,
        lunchPreviewClosesSameDay: false,
        lunchPreviewOpensSameDay: true,
        announcementMessage: "",
        announcementActive: false,
      });
      setIsEditing(false);
      fetchAreas();
    });
  };



  const handleEditArea = (area) => {
    setAreaForm({
      _id: area._id,
      name: area.name,
      deliveryFee: area.deliveryFee,
      deliveryDiscountExceptFirstOrder: area.deliveryDiscountExceptFirstOrder,
      deliveryDiscountFirstOrder: area.deliveryDiscountFirstOrder,
      firstOrderDiscountOnItems: area.firstOrderDiscountOnItems,
      discountOnAllItemsExceptFirstOrder:
        area.discountOnAllItemsExceptFirstOrder,
      deliveryTime: area.deliveryTime,
      deliveryTimeDinner: area.deliveryTimeDinner || "",
      deliveryTimeLunch: area.deliveryTimeLunch || "",
      orderClosingHour: Number.isFinite(Number(area.orderClosingHour))
        ? Number(area.orderClosingHour)
        : 13,
      orderClosingMinute: Number.isFinite(Number(area.orderClosingMinute))
        ? Number(area.orderClosingMinute)
        : 0,
      nextDinnerDisplayHour: Number.isFinite(Number(area.nextDinnerDisplayHour))
        ? Number(area.nextDinnerDisplayHour)
        : 15,
      nextDinnerDisplayMinute: Number.isFinite(
        Number(area.nextDinnerDisplayMinute),
      )
        ? Number(area.nextDinnerDisplayMinute)
        : 0,
      showCurrDinner: area.showCurrDinner !== false,
      dinnerPreviewClosesSameDay: area.dinnerPreviewClosesSameDay === true,
      dinnerPreviewOpensSameDay: area.dinnerPreviewOpensSameDay !== false,
      lunchOrderClosingHour: Number.isFinite(Number(area.lunchOrderClosingHour))
        ? Number(area.lunchOrderClosingHour)
        : 11,
      lunchOrderClosingMinute: Number.isFinite(Number(area.lunchOrderClosingMinute))
        ? Number(area.lunchOrderClosingMinute)
        : 0,
      nextLunchDisplayHour: Number.isFinite(Number(area.nextLunchDisplayHour))
        ? Number(area.nextLunchDisplayHour)
        : 13,
      nextLunchDisplayMinute: Number.isFinite(Number(area.nextLunchDisplayMinute))
        ? Number(area.nextLunchDisplayMinute)
        : 0,
      showCurrLunch: area.showCurrLunch !== false,
      lunchPreviewClosesSameDay: area.lunchPreviewClosesSameDay === true,
      lunchPreviewOpensSameDay: area.lunchPreviewOpensSameDay !== false,
      announcementMessage: area.announcementMessage || "", // flat field
      announcementActive: area.announcementActive || false, // flat field
    });
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };


  /* ---------------- TOGGLE BLOCK/UNBLOCK ---------------- */
  const handleToggleBlock = async (area) => {
    await callApi(async () => {
      await axios.patch(
        `${url}/api/areas/${area._id}/block`,
        { block: !area.isBlocked },
        headers
      );
      toast.success(!area.isBlocked ? "Area blocked" : "Area unblocked");
      fetchAreas();
    });
  };

  if (!token) return <p>Loading...</p>;

  return (
    <div
      className="config-settings"
      style={{ maxWidth: "700px", margin: "0 auto" }}
    >
      <h2>Admin Config Settings</h2>

      {/* Area Form */}
      <div className="section">
        <h3>{isEditing ? "Edit Area" : "Add New Area"}</h3>
        <label>
          Area Name:
          <input
            type="text"
            value={areaForm.name}
            onChange={(e) =>
              setAreaForm((prev) => ({ ...prev, name: e.target.value }))
            }
          />
        </label>

        <label>
          Delivery Fee:
          <input
            type="number"
            min="0"
            value={areaForm.deliveryFee}
            onChange={(e) => handleNumber("deliveryFee", e.target.value)}
          />
        </label>

        <label>
          Delivery Discount (Except First Order) %:
          <input
            type="number"
            min="0"
            max="100"
            value={areaForm.deliveryDiscountExceptFirstOrder}
            onChange={(e) =>
              handleNumber(
                "deliveryDiscountExceptFirstOrder",
                e.target.value,
                100
              )
            }
          />
        </label>

        <label>
          Delivery Discount (First Order) %:
          <input
            type="number"
            min="0"
            max="100"
            value={areaForm.deliveryDiscountFirstOrder}
            onChange={(e) =>
              handleNumber("deliveryDiscountFirstOrder", e.target.value, 100)
            }
          />
        </label>

        <label>
          First Order Discount on Items %:
          <input
            type="number"
            min="0"
            max="100"
            value={areaForm.firstOrderDiscountOnItems}
            onChange={(e) =>
              handleNumber("firstOrderDiscountOnItems", e.target.value, 100)
            }
          />
        </label>

        <label>
          Discount on All Items Except First Order %:
          <input
            type="number"
            min="0"
            max="100"
            value={areaForm.discountOnAllItemsExceptFirstOrder}
            onChange={(e) =>
              handleNumber(
                "discountOnAllItemsExceptFirstOrder",
                e.target.value,
                100
              )
            }
          />
        </label>

        <label>
          Default delivery time (fallback for both meals):
          <DatePicker
            selected={
              areaForm.deliveryTime
                ? new Date(`1970-01-01T${convertTo24(areaForm.deliveryTime)}`)
                : null
            }
            onChange={(date) => {
              if (!date) return;
              const formatted = format12Hour(
                date.getHours(),
                date.getMinutes()
              );
              setAreaForm((prev) => ({ ...prev, deliveryTime: formatted }));
            }}
            showTimeSelect
            showTimeSelectOnly
            timeIntervals={5}
            timeCaption="Time"
            dateFormat="h:mm aa"
            placeholderText="Select delivery time"
          />
        </label>

        <label>
          Dinner delivery time (optional):
          <DatePicker
            selected={
              areaForm.deliveryTimeDinner
                ? new Date(
                    `1970-01-01T${convertTo24(areaForm.deliveryTimeDinner)}`
                  )
                : null
            }
            onChange={(date) => {
              if (!date)
                return setAreaForm((prev) => ({
                  ...prev,
                  deliveryTimeDinner: "",
                }));
              const formatted = format12Hour(
                date.getHours(),
                date.getMinutes()
              );
              setAreaForm((prev) => ({ ...prev, deliveryTimeDinner: formatted }));
            }}
            showTimeSelect
            showTimeSelectOnly
            timeIntervals={5}
            timeCaption="Time"
            dateFormat="h:mm aa"
            placeholderText="Dinner-only slot"
            isClearable
          />
        </label>

        <label>
          Lunch delivery time (optional):
          <DatePicker
            selected={
              areaForm.deliveryTimeLunch
                ? new Date(
                    `1970-01-01T${convertTo24(areaForm.deliveryTimeLunch)}`
                  )
                : null
            }
            onChange={(date) => {
              if (!date)
                return setAreaForm((prev) => ({
                  ...prev,
                  deliveryTimeLunch: "",
                }));
              const formatted = format12Hour(
                date.getHours(),
                date.getMinutes()
              );
              setAreaForm((prev) => ({ ...prev, deliveryTimeLunch: formatted }));
            }}
            showTimeSelect
            showTimeSelectOnly
            timeIntervals={5}
            timeCaption="Time"
            dateFormat="h:mm aa"
            placeholderText="Lunch-only slot"
            isClearable
          />
        </label>

        <div className="section" style={{ padding: 0, border: "none" }}>
          <h3 style={{ marginTop: "10px" }}>Dinner schedule (per area)</h3>
          <label>
            Show dinner to customers:
            <input
              type="checkbox"
              checked={Boolean(areaForm.showCurrDinner)}
              onChange={(e) =>
                setAreaForm((prev) => ({
                  ...prev,
                  showCurrDinner: e.target.checked,
                }))
              }
            />
          </label>
          <label>
            Preview closes same day (close tonight):
            <input
              type="checkbox"
              checked={Boolean(areaForm.dinnerPreviewClosesSameDay)}
              onChange={(e) =>
                setAreaForm((prev) => ({
                  ...prev,
                  dinnerPreviewClosesSameDay: e.target.checked,
                }))
              }
            />
          </label>
          <label>
            Dinner order closing time (Pakistan):
            <DatePicker
              selected={(() => {
                const n = Number(areaForm.orderClosingHour);
                const hr = Number.isFinite(n) && n >= 0 && n <= 23 ? n : 13;
                const mn = Number(areaForm.orderClosingMinute);
                const min =
                  Number.isFinite(mn) && mn >= 0 && mn <= 59 ? mn : 0;
                return new Date(1970, 0, 1, hr, min, 0);
              })()}
              onChange={(date) =>
                setAreaForm((prev) => ({
                  ...prev,
                  orderClosingHour: date ? date.getHours() : 13,
                  orderClosingMinute: date ? date.getMinutes() : 0,
                }))
              }
              showTimeSelect
              showTimeSelectOnly
              timeIntervals={15}
              timeCaption="Time"
              dateFormat="h:mm aa"
              placeholderText="Closing time"
            />
          </label>
          <label>
            Next dinner display / preview time:
            <DatePicker
              selected={(() => {
                const n = Number(areaForm.nextDinnerDisplayHour);
                const hr = Number.isFinite(n) && n >= 0 && n <= 23 ? n : 15;
                const mn = Number(areaForm.nextDinnerDisplayMinute);
                const min =
                  Number.isFinite(mn) && mn >= 0 && mn <= 59 ? mn : 0;
                return new Date(1970, 0, 1, hr, min, 0);
              })()}
              onChange={(date) =>
                setAreaForm((prev) => ({
                  ...prev,
                  nextDinnerDisplayHour: date ? date.getHours() : 15,
                  nextDinnerDisplayMinute: date ? date.getMinutes() : 0,
                }))
              }
              showTimeSelect
              showTimeSelectOnly
              timeIntervals={15}
              timeCaption="Time"
              dateFormat="h:mm aa"
              placeholderText="Preview opens"
            />
          </label>
          <label>
            Preview opens same day (after close, still today in Pakistan):
            <input
              type="checkbox"
              checked={areaForm.dinnerPreviewOpensSameDay !== false}
              onChange={(e) =>
                setAreaForm((prev) => ({
                  ...prev,
                  dinnerPreviewOpensSameDay: e.target.checked,
                }))
              }
            />
          </label>
          <p className="config-hint" style={{ fontSize: "0.9em", marginTop: 4 }}>
            If unchecked, the preview hour above applies on the <strong>next</strong>{" "}
            Pakistan calendar day (e.g. close 10 PM, open 3 PM next day).
          </p>
        </div>

        <div className="section" style={{ padding: 0, border: "none" }}>
          <h3 style={{ marginTop: "10px" }}>Lunch schedule (per area)</h3>
          <label>
            Show lunch to customers:
            <input
              type="checkbox"
              checked={Boolean(areaForm.showCurrLunch)}
              onChange={(e) =>
                setAreaForm((prev) => ({
                  ...prev,
                  showCurrLunch: e.target.checked,
                }))
              }
            />
          </label>
          <label>
            Preview closes same day (close tonight):
            <input
              type="checkbox"
              checked={Boolean(areaForm.lunchPreviewClosesSameDay)}
              onChange={(e) =>
                setAreaForm((prev) => ({
                  ...prev,
                  lunchPreviewClosesSameDay: e.target.checked,
                }))
              }
            />
          </label>
          <label>
            Lunch order closing time (Pakistan):
            <DatePicker
              selected={(() => {
                const n = Number(areaForm.lunchOrderClosingHour);
                const hr = Number.isFinite(n) && n >= 0 && n <= 23 ? n : 11;
                const mn = Number(areaForm.lunchOrderClosingMinute);
                const min =
                  Number.isFinite(mn) && mn >= 0 && mn <= 59 ? mn : 0;
                return new Date(1970, 0, 1, hr, min, 0);
              })()}
              onChange={(date) =>
                setAreaForm((prev) => ({
                  ...prev,
                  lunchOrderClosingHour: date ? date.getHours() : 11,
                  lunchOrderClosingMinute: date ? date.getMinutes() : 0,
                }))
              }
              showTimeSelect
              showTimeSelectOnly
              timeIntervals={15}
              timeCaption="Time"
              dateFormat="h:mm aa"
              placeholderText="Closing time"
            />
          </label>
          <label>
            Next lunch display / preview time:
            <DatePicker
              selected={(() => {
                const n = Number(areaForm.nextLunchDisplayHour);
                const hr = Number.isFinite(n) && n >= 0 && n <= 23 ? n : 13;
                const mn = Number(areaForm.nextLunchDisplayMinute);
                const min =
                  Number.isFinite(mn) && mn >= 0 && mn <= 59 ? mn : 0;
                return new Date(1970, 0, 1, hr, min, 0);
              })()}
              onChange={(date) =>
                setAreaForm((prev) => ({
                  ...prev,
                  nextLunchDisplayHour: date ? date.getHours() : 13,
                  nextLunchDisplayMinute: date ? date.getMinutes() : 0,
                }))
              }
              showTimeSelect
              showTimeSelectOnly
              timeIntervals={15}
              timeCaption="Time"
              dateFormat="h:mm aa"
              placeholderText="Preview opens"
            />
          </label>
          <label>
            Preview opens same day (after close, still today in Pakistan):
            <input
              type="checkbox"
              checked={areaForm.lunchPreviewOpensSameDay !== false}
              onChange={(e) =>
                setAreaForm((prev) => ({
                  ...prev,
                  lunchPreviewOpensSameDay: e.target.checked,
                }))
              }
            />
          </label>
          <p className="config-hint" style={{ fontSize: "0.9em", marginTop: 4 }}>
            If unchecked, the preview hour above applies on the <strong>next</strong>{" "}
            Pakistan calendar day.
          </p>
        </div>

        <label>
          Announcement Message:
          <input
            type="text"
            value={areaForm.announcementMessage}
            onChange={(e) =>
              setAreaForm((prev) => ({
                ...prev,
                announcementMessage: e.target.value,
              }))
            }
            placeholder="Optional: Enter admin announcement"
          />
        </label>

        <label>
          Announcement Active:
          <input
            type="checkbox"
            checked={areaForm.announcementActive}
            onChange={(e) =>
              setAreaForm((prev) => ({
                ...prev,
                announcementActive: e.target.checked,
              }))
            }
          />
        </label>

        <button onClick={handleSaveArea} disabled={loading}>
          {isEditing ? "Update Area" : "Add Area"}
        </button>
      </div>

      {/* Existing Areas */}
      <div className="section">
        <h3>Existing Areas</h3>
        {areas.length === 0 ? (
          <p>No areas added yet.</p>
        ) : (
          areas.map((area) => (
            <div
              key={area._id}
              className="area-card"
              style={{
                border: "2px solid",
                borderColor: area.isBlocked ? "red" : "green",
                padding: "10px",
                marginBottom: "10px",
                backgroundColor: area.isBlocked ? "#ffe6e6" : "#e6ffe6",
              }}
            >
              <h4>
                {area.name}{" "}
                {area.isBlocked && (
                  <span style={{ color: "red", fontWeight: "bold" }}>
                    (Blocked)
                  </span>
                )}
              </h4>
              <p>Delivery Fee: {area.deliveryFee}</p>
              <p>
                Discount Except First Order:{" "}
                {area.deliveryDiscountExceptFirstOrder}%
              </p>
              <p>Discount First Order: {area.deliveryDiscountFirstOrder}%</p>
              <p>
                First Order Items Discount: {area.firstOrderDiscountOnItems}%
              </p>
              <p>
                Discount on All Items Except First Order:{" "}
                {area.discountOnAllItemsExceptFirstOrder}%
              </p>
              <p>Default delivery time: {area.deliveryTime}</p>
              {area.deliveryTimeDinner ? (
                <p>Dinner delivery time: {area.deliveryTimeDinner}</p>
              ) : null}
              {area.deliveryTimeLunch ? (
                <p>Lunch delivery time: {area.deliveryTimeLunch}</p>
              ) : null}
              <p>
                Dinner:{" "}
                {area.showCurrDinner === false ? "Hidden" : "Shown"} • Close{" "}
                {(() => {
                  const h = Number.isFinite(Number(area.orderClosingHour))
                    ? Number(area.orderClosingHour)
                    : 13;
                  const m = Number.isFinite(Number(area.orderClosingMinute))
                    ? Number(area.orderClosingMinute)
                    : 0;
                  return `${h}:${String(m).padStart(2, "0")}`;
                })()}{" "}
                • Next{" "}
                {(() => {
                  const h = Number.isFinite(Number(area.nextDinnerDisplayHour))
                    ? Number(area.nextDinnerDisplayHour)
                    : 15;
                  const m = Number.isFinite(Number(area.nextDinnerDisplayMinute))
                    ? Number(area.nextDinnerDisplayMinute)
                    : 0;
                  return `${h}:${String(m).padStart(2, "0")}`;
                })()}
                {" • PreviewClose "}
                {area.dinnerPreviewClosesSameDay === true ? "SameDay" : "Tomorrow"}
                {" • PreviewOpen "}
                {area.dinnerPreviewOpensSameDay !== false ? "SameDay" : "NextDay"}
              </p>
              <p>
                Lunch: {area.showCurrLunch === false ? "Hidden" : "Shown"} •
                Close{" "}
                {(() => {
                  const h = Number.isFinite(Number(area.lunchOrderClosingHour))
                    ? Number(area.lunchOrderClosingHour)
                    : 11;
                  const m = Number.isFinite(Number(area.lunchOrderClosingMinute))
                    ? Number(area.lunchOrderClosingMinute)
                    : 0;
                  return `${h}:${String(m).padStart(2, "0")}`;
                })()}{" "}
                • Next{" "}
                {(() => {
                  const h = Number.isFinite(Number(area.nextLunchDisplayHour))
                    ? Number(area.nextLunchDisplayHour)
                    : 13;
                  const m = Number.isFinite(Number(area.nextLunchDisplayMinute))
                    ? Number(area.nextLunchDisplayMinute)
                    : 0;
                  return `${h}:${String(m).padStart(2, "0")}`;
                })()}
                {" • PreviewClose "}
                {area.lunchPreviewClosesSameDay === true ? "SameDay" : "Tomorrow"}
                {" • PreviewOpen "}
                {area.lunchPreviewOpensSameDay !== false ? "SameDay" : "NextDay"}
              </p>
              {area.announcement?.message && (
                <p>
                  Announcement: {area.announcement.message}{" "}
                  {area.announcement.isActive && (
                    <span style={{ color: "green", fontWeight: "bold" }}>
                      (Active)
                    </span>
                  )}
                </p>
              )}

              <button onClick={() => handleEditArea(area)}>Edit</button>
              <button
                onClick={() => handleToggleBlock(area)}
                disabled={loading}
                style={{
                  backgroundColor: area.isBlocked ? "green" : "red",
                  color: "white",
                  marginLeft: "10px",
                }}
              >
                {area.isBlocked ? "Unblock" : "Block"}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ConfigSettings;
