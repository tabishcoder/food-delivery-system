import React, { useState } from "react";
import "./Navbar.css";
import { assets } from "../../assets/frontend_assets/assets";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useSelector, useDispatch } from "react-redux";
import { logout as logoutAction } from "../../redux/slices/authSlice";

const Navbar = ({ setShowLogin }) => {
  const [menu, setMenu] = useState("home");
  const navigate = useNavigate();
  const dispatch = useDispatch();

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
  };

  return (
    <nav className="navbar">
      <Link to="/" className="logo-container">
        <img src="/public/logo.jpg" alt="logo" className="logo" />
      </Link>

      <ul className="navbar-menu">
        <Link
          to="/"
          onClick={() => setMenu("home")}
          className={menu === "home" ? "active" : ""}
        >
          Home
        </Link>

        <a
          href="#explore-menu"
          onClick={() => setMenu("menu")}
          className={menu === "menu" ? "active" : ""}
        >
          Dinner Menu
        </a>

        <a
          href="#footer"
          onClick={() => setMenu("contact-us")}
          className={menu === "contact-us" ? "active" : ""}
        >
          Contact
        </a>
      </ul>

      <div className="navbar-right">
        {/* Cart icon */}
        <div className="navbar-cart">
          <Link to="/cart">
            <img src={assets.basket_icon} alt="cart" />
          </Link>
          {totalCartAmount !== 0 && <div className="dot"></div>}
        </div>

        {/* Profile / Login */}
        {!token ? (
          <button className="login-btn" onClick={() => setShowLogin(true)}>
            Sign In
          </button>
        ) : (
          <div className="navbar-profile">
            <img src={assets.profile_icon} alt="profile" />
            <ul className="nav-profile-dropdown">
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
