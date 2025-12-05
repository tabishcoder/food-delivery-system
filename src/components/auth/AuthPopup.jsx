import { useState, useContext } from "react";
import LoginForm from "./LoginForm";
import SignupForm from "./SignupForm";
import "./AuthPopup.css";
import { StoreContext } from "../../context/StoreContext";

const AuthPopup = ({ setShowLogin }) => {
  const { url, setToken } = useContext(StoreContext); // get setToken from context
  const [currentView, setCurrentView] = useState("login"); // "login" | "signup"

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
            setToken={setToken} // now defined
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
