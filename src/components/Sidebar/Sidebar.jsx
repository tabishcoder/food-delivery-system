import "./Sidebar.css";
import { assets } from "../../assets/assets";
import { NavLink } from "react-router-dom";
import { useAdminShell } from "../../context/AdminShellContext";

const navClass = ({ isActive }) =>
  `sidebar-option${isActive ? " active" : ""}`;

const Sidebar = () => {
  const { mobileNavOpen, closeMobileNav } = useAdminShell();

  const handleNavClick = () => {
    if (window.matchMedia("(max-width: 900px)").matches) {
      closeMobileNav();
    }
  };

  return (
    <>
      {mobileNavOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close menu"
          onClick={closeMobileNav}
        />
      )}
      <aside
        id="admin-sidebar"
        className={`sidebar${mobileNavOpen ? " sidebar--open" : ""}`}
        aria-label="Main navigation"
      >
        <nav className="sidebar-options">
          <NavLink
            to="/home"
            className={navClass}
            onClick={handleNavClick}
          >
            <img src={assets.dashboard} alt="" aria-hidden="true" />
            <p>Dashboard</p>
          </NavLink>

          <NavLink to="/add" className={navClass} onClick={handleNavClick}>
            <img src={assets.add_icon} alt="" aria-hidden="true" />
            <p>Add Menu</p>
          </NavLink>

          <NavLink to="/users" className={navClass} onClick={handleNavClick}>
            <img src={assets.users} alt="" aria-hidden="true" />
            <p>Users</p>
          </NavLink>

          <NavLink to="/list" className={navClass} onClick={handleNavClick}>
            <img src={assets.order_icon} alt="" aria-hidden="true" />
            <p>List Orders</p>
          </NavLink>

          <NavLink to="/reviews" className={navClass} onClick={handleNavClick}>
            <img src={assets.star} alt="" aria-hidden="true" />
            <p>Reviews</p>
          </NavLink>

          <NavLink to="/coupons" className={navClass} onClick={handleNavClick}>
            <img src={assets.coupons} alt="" aria-hidden="true" />
            <p>Coupons</p>
          </NavLink>

          <NavLink
            to="/settings"
            className={navClass}
            onClick={handleNavClick}
          >
            <img src={assets.setting} alt="" aria-hidden="true" />
            <p>Settings</p>
          </NavLink>
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
