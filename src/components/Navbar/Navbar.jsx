import { useState, useCallback, useEffect, useMemo } from "react";
import "./Navbar.css";
import { assets } from "../../assets/frontend_assets/assets";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useSelector, useDispatch } from "react-redux";
import { logout as logoutAction } from "../../redux/slices/authSlice";
import logo from "../../assets/frontend_assets/logo.jpg";

const CART_MEAL_TAB_KEY = "gk_cart_meal_tab";

const navLinkClass = ({ isActive }) => (isActive ? "active" : "");

/* eslint-disable react/prop-types -- parent passes setShowLogin from App */
const Navbar = ({ setShowLogin }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { dinnerQty, lunchQty, totalItemsCount } = useSelector((state) => {
    const dinner = Object.values(state.cart.cartItems || {}).reduce(
      (acc, quantity) => acc + quantity,
      0
    );
    const lunch = Object.values(state.cart.lunchCartItems || {}).reduce(
      (acc, quantity) => acc + quantity,
      0
    );
    return {
      dinnerQty: dinner,
      lunchQty: lunch,
      totalItemsCount: dinner + lunch,
    };
  });

  const cartHref = useMemo(() => {
    if (lunchQty > 0 && dinnerQty === 0) return "/cart?meal=lunch";
    if (dinnerQty > 0 && lunchQty === 0) return "/cart";
    try {
      if (sessionStorage.getItem(CART_MEAL_TAB_KEY) === "lunch") {
        return "/cart?meal=lunch";
      }
    } catch {
      /* ignore */
    }
    return "/cart";
  }, [lunchQty, dinnerQty]);

  const token = useSelector((state) => state.auth.token);

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") closeMobileMenu();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen, closeMobileMenu]);

  const logout = () => {
    localStorage.removeItem("token");
    dispatch(logoutAction());
    toast.success("Logout Successfully");
    navigate("/");
    window.location.reload();
  };

  return (
    <nav
      className="navbar"
      role="navigation"
      aria-label="Main navigation"
    >
      <Link to="/" className="logo-container" onClick={closeMobileMenu}>
        <img src={logo} alt="Ghar Ka Khana home" className="logo" />
      </Link>

      <ul className="navbar-menu">
        <li>
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
        </li>
        <li>
          <NavLink to="/menu" className={navLinkClass}>
            Weekly Menus
          </NavLink>
        </li>
        <li>
          <a href="#footer" className="navbar-contact-link">
            Contact
          </a>
        </li>
      </ul>

      <div
        className={`navbar-menu-mobile ${mobileMenuOpen ? "open" : ""}`}
        id="mobile-nav"
        aria-hidden={!mobileMenuOpen}
      >
        {mobileMenuOpen && (
          <button
            type="button"
            className="navbar-menu-mobile-backdrop"
            aria-label="Close menu"
            onClick={closeMobileMenu}
          />
        )}
        <div className="navbar-menu-mobile-inner">
          <NavLink to="/" className={navLinkClass} end onClick={closeMobileMenu}>
            Home
          </NavLink>
          <NavLink to="/menu" className={navLinkClass} onClick={closeMobileMenu}>
            Weekly Menus
          </NavLink>
          <a
            href="#footer"
            className="navbar-contact-link"
            onClick={closeMobileMenu}
          >
            Contact
          </a>
        </div>
      </div>

      <div className="navbar-right">
        <button
          type="button"
          className={`hamburger ${mobileMenuOpen ? "is-open" : ""}`}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMobileMenuOpen((o) => !o)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>

        <div className="navbar-cart">
          <Link to="/myorders" aria-label="My orders">
            <img src={assets.fast_ship} alt="" role="presentation" />
          </Link>
        </div>
        <div className="navbar-cart">
          <Link
            to={cartHref}
            aria-label={
              totalItemsCount > 0
                ? `Shopping cart — ${dinnerQty} dinner and ${lunchQty} lunch items (${totalItemsCount} total)`
                : "Shopping cart"
            }
          >
            <img src={assets.orders_now} alt="" role="presentation" />
          </Link>
          {totalItemsCount > 0 && (
            <div className="cart-item-count" aria-hidden="true">
              {totalItemsCount}
            </div>
          )}
        </div>

        {!token ? (
          <button
            type="button"
            className="login-btn"
            onClick={() => setShowLogin(true)}
          >
            Sign In
          </button>
        ) : (
          <div
            className="navbar-profile"
            tabIndex={0}
            aria-label="Account menu"
            aria-haspopup="true"
          >
            <img src={assets.user} alt="" aria-hidden="true" />
            <ul className="nav-profile-dropdown" role="menu">
              <li
                role="menuitem"
                tabIndex={0}
                onClick={() => navigate("/profile")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate("/profile");
                  }
                }}
              >
                <img src={assets.profile_icon} alt="" aria-hidden="true" />
                <p>Profile</p>
              </li>
              <hr />
              <li
                role="menuitem"
                tabIndex={0}
                onClick={() => navigate("/myorders")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate("/myorders");
                  }
                }}
              >
                <img src={assets.bag_icon} alt="" aria-hidden="true" />
                <p>Orders</p>
              </li>
              <hr />
              <li
                role="menuitem"
                tabIndex={0}
                onClick={logout}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    logout();
                  }
                }}
              >
                <img src={assets.logout_icon} alt="" aria-hidden="true" />
                <p>Logout</p>
              </li>
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
};

/* eslint-enable react/prop-types */

export default Navbar;
