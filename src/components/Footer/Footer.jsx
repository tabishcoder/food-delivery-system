import React from "react";
import { Link } from "react-router-dom";
import "./Footer.css";

const Footer = () => {
  return (
    <footer className="footer" id="footer">
      <div className="footer-container">
        {/* LEFT - Logo & Description */}
        <div className="footer-left">
          <h2 className="footer-logo">GharKaKhana</h2>
          <p className="footer-description">
            HomeMadeFoods – Homemade meals delivered straight to your hostel
            with love and care. Fresh, tasty, and affordable every day!
          </p>
        </div>

        {/* CENTER - Navigation Links */}
        <div className="footer-center">
          <h3>Quick Links</h3>
          <ul>
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to="/myorders">My Orders</Link>
            </li>
            <li>
              <Link to="/profile">Profile</Link>
            </li>
            <li>
              <Link to="/cart">Cart</Link>
            </li>
          </ul>
        </div>

        {/* RIGHT - Contact Info */}
        <div className="footer-right">
          <h3>Contact Us</h3>
          <ul>
            <li>
              <span>📞</span> +92 370 6027652
            </li>
            <li>
              <span>📧</span> gharkakhana768@gmail.com
            </li>
            <li>
              <span>🏠</span> Lahore, Pakistan
            </li>
          </ul>
        </div>
      </div>

      <hr className="footer-separator" />

      <div className="footer-bottom">
        <p className="footer-copy">
          &copy; {new Date().getFullYear()} <strong className="dev-link">GharKaKhana</strong>. All
          Rights Reserved.
        </p>
        <p className="footer-developer">
          Developed with ❤️ By{" "}
          <a
            
            className="dev-link"
          >
            Tabish Akhtar
          </a>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
