import React, { useState } from "react";
import WeeklyDinnerMenu from "../../components/WeeklyDinnerMenu/WeeklyDinnerMenu";
import "../../pages/Home/Home.css";

const ExploreMenu = () => {
  const [weeklyMeal, setWeeklyMeal] = useState("dinner");

  return (
    <div className="explore-weekly-wrap" style={{ maxWidth: 1000, margin: "0 auto" }}>
      <div className="home-meal-tabs" role="tablist" aria-label="Weekly menu meal">
        <button
          type="button"
          role="tab"
          aria-selected={weeklyMeal === "dinner"}
          className={`home-meal-tab ${weeklyMeal === "dinner" ? "active" : ""}`}
          onClick={() => setWeeklyMeal("dinner")}
        >
          Dinner Menu
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={weeklyMeal === "lunch"}
          className={`home-meal-tab ${weeklyMeal === "lunch" ? "active" : ""}`}
          onClick={() => setWeeklyMeal("lunch")}
        >
          Lunch Menu
        </button>
      </div>
      {weeklyMeal === "dinner" ? (
        <WeeklyDinnerMenu mealSlug="dinner" />
      ) : (
        <WeeklyDinnerMenu mealSlug="lunch" />
      )}
    </div>
  );
};

export default ExploreMenu;
