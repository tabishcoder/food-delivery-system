import React from "react";
import "./Footer.css";
import { assets } from "../../assets/frontend_assets/assets";

const Footer = () => {
  return (
    <footer className="footer" id="footer">
      <div className="footer-container">
        {/* LEFT - Logo & Description */}
        <div className="footer-left">
          
          <p className="footer-description">
            HomeMadeFoods – Homemade foods delivered straight to your hostel
            with love and care. Fresh, tasty, and affordable meals every day!
          </p>
          
        </div>

        {/* CENTER - Navigation Links */}
        <div className="footer-center">
          <h2>Website Navigation</h2>
          <ul>
            <li>
              <a href="/">Home</a>
            </li>
            <li>
              <a href="/myorders">My Orders</a>
            </li>
            <li>
              <a href="/profile">Profile</a>
            </li>
            <li>
              <a href="/cart">Cart</a>
            </li>
          </ul>
        </div>

        {/* RIGHT - Contact Info */}
        <div className="footer-right">
          <h2>Contact Us</h2>
          <ul>
            <li>📞 03096358926</li>
            <li>📧 gharkakhana786@gmail.com</li>
            <li>🏠 Lahore, Pakistan</li>
          </ul>
        </div>
      </div>

      <hr className="footer-separator" />

      <p className="footer-copy">
        &copy; {new Date().getFullYear()} GharKaKhana - All Rights Reserved
      </p>
    </footer>
  );
};

export default Footer;
