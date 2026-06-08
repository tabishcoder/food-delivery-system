import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { toast } from "sonner";
import "./WeeklyDinnerMenu.css";

const weekdayOrder = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/**
 * @param {{ mealSlug?: "dinner" | "lunch", title?: string, emoji?: string }} props
 */
const WeeklyDinnerMenu = ({
  mealSlug = "dinner",
  title,
  emoji,
}) => {
  const url = import.meta.env.VITE_API_URL;
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(false);

  const display = useMemo(() => {
    if (mealSlug === "lunch") {
      return {
        title: title || "Weekly Lunch Menu",
        emoji: emoji || "🥪",
        empty: "No lunch menus available",
        loadError: "Failed to fetch weekly lunch menus",
      };
    }
    return {
      title: title || "Weekly Dinner Menu",
      emoji: emoji || "🍽",
      empty: "No dinner menus available",
      loadError: "Failed to fetch weekly dinner menus",
    };
  }, [mealSlug, title, emoji]);

  useEffect(() => {
    const fetchMenus = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`${url}/api/menu/allMenus`);
        const allMenus = res.data.data || [];

        const filtered = allMenus.filter(
          (menu) => menu.meal.toLowerCase() === mealSlug.toLowerCase()
        );

        filtered.sort(
          (a, b) => weekdayOrder.indexOf(a.day) - weekdayOrder.indexOf(b.day)
        );

        setMenus(filtered);
      } catch {
        toast.error(
          mealSlug === "lunch"
            ? "Failed to fetch weekly lunch menus"
            : "Failed to fetch weekly dinner menus"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMenus();
  }, [url, mealSlug]);

  if (loading) {
    return (
      <p className="loading">Loading weekly {mealSlug} menus...</p>
    );
  }

  if (!menus.length)
    return <p className="no-dinners">{display.empty}</p>;

  return (
    <section className="weekly-dinner-menu">
      <h2 className="page-title">
        {display.emoji} {display.title}
      </h2>
      <div className="menu-table">
        {menus.map((menu) => (
          <div key={menu._id} className="day-menu">
            <h3 className="day-title">{menu.day}</h3>
            <table>
              <thead>
                <tr>
                  <th>Dish</th>
                  <th>Description</th>
                  <th>Price (Rs)</th>
                </tr>
              </thead>
              <tbody>
                {menu.items?.length ? (
                  menu.items.map((item) => (
                    <tr key={item._id}>
                      <td>{item.name}</td>
                      <td>{item.description || "Fresh & delicious"}</td>
                      <td>{item.price}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} style={{ textAlign: "center", opacity: 0.75 }}>
                      No items yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  );
};

export default WeeklyDinnerMenu;
