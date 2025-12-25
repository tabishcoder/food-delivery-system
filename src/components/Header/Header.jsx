import React from "react";
import { useNavigate } from "react-router-dom";

const ModernHero = () => {
  const navigate = useNavigate();
  const whatsappNumber = "+923706027652";
  const linkNumber = whatsappNumber.replace("+", "");

  return (
    <div className="page-wrapper">
      <style>
        {`
          .page-wrapper {
            font-family: 'Inter', system-ui, sans-serif;
            background-color: #FFF7F0;
            padding: 20px;
            display: flex;
            justify-content: center;
          }

          .hero-card {
            background: #FFFFFF;
            width: 100%;
            max-width: 480px;
            padding: 35px 24px;
            border-radius: 28px;
            text-align: center;
            box-shadow: 0 15px 35px rgba(252, 119, 2, 0.12);
            border: 1px solid rgba(252, 119, 2, 0.1);
          }

          .badge {
            background: #FFD9A6;
            color: #FC7702;
            padding: 5px 14px;
            border-radius: 50px;
            font-size: 0.7rem;
            font-weight: 800;
            text-transform: uppercase;
            display: inline-block;
            margin-bottom: 12px;
          }

          .hero-title {
            color: #2B2B2B;
            font-size: 1.8rem;
            font-weight: 900;
            line-height: 1.2;
            margin: 0 0 10px 0;
          }

          .hero-title span { color: #FC7702; }

          .hero-subtitle {
            color: #5f5f5f;
            font-size: 0.95rem;
            margin-bottom: 25px;
          }

          .main-btn {
            background: #FC7702;
            color: #FFFFFF;
            width: 100%;
            padding: 16px;
            font-size: 1.05rem;
            font-weight: 700;
            border: none;
            border-radius: 14px;
            cursor: pointer;
            transition: transform 0.2s, background 0.2s;
            box-shadow: 0 8px 20px rgba(252, 119, 2, 0.25);
            margin-bottom: 20px;
          }

          .main-btn:hover {
            background: #FFB85F;
            transform: translateY(-2px);
          }

          .wa-section {
            background: #f0fff4;
            padding: 14px;
            border-radius: 14px;
            border: 1.5px solid #25D366;
            text-decoration: none;
            display: block;
            transition: all 0.2s;
          }

          .wa-section:hover {
            background: #FFFFFF;
            box-shadow: 0 5px 15px rgba(37, 211, 102, 0.2);
            transform: scale(1.02);
          }

          .wa-text {
            color: #2B2B2B;
            font-size: 0.85rem;
            font-weight: 600;
            display: block;
          }

          .wa-number {
            color: #128C7E;
            font-size: 1.1rem;
            font-weight: 800;
          }

          @media (max-width: 480px) {
            .hero-card { padding: 25px 18px; }
            .hero-title { font-size: 1.6rem; }
            .hero-subtitle { font-size: 0.85rem; }
          }
        `}
      </style>

      <div className="hero-card">
        <div className="badge">Welcome To__ گھر کا کھانا 🏠</div>

        <h1 className="hero-title">
          <span>Fresh and Healthy</span>
        </h1>

        <p className="hero-subtitle">
          Enjoy healthy, delicious meals with <br />
          <strong>Cash on Delivery</strong> convenience.
        </p>

        <button className="main-btn" onClick={() => navigate("/menu")}>
          Explore Menu — Order Now
        </button>

        <a
          href={`https://wa.me/${linkNumber}?text=Hi! I'm interested in the Weekly Deals.`}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-section"
        >
          <span className="wa-text">For Weekly Deals (4 & 6 Days)</span>
          <span className="wa-number">🟢Contact: {whatsappNumber}</span>
        </a>
      </div>
    </div>
  );
};

export default ModernHero;
