import React, { useContext } from "react";
import "./Navbar.css";
import { assets } from "../../assets/assets";
import { StoreContext } from "../../context/StoreContext";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();
  const { token, admin, setAdmin, setToken } = useContext(StoreContext);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("admin");
    setToken("");
    setAdmin(false);
    toast.success("Logout Successfully");
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <img
          className="logo"
          src={assets.admin}
          alt="Logo"
          onClick={() => navigate("/")}
        />

        <div className="navbar-right">
          {token && admin ? (
            <p className="login-condition" onClick={logout}>
              Logout
            </p>
          ) : (
            <p className="login-condition" onClick={() => navigate("/")}>
              Login
            </p>
          )}
          <img className="profile" src={assets.profile_image} alt="Profile" />

          {/* <Link to="/ocr-dashboard">OCR_Temporary</Link>
          <Link to="/ocr-result">OCR_Results</Link> */}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
