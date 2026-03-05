import React from "react";
import "./Home.css";

const Home = () => {
  // Dummy click handlers
  const handleWhatsApp = () => {
    alert("This will open WhatsApp with custom message to inactive users.");
  };

  const handleAzureAnalytics = () => {
    alert("Azure Analytics data will show here.");
  };

  const handleMongoAnalytics = () => {
    alert("MongoDB Atlas Analytics data will show here.");
  };

  return (
    <div className="admin-home">
      <h1>Admin Dashboard</h1>

      <div className="analytics-grid">
        {/* Active Orders */}
        <div className="card">
          <h3>Active Orders Today</h3>
          <p className="value">42</p>
        </div>

        {/* Total Revenue */}
        <div className="card">
          <h3>Total Revenue Today</h3>
          <p className="value">Rs. 125,000</p>
        </div>

        {/* WhatsApp Contact */}
        <div className="card">
          <h3>Inactive Users</h3>
          <p className="value">15</p>
          <button onClick={handleWhatsApp}>Contact on WhatsApp</button>
        </div>

        {/* Advanced Analytics */}
        <div className="card">
          <h3>Advanced Analytics</h3>
          <p>Visual insights to make admin life easy.</p>
          <button onClick={handleAzureAnalytics}>Azure Analytics</button>
          <button onClick={handleMongoAnalytics}>MongoDB Analytics</button>
        </div>

        {/* Additional dummy analytics */}
        <div className="card">
          <h3>Top Selling Item</h3>
          <p className="value">Chicken Biryani</p>
        </div>

        <div className="card">
          <h3>Orders by Meal</h3>
          <p className="value">Breakfast: 10 | Lunch: 20 | Dinner: 12</p>
        </div>

        <div className="card">
          <h3>Average Order Value</h3>
          <p className="value">Rs. 2,980</p>
        </div>

        <div className="card">
          <h3>Pending Feedback</h3>
          <p className="value">8</p>
        </div>
      </div>
    </div>
  );
};

export default Home;
