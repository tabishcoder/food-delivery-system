import React, { useRef, useEffect, useState } from "react";
import "./Home.css";
import Header from "../../components/Header/Header";
import CurrentDinner from "../../components/CurrentDinner/CurrentDinner";
import CurrentLunch from "../../components/CurrentLunch/CurrentLunch";
import AnnouncementBanner from "../../components/AnnouncementBanner/AnnouncementBanner";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import GiveFeedback from "../../components/GiveFeedback/GiveFeedback";
import { setSelectedAreaId } from "../../redux/slices/areaSlice";

const Home = () => {
  const [orderingStarted, setOrderingStarted] = useState(false);
  const [homeMeal, setHomeMeal] = useState("dinner");

  // Redux
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const url = useSelector((state) => state.auth.backendUrl);
  const selectedAreaId = useSelector((state) => state.area.selectedAreaId);

  const [announcements, setAnnouncements] = useState([]);
  const [areas, setAreas] = useState([]);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const res = await axios.get(`${url}/api/user/announcements`, {
          headers: { token },
        });

        if (res.data?.show) {
          setAnnouncements(res.data.messages || []);
        } else {
          setAnnouncements([]);
        }
      } catch (error) {
        console.error("Failed to fetch announcements", error);
        setAnnouncements([]);
      }
    };

    if (token && url) fetchAnnouncements();
  }, [token, url]);

  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const res = await axios.get(`${url}/api/user/areas`);
        if (res.data?.success) {
          setAreas(res.data.areas || []);
        } else {
          setAreas([]);
        }
      } catch {
        setAreas([]);
      }
    };

    if (url) fetchAreas();
  }, [url]);

  // 🚫 Check if service is blocked
  const isServiceBlocked = announcements.some((msg) => msg.type === "blocked");

  const canStartOrdering =
    !isServiceBlocked && (Boolean(token) || Boolean(selectedAreaId));

  const startOrdering = (meal) => {
    if (!canStartOrdering) return;
    setOrderingStarted(true);
    setHomeMeal(meal);
  };

  // WhatsApp Support
  const phoneNumber = "923706027652";
  const message = "Hi! I want help with ...";

  return (
    <div className="home-container">
      <Header
        onStartOrdering={startOrdering}
        activeMeal={homeMeal}
        orderingStarted={orderingStarted}
        canStartOrdering={canStartOrdering}
        startOrderingDisabledReason={
          isServiceBlocked
            ? "Ordering is currently unavailable."
            : "Please select an area to view today’s menu."
        }
      />

      {/* 🔔 Announcements */}
      <AnnouncementBanner messages={announcements} />

      {!token && !selectedAreaId && (
        <div className="section" style={{ maxWidth: 900, margin: "0 auto" }}>
          <h3 style={{ marginBottom: 6 }}>Choose your delivery area</h3>
          <p className="section-hint" style={{ marginTop: 0 }}>
            Please select an area to see the correct lunch/dinner closing times and
            availability.
          </p>
          <select
            value={selectedAreaId}
            onChange={(e) => dispatch(setSelectedAreaId(e.target.value))}
            style={{ width: "100%", padding: 10, borderRadius: 8 }}
          >
            <option value="">Select Area</option>
            {areas.map((a) => (
              <option key={a._id} value={a._id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 🍽️ Today’s ordering flow (start from hero) */}
      {!isServiceBlocked && orderingStarted && (
        <>
          <div className="home-meal-tabs" role="tablist" aria-label="Meal">
            <button
              type="button"
              role="tab"
              aria-selected={homeMeal === "dinner"}
              className={`home-meal-tab ${homeMeal === "dinner" ? "active" : ""}`}
              onClick={() => setHomeMeal("dinner")}
            >
              Dinner
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={homeMeal === "lunch"}
              className={`home-meal-tab ${homeMeal === "lunch" ? "active" : ""}`}
              onClick={() => setHomeMeal("lunch")}
            >
              Lunch
            </button>
          </div>

          <div className="home-menu-box" data-active-meal={homeMeal}>
            <div
              className={`meal-pane ${
                homeMeal === "dinner" ? "is-active" : "is-hidden"
              }`}
            >
              <CurrentDinner />
            </div>

            <div
              className={`meal-pane ${
                homeMeal === "lunch" ? "is-active" : "is-hidden"
              }`}
            >
              <CurrentLunch />
            </div>
          </div>
        </>
      )}

      {/* 💬 WhatsApp Button */}
      <a
        href={`https://wa.me/${phoneNumber}?text=${encodeURIComponent(
          message
        )}`}
        className="whatsapp-float"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 32 32" className="whatsapp-icon">
          <path
            d="M16 0c-8.837 0-16 7.163-16 16 0 2.825.737 5.48 2.025 7.788l-2.025 7.412 7.561-1.989c2.312 1.21 4.93 1.902 7.712 1.902 8.837 0 16-7.163 16-16s-7.163-16-16-16zM16 29.333c-2.454 0-4.759-.64-6.764-1.758l-.485-.27-4.516 1.188 1.21-4.432-.296-.471c-1.243-1.979-1.939-4.306-1.939-6.793 0-7.352 5.981-13.333 13.333-13.333s13.333 5.981 13.333 13.333-5.981 13.333-13.333 13.333zM22.512 19.333c-.354-.177-2.094-1.033-2.419-1.151s-.561-.177-.797.177c-.236.354-.914 1.151-1.121 1.387s-.413.266-.767.089c-.354-.177-1.493-.551-2.844-1.757-1.051-.937-1.761-2.094-1.967-2.448s-.022-.546.155-.721c.159-.158.354-.413.531-.62s.236-.354.354-.59c.118-.236.059-.443-.03-.62s-.797-1.918-1.092-2.626c-.287-.689-.578-.596-.797-.607s-.443-.012-.679-.012-.62.089-.944.443c-.324.354-1.238 1.21-1.238 2.95s1.268 3.422 1.446 3.658c.177.236 2.495 3.81 6.044 5.341.844.364 1.503.581 2.016.744.848.269 1.62.231 2.23.14.68-.101 2.094-.856 2.389-1.682s.296-1.534.207-1.682c-.09-.148-.324-.236-.679-.413z"
            fill="currentColor"
          />
        </svg>
        <span className="tooltip">Chat with us</span>
      </a>

      <GiveFeedback />
    </div>
  );
};

export default Home;
