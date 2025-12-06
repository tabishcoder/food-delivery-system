import { useState, useContext } from "react";
import LoginForm from "./LoginForm";
import SignupForm from "./SignupForm";
import "./AuthPopup.css";
import { useDispatch } from "react-redux";
import { setToken } from "../../redux/slices/authSlice";

const AuthPopup = ({ setShowLogin }) => {
  const dispatch = useDispatch();
  const [currentView, setCurrentView] = useState("login"); // "login" | "signup"
  const url = import.meta.env.VITE_API_URL || "http://localhost:4000";
  return (
    <div className="auth-popup">
      <div className="auth-popup-container">
        <span className="close-btn" onClick={() => setShowLogin(false)}>
          &times;
        </span>

        {currentView === "login" && (
          <LoginForm
            url={url}
            setShowLogin={setShowLogin}
            setCurrentView={setCurrentView}
          />
        )}
        {currentView === "signup" && (
          <SignupForm
            url={url}
            setShowLogin={setShowLogin}
            setToken={setToken} // now defined
            setCurrentView={setCurrentView}
          />
        )}
      </div>
    </div>
  );
};

export default AuthPopup;
