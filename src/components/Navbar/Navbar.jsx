import { useContext } from "react";
import "./Navbar.css";
import { assets } from "../../assets/assets";
import { StoreContext } from "../../context/StoreContext";
import { useAdminShell } from "../../context/AdminShellContext";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();
  const { token, admin, setAdmin, setToken } = useContext(StoreContext);
  const { mobileNavOpen, openMobileNav, closeMobileNav } = useAdminShell();

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("admin");
    setToken("");
    setAdmin(false);
    toast.success("Logout Successfully");
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        <div className="navbar-left">
          <button
            type="button"
            className="navbar-menu-toggle"
            aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileNavOpen}
            aria-controls="admin-sidebar"
            onClick={() => (mobileNavOpen ? closeMobileNav() : openMobileNav())}
          >
            <span className="navbar-menu-icon" aria-hidden="true" />
            <span className="navbar-menu-icon" aria-hidden="true" />
            <span className="navbar-menu-icon" aria-hidden="true" />
          </button>

          <Link to="/home" className="navbar-brand" aria-label="Admin dashboard home">
            <img className="logo" src={assets.admin} alt="" />
            <span className="navbar-brand-text">Ghar Ka Khana Admin</span>
          </Link>
        </div>

        <div className="navbar-right">
          {token && admin ? (
            <button type="button" className="navbar-logout" onClick={logout}>
              Log out
            </button>
          ) : (
            <button
              type="button"
              className="navbar-logout navbar-logout--muted"
              onClick={() => navigate("/login")}
            >
              Log in
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
