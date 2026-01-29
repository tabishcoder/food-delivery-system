import React from "react";
import { useNavigate } from "react-router-dom";
import "./Header.css";

const ModernHero = () => {
  const navigate = useNavigate();
  const whatsappNumber = "+923706027652";

  const getWhatsAppLink = (number) => {
    const cleaned = number.replace(/\D/g, "");
    return `https://wa.me/${cleaned}?text=Hi! I'm interested in the Weekly Deals.`;
  };

  // Smooth scroll slightly down
  const scrollToTodayMenu = () => {
    window.scrollBy({
      top: 420,
      behavior: "smooth",
    });
  };

  return (
    <section className="hero-section">
      <span className="hero-decor-circle"></span>
      <span className="hero-decor-circle2"></span>

      <div className="hero-content">
        {/* Brand Text */}
        <p className="welcome-text">Welcome To</p>
        <h1 className="brand-name">
          Ghar Kaa <span>Khana</span>
        </h1>

        <p className="hero-subtitle">
          Enjoy Fresh & Healthy food with <strong>Cash on Delivery</strong>{" "}
          convenience.
        </p>

        {/* Buttons */}
        <div className="hero-buttons">
          <button className="btn-outline" onClick={scrollToTodayMenu}>
            Today’s Menu
          </button>

          <button className="btn-primary" onClick={() => navigate("/menu")}>
            Weekly Menu
          </button>
        </div>

        {/* WhatsApp Help */}
        {/* <a
          href={getWhatsAppLink(whatsappNumber)}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-section"
        >
          <span className="wa-text">For Weekly Deals / Any Help</span>
          <span className="wa-number">WhatsApp: 0370-6027652</span>
        </a> */}
      </div>
    </section>
  );
};

export default ModernHero;
