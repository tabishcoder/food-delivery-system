import React, { useState } from "react";
import "./Navbar.css";
import { assets } from "../../assets/frontend_assets/assets";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useSelector, useDispatch } from "react-redux";
import { logout as logoutAction } from "../../redux/slices/authSlice";
import logo from "../../assets/frontend_assets/logo.jpg";
const Navbar = ({ setShowLogin }) => {
  const [menu, setMenu] = useState("home");
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const totalItemsCount = useSelector((state) => {
    const items = state.cart.cartItems;
    // Sum up all values (quantities) in the cartItems object
    return Object.values(items).reduce((acc, quantity) => acc + quantity, 0);
  });
  const totalCartAmount = useSelector((state) => {
    const items = state.cart.cartItems;
    const food = state.food.food_list;
    const dinner = state.food.currentDinner;
    let sum = 0;
    for (const id in items) {
      const item =
        food.find((f) => f._id === id) || dinner.find((f) => f._id === id);
      if (item) sum += item.price * items[id];
    }
    return sum;
  });

  const token = useSelector((state) => state.auth.token);

  const logout = () => {
    localStorage.removeItem("token");
    dispatch(logoutAction());
    toast.success("Logout Successfully");
    navigate("/");
     window.location.reload();
  };

  return (
    <nav className="navbar">
      <Link to="/" className="logo-container">
        <img
          src={logo}
          alt="logo"
          className="logo"
        />
      </Link>

      <ul className="navbar-menu">
        <Link
          to="/"
          onClick={() => setMenu("home")}
          className={menu === "home" ? "active" : ""}
        >
          Home
        </Link>

        <Link
          to="/menu"
          onClick={() => setMenu("menu")}
          className={menu === "menu" ? "active" : ""}
        >
          Dinner Menu
        </Link>

        <a
          href="#footer"
          onClick={() => setMenu("contact-us")}
          className={menu === "contact-us" ? "active" : ""}
        >
          Contact
        </a>
      </ul>

      <div className="navbar-right">
        <div className="navbar-cart">
          <Link to="/myorders">
            <img src={assets.fast_ship} alt="orders" />
          </Link>
          {totalCartAmount !== 0 && <div className="dot"></div>}
        </div>
        {/* Cart icon */}
        <div className="navbar-cart">
          <Link to="/cart">
            <img src={assets.orders_now} alt="cart" />
          </Link>
          {totalItemsCount > 0 && (
            <div className="cart-item-count">{totalItemsCount}</div>
          )}
        </div>

        {/* <div className="navbar-cart">
          <Link to="/notifications">
            <img src={assets.notification_icon} alt="place" />
          </Link>
          {totalCartAmount !== 0 && <div className="dot"></div>}
        </div> */}

        {/* Profile / Login */}
        {!token ? (
          <button className="login-btn" onClick={() => setShowLogin(true)}>
            Sign In
          </button>
        ) : (
          <div className="navbar-profile">
            <img src={assets.user} alt="profile" />
            <ul className="nav-profile-dropdown">
              <li onClick={() => navigate("/profile")}>
                <img src={assets.profile_icon} alt="" />
                <p>Profile</p>
              </li>
              <hr />
              <li onClick={() => navigate("/myorders")}>
                <img src={assets.bag_icon} alt="" />
                <p>Orders</p>
              </li>
              <hr />
              <li onClick={logout}>
                <img src={assets.logout_icon} alt="" />

                <p>Logout</p>
              </li>
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
