import { Link } from "react-router-dom";
import { FaWhatsapp, FaInstagram, FaFacebookF } from "react-icons/fa";
import "./Footer.css";

const Footer = () => {
  return (
    <footer className="footer" id="footer">
      <div className="footer-container">
        <div className="footer-left">
          <h2 className="footer-logo">GharKaaKhana</h2>
          <p className="footer-description">
            Home-made delivered straight to your hostel with love and care.
            Fresh, tasty, and affordable every day!
          </p>
          <div className="footer-social">
            <a
              href="https://wa.me/923706027652"
              className="social-icon"
              aria-label="Chat on WhatsApp"
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaWhatsapp aria-hidden="true" />
            </a>
            <a
              href="https://instagram.com"
              className="social-icon"
              aria-label="Instagram"
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaInstagram aria-hidden="true" />
            </a>
            <a
              href="https://facebook.com"
              className="social-icon"
              aria-label="Facebook"
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaFacebookF aria-hidden="true" />
            </a>
          </div>
        </div>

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

        <div className="footer-right">
          <h3>Contact Us</h3>
          <ul>
            <li>
              <span aria-hidden="true">📞</span> +92 370 6027652
            </li>
            <li>
              <span aria-hidden="true">📧</span> gharkakhana768@gmail.com
            </li>
            <li>
              <span aria-hidden="true">🏠</span> Lahore, Pakistan
            </li>
          </ul>
        </div>
      </div>

      <hr className="footer-separator" />

      <div className="footer-bottom">
        <p className="footer-copy">
          &copy; {new Date().getFullYear()}{" "}
          <strong className="dev-link">GharKaaKhana</strong>. All Rights Reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
