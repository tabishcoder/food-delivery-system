import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import "./WeeklyDinnerMenu.css";

const WeeklyDinnerMenu = () => {
  const url = import.meta.env.VITE_API_URL;
  const [dinners, setDinners] = useState([]);
  const [loading, setLoading] = useState(false);

  const weekdayOrder = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  const fetchDinners = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${url}/api/menu/allMenus`);
      const allMenus = res.data.data || [];

      // Filter only dinner menus
      const dinnerMenus = allMenus.filter(
        (menu) => menu.meal.toLowerCase() === "dinner"
      );

      // Sort by weekday
      dinnerMenus.sort((a, b) => {
        return weekdayOrder.indexOf(a.day) - weekdayOrder.indexOf(b.day);
      });

      setDinners(dinnerMenus);
    } catch (err) {
      toast.error("Failed to fetch weekly dinner menus");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDinners();
  }, []);

  if (loading) return <p className="loading">Loading weekly dinner menus...</p>;
  if (!dinners.length)
    return <p className="no-dinners">No dinner menus available</p>;

  return (
    <section className="weekly-dinner-menu">
      <h2 className="page-title">🍽 Weekly Dinner Menu</h2>
      <div className="menu-table">
        {dinners.map((menu) => (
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
                {menu.items.map((item) => (
                  <tr key={item._id}>
                    <td>{item.name}</td>
                    <td>{item.description || "Fresh & delicious"}</td>
                    <td>{item.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </section>
  );
};

export default WeeklyDinnerMenu;
