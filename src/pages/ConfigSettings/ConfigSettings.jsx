import { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./ConfigSettings.css";

const ConfigSettings = ({ url }) => {
  const { token } = useContext(StoreContext);
  const [config, setConfig] = useState(null);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(false);

  const [closingTime, setClosingTime] = useState(null);
  const [nextTime, setNextTime] = useState(null);

  const [areaForm, setAreaForm] = useState({
    _id: null,
    name: "",
    deliveryFee: 0,
    deliveryDiscountExceptFirstOrder: 0,
    deliveryDiscountFirstOrder: 0,
    firstOrderDiscountOnItems: 0,
    discountOnAllItemsExceptFirstOrder: 0,
    deliveryTime: "",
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

  /* ---------------- FETCH CONFIG & AREAS ---------------- */
  const fetchConfig = async () => {
    const res = await axios.get(`${url}/api/config`, headers);
    const cfg = res.data.config;

    setConfig(cfg);
    setClosingTime(
      new Date(
        `1970-01-01T${cfg.orderClosingHour.toString().padStart(2, "0")}:00`
      )
    );
    setNextTime(
      new Date(
        `1970-01-01T${cfg.nextDinnerDisplayHour.toString().padStart(2, "0")}:00`
      )
    );
  };

  const fetchAreas = async () => {
    // Fetch all areas (unblocked and blocked)
    const res = await axios.get(`${url}/api/user/areas`, headers);
    const blockedRes = await axios.get(`${url}/api/areas/blocked`, headers);
    setAreas([...res.data.areas, ...blockedRes.data.areas]);
  };

  useEffect(() => {
    if (token) {
      callApi(fetchConfig);
      callApi(fetchAreas);
    }
  }, [token]);

  const handleNumber = (name, value, max = null) => {
    let num = Number(value);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (max !== null && num > max) num = max;
    setAreaForm((prev) => ({ ...prev, [name]: num }));
  };

  /* ---------------- UPDATE DINNER CONFIG ---------------- */
  const handleUpdateDinnerConfig = async () => {
    if (!closingTime || !nextTime) {
      return toast.error("Please select valid closing and next display times");
    }
    const closingHour = closingTime.getHours();
    const nextHour = nextTime.getHours();
    if (nextHour <= closingHour) {
      return toast.error("Next dinner display time must be after closing time");
    }

    await callApi(async () => {
      const res = await axios.patch(
        `${url}/api/config`,
        {
          orderClosingHour: closingHour,
          nextDinnerDisplayHour: nextHour,
          showCurrDinner: config.showCurrDinner,
        },
        headers
      );
      setConfig(res.data.config);
      toast.success("Dinner configuration updated");
    });
  };

  /* ---------------- ADD/UPDATE AREA ---------------- */
  const handleSaveArea = async () => {
    if (!areaForm.name.trim()) return toast.error("Area name is required");
    if (!areaForm.deliveryTime) return toast.error("Delivery time is required");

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
        announcementMessage: areaForm.announcementMessage, // flat field
        announcementActive: areaForm.announcementActive, // flat field
      };

      let res;
      if (isEditing && areaForm._id) {
        res = await axios.patch(
          `${url}/api/areas/${areaForm._id}`,
          areaPayload,
          headers
        );
        toast.success("Area updated");
      } else {
        res = await axios.post(`${url}/api/areas`, areaPayload, headers);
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

  if (!config) return <p>Loading...</p>;

  return (
    <div
      className="config-settings"
      style={{ maxWidth: "700px", margin: "0 auto" }}
    >
      <h2>Admin Config Settings</h2>

      {/* Dinner Config */}
      <div className="section">
        <h3>Dinner Config</h3>
        <label>
          Order Closing Hour:
          <DatePicker
            selected={closingTime}
            onChange={(date) => setClosingTime(date)}
            showTimeSelect
            showTimeSelectOnly
            timeIntervals={60}
            timeCaption="Time"
            dateFormat="h:mm aa"
            placeholderText="Select closing time"
          />
        </label>

        <label>
          Next Dinner Display Hour:
          <DatePicker
            selected={nextTime}
            onChange={(date) => setNextTime(date)}
            showTimeSelect
            showTimeSelectOnly
            timeIntervals={60}
            timeCaption="Time"
            dateFormat="h:mm aa"
            placeholderText="Select next display time"
          />
        </label>

        <label>
          Show Current Dinner:
          <input
            type="checkbox"
            checked={config.showCurrDinner}
            onChange={(e) =>
              setConfig({ ...config, showCurrDinner: e.target.checked })
            }
          />
        </label>

        <button onClick={handleUpdateDinnerConfig} disabled={loading}>
          Update Dinner Config
        </button>
      </div>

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
          Delivery Time:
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
              <p>Delivery Time: {area.deliveryTime}</p>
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
