import { useContext, useState } from "react";
import "./Navbar.css";
import { assets } from "../../assets/assets";
import { StoreContext } from "../../context/StoreContext";
import { useAdminShell } from "../../context/AdminShellContext";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { ConfirmDialog } from "../ConfirmDialog/ConfirmDialog";

const Navbar = () => {
  const navigate = useNavigate();
  const { token, admin, setAdmin, setToken } = useContext(StoreContext);
  const { mobileNavOpen, openMobileNav, closeMobileNav } = useAdminShell();
  const [showConfirmRevoke, setShowConfirmRevoke] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const url = import.meta.env.VITE_BACKEND_URL;

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("admin");
    setToken("");
    setAdmin(false);
    toast.success("Logout Successfully");
    navigate("/");
  };

  const handleRevokeAllTokens = async () => {
    setRevoking(true);
    try {
      const response = await axios.post(
        `${url}/api/admin/revoke-all-tokens`,
        {},
        { headers: { token } }
      );
      toast.success(`${response.data.adminsAffected} admin token(s) revoked`);
      setShowConfirmRevoke(false);
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to revoke tokens");
    } finally {
      setRevoking(false);
    }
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
            <>
              <button
                type="button"
                className="navbar-revoke"
                onClick={() => setShowConfirmRevoke(true)}
                disabled={revoking}
                title="Revoke all admin tokens"
              >
                {revoking ? "Revoking..." : "Revoke All Tokens"}
              </button>
              <button type="button" className="navbar-logout" onClick={logout}>
                Log out
              </button>
            </>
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

      {showConfirmRevoke && (
        <ConfirmDialog
          open={true}
          title="Revoke All Admin Tokens?"
          message="This will log out all admin users. Are you sure?"
          onConfirm={handleRevokeAllTokens}
          onCancel={() => setShowConfirmRevoke(false)}
          confirmText="Revoke"
          cancelText="Cancel"
          variant="primary"
          confirmDisabled={revoking}
        />
      )}
    </header>
  );
};

export default Navbar;
