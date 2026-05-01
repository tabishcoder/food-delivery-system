import React from "react";
import { useNavigate } from "react-router-dom";
import "./Header.css";

/* eslint-disable react/prop-types -- Home provides hero callbacks */
const ModernHero = ({
  onStartOrdering,
  activeMeal = "dinner",
  orderingStarted = false,
  canStartOrdering = true,
  startOrderingDisabledReason = "",
}) => {
  const navigate = useNavigate();
  const whatsappNumber = "+923706027652";

  const getWhatsAppLink = (number) => {
    const cleaned = number.replace(/\D/g, "");
    return `https://wa.me/${cleaned}?text=Hi! I'm interested in the Weekly Deals.`;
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
          <button
            type="button"
            className={activeMeal === "dinner" && orderingStarted ? "btn-primary" : "btn-outline"}
            onClick={() => onStartOrdering?.("dinner")}
            disabled={!canStartOrdering}
          >
            Order Dinner
          </button>

          <button
            type="button"
            className={activeMeal === "lunch" && orderingStarted ? "btn-primary" : "btn-outline"}
            onClick={() => onStartOrdering?.("lunch")}
            disabled={!canStartOrdering}
          >
            Order Lunch
          </button>

          <button type="button" className="btn-outline" onClick={() => navigate("/menu")}>
            Weekly Menu
          </button>
        </div>

        {!canStartOrdering && startOrderingDisabledReason ? (
          <p className="hero-ordering-hint" role="note">
            {startOrderingDisabledReason}
          </p>
        ) : null}

        {/* WhatsApp Help */}
        <a
          href={getWhatsAppLink(whatsappNumber)}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-section"
        >
          <span className="wa-text">For Weekly Deals / Any Help</span>
          <span className="wa-number">WhatsApp: 0370-6027652</span>
        </a>
      </div>
    </section>
  );
};
/* eslint-enable react/prop-types */

export default ModernHero;
