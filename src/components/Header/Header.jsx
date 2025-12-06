import React from "react";
import "./Header.css";

const Header = () => {
  return (
    <section className="hero-section">
      <div className="hero-content">
        <h1 className="hero-title">
          Homemade Food Delivered
          <span className="highlight"> to Your Hostel</span>
        </h1>

        <p className="hero-subtitle">
          Fresh, delicious meals with <b>Cash on Delivery</b>.
        </p>

        <div className="hero-buttons">
          <a href="#explore-menu" className="explore-btn">
            Explore Menu
          </a>
        </div>
      </div>

      <div className="hero-decor-circle"></div>
      <div className="hero-decor-circle2"></div>
    </section>
  );
};

export default Header;
