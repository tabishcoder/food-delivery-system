import React from "react";
import { useNavigate } from "react-router-dom";
import "./Header.css"
const ModernHero = () => {
  const navigate = useNavigate();
  const whatsappNumber = "+923706027652";
  const waNo = "0370-6027652";
  const linkNumber = whatsappNumber.replace("+", "");

  return (
    <section className="hero-section">
      {/* Decorative floating circles */}
      <span className="hero-decor-circle"></span>
      <span className="hero-decor-circle2"></span>

      {/* Hero Content */}
      <div className="hero-content">
        <div className="badge">Welcome To__ گھر کا کھانا 🏠</div>

        <h1 className="hero-title">
          <span className="highlight">Fresh and Healthy</span>
        </h1>

        <p className="hero-subtitle">
          Enjoy healthy, delicious meals with <strong>Cash on Delivery</strong>{" "}
          convenience.
        </p>

        <button className="explore-btn" onClick={() => navigate("/menu")}>
          Explore Menu — Order Now
        </button>

        <a
          href={`https://wa.me/${linkNumber}?text=Hi! I'm interested in the Weekly Deals.`}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-section"
        >
          <span className="wa-text">For Weekly Deals / Any Help </span>
          <span className="wa-number">Contact us:{waNo}</span>
        </a>
      </div>
    </section>
  );
};

export default ModernHero;
