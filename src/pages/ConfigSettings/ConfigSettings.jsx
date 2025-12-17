import { useEffect, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { StoreContext } from "../../context/StoreContext";
import "./ConfigSettings.css";

const ConfigSettings = ({ url }) => {
  const { token } = useContext(StoreContext);
  const [config, setConfig] = useState(null);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(false);

  const [closingTime, setClosingTime] = useState({ hour: 1, period: "PM" });
  const [nextTime, setNextTime] = useState({ hour: 4, period: "PM" });

  const [areaForm, setAreaForm] = useState({
    _id: null,
    name: "",
    deliveryFee: 0,
    deliveryDiscountExceptFirstOrder: 0,
    deliveryDiscountFirstOrder: 0,
    firstOrderDiscountOnItems: 0,
    discountOnAllItemsExceptFirstOrder: 0,
  });

  const [isEditing, setIsEditing] = useState(false);

  const headers = { headers: { token } };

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

  /* ---------------- TIME HELPERS ---------------- */

  const to24Hour = ({ hour, period }) => {
    if (period === "AM") return hour === 12 ? 0 : hour;
    return hour === 12 ? 12 : hour + 12;
  };

  const to12Hour = (hour24) => {
    if (hour24 === 0) return { hour: 12, period: "AM" };
    if (hour24 === 12) return { hour: 12, period: "PM" };
    if (hour24 > 12) return { hour: hour24 - 12, period: "PM" };
    return { hour: hour24, period: "AM" };
  };

  /* ---------------- FETCH CONFIG ---------------- */

  const fetchConfig = async () => {
    const res = await axios.get(`${url}/api/config`, headers);
    const cfg = res.data.config;

    setConfig(cfg);
    setClosingTime(to12Hour(cfg.orderClosingHour));
    setNextTime(to12Hour(cfg.nextDinnerDisplayHour));
  };

  // Fetch areas
  const fetchAreas = async () => {
    const res = await axios.get(`${url}/api/user/areas`, headers);
    setAreas(res.data.areas);
  };

  useEffect(() => {
    if (token) {
      callApi(fetchConfig);
      callApi(fetchAreas);
    }
  }, [token]);

  // Numeric input handling
  const handleNumber = (name, value, max = null) => {
    let num = Number(value);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (max !== null && num > max) num = max;
    setAreaForm((prev) => ({ ...prev, [name]: num }));
  };


  const handleUpdateDinnerConfig = async () => {
    const closing24 = to24Hour(closingTime);
    const next24 = to24Hour(nextTime);

    if (next24 <= closing24) {
      toast.error("Next dinner display time must be after closing time");
      return;
    }

    if (next24 - closing24 < 1) {
      toast.error("There must be at least 1 hour gap");
      return;
    }

    await callApi(async () => {
      const res = await axios.patch(
        `${url}/api/config`,
        {
          orderClosingHour: closing24,
          nextDinnerDisplayHour: next24,
          showCurrDinner: config.showCurrDinner,
        },
        headers
      );

      setConfig(res.data.config);
      toast.success("Dinner configuration updated");
    });
  };
  // Save new area or update
  const handleSaveArea = async () => {
    if (!areaForm.name.trim()) return toast.error("Area name is required");

    await callApi(async () => {
      let res;
      if (isEditing && areaForm._id) {
        res = await axios.patch(
          `${url}/api/areas/${areaForm._id}`,
          areaForm,
          headers
        );
        toast.success("Area updated");
      } else {
        res = await axios.post(`${url}/api/areas`, areaForm, headers);
        toast.success("Area added");
      }

      setAreaForm({
        _id: null,
        name: "",
        deliveryFee: 0,
        deliveryDiscountExceptFirstOrder: 0,
        deliveryDiscountFirstOrder: 0,
        firstOrderDiscountOnItems: 0,
        discountOnAllItemsExceptFirstOrder: 0,
      });
      setIsEditing(false);
      fetchAreas();
    });
  };

  // Edit area
  const handleEditArea = (area) => {
    setAreaForm({ ...area });
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Delete area
  const handleDeleteArea = async (_id) => {
    await callApi(async () => {
      await axios.delete(`${url}/api/areas/${_id}`, headers);
      toast.success("Area deleted");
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
          <input
            type="number"
            min="0"
            max="23"
            value={config.orderClosingHour}
            onChange={(e) =>
              setConfig({ ...config, orderClosingHour: Number(e.target.value) })
            }
          />
        </label>

        <label>
          Next Dinner Display Hour:
          <input
            type="number"
            min="0"
            max="23"
            value={config.nextDinnerDisplayHour}
            onChange={(e) =>
              setConfig({
                ...config,
                nextDinnerDisplayHour: Number(e.target.value),
              })
            }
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

        <button onClick={handleSaveArea} disabled={loading}>
          {isEditing ? "Update Area" : "Add Area"}
        </button>
      </div>

      {/* Existing Areas */}
      <div className="section">
        <h3>Existing Areas</h3>

        {areas.length === 0 && <p>No areas added yet.</p>}

        {areas.map((area) => (
          <div key={area._id} className="area-card">
            <h4>{area.name}</h4>
            <p>Delivery Fee: {area.deliveryFee}</p>
            <p>
              Discount Except First Order:{" "}
              {area.deliveryDiscountExceptFirstOrder}%
            </p>
            <p>Discount First Order: {area.deliveryDiscountFirstOrder}%</p>
            <p>First Order Items Discount: {area.firstOrderDiscountOnItems}%</p>
            <p>
              Discount on All Items Except First Order:{" "}
              {area.discountOnAllItemsExceptFirstOrder}%
            </p>

            <button onClick={() => handleEditArea(area)}>Edit</button>
            <button
              onClick={() => handleDeleteArea(area._id)}
              disabled={loading}
            >
              Delete
            </button>
          </div>
        ))}
      </div>
      <div style={{ height: "400px", clear: "both", display: "block" }}>
        &nbsp;
      </div>
    </div>
  );
};

export default ConfigSettings;
