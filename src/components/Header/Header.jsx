import React from "react";
import { useNavigate } from "react-router-dom";
import "./Header.css";

const ModernHero = () => {
  const navigate = useNavigate();
  const whatsappNumber = "+923706027652";

  // Ensure the WhatsApp link is valid
  const getWhatsAppLink = (number) => {
    try {
      const cleaned = number.replace(/\D/g, ""); // remove any non-digit
      if (!cleaned) throw new Error("Invalid number");
      return `https://wa.me/${cleaned}?text=Hi! I'm interested in the Weekly Deals.`;
    } catch (err) {
      console.error("WhatsApp link error:", err);
      return "#";
    }
  };

  return (
    <section className="hero-section">
      {/* Decorative floating circles */}
      <span className="hero-decor-circle"></span>
      <span className="hero-decor-circle2"></span>

      {/* Hero Content */}
      <div className="hero-content">
        <div className="brand-badge">Welcome To 🏠 گھر کا کھانا</div>

        {/* <h1 className="hero-title">
          <span className="highlight">Fresh & Healthy</span> Meals
        </h1> */}

        <p className="hero-subtitle">
          Enjoy Fresh & Healthy food with <strong>Cash on Delivery</strong>{" "}
          convenience.
        </p>

        <button className="explore-btn" onClick={() => navigate("/menu")}>
          Explore Menu
        </button>

        <a
          href={getWhatsAppLink(whatsappNumber)}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-section"
        >
          <span className="wa-text">For Weekly Deals / Any Help</span>
          <span className="wa-number">Contact: 0370-6027652</span>
        </a>
      </div>
    </section>
  );
};

export default ModernHero;
