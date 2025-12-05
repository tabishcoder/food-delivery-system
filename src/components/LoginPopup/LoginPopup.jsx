import  { useContext, useState } from "react";
import "./LoginPopup.css";
import { assets } from "../../assets/frontend_assets/assets";
import { StoreContext } from "../../context/StoreContext";
import axios from "axios";
import { toast } from "react-toastify";

const LoginPopup = ({ setShowLogin }) => {
  const { url, setToken } = useContext(StoreContext);

  const [currentState, setCurrentState] = useState("Login");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

  const [data, setData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });

  const onChangeHandler = (event) => {
    const name = event.target.name;
    const value = event.target.value;
    setData((prev) => ({ ...prev, [name]: value }));
  };

  // -----------------------
  // SEND OTP (Signup Step 1)
  // -----------------------
  const sendOtp = async () => {
    try {
      const res = await axios.post(url + "/api/user/send-otp", data);
      if (res.data.success) {
        toast.success("OTP sent to your WhatsApp");
        setOtpSent(true);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error("Failed to send OTP");
    }
  };

  // -------------------------------------
  // VERIFY OTP + CREATE ACCOUNT (Signup)
  // -------------------------------------
  const verifyOtp = async () => {
    try {
      const res = await axios.post(url + "/api/user/verify-otp", {
        email: data.email,
        otp: otp,
      });

      if (res.data.success) {
        setToken(res.data.token);
        localStorage.setItem("token", res.data.token);
        toast.success("Account created successfully!");
        setShowLogin(false);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error("OTP verification failed");
    }
  };

  // ------------------------
  // NORMAL LOGIN HANDLER
  // ------------------------
  const onLogin = async (event) => {
    event.preventDefault();

    const response = await axios.post(url + "/api/user/login", data);

    if (response.data.success) {
      setToken(response.data.token);
      localStorage.setItem("token", response.data.token);
      toast.success("Login Successful");
      setShowLogin(false);
    } else {
      toast.error(response.data.message);
    }
  };

  return (
    <div className="login-popup">
      <form
        onSubmit={
          currentState === "Login" ? onLogin : (e) => e.preventDefault()
        }
        className="login-popup-container"
      >
        <div className="login-popup-title">
          <h2>{currentState}</h2>
          <img
            onClick={() => setShowLogin(false)}
            src={assets.cross_icon}
            alt=""
          />
        </div>

        <div className="login-popup-inputs">
          {/* Name only in signup */}
          {currentState === "Sign Up" && (
            <>
              <input
                name="name"
                onChange={onChangeHandler}
                value={data.name}
                type="text"
                placeholder="Your name"
                required
              />

              <input
                name="phone"
                onChange={onChangeHandler}
                value={data.phone}
                type="text"
                placeholder="WhatsApp Number e.g. +923001234567"
                required
              />
            </>
          )}


          <input
            name="password"
            onChange={onChangeHandler}
            value={data.password}
            type="password"
            placeholder="Your password"
            required
          />

          {/* OTP field */}
          {currentState === "Sign Up" && otpSent && (
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
            />
          )}
        </div>

        {/* Button logic */}
        {currentState === "Login" ? (
          <button type="submit">Login</button>
        ) : !otpSent ? (
          <button type="button" onClick={sendOtp}>
            Send OTP
          </button>
        ) : (
          <button type="button" onClick={verifyOtp}>
            Verify & Create Account
          </button>
        )}

        <div className="login-popup-condition">
          <input type="checkbox" required />
          <p>By continuing, I agree to the terms & privacy policy.</p>
        </div>

        {currentState === "Login" ? (
          <p>
            Create an account?{" "}
            <span onClick={() => setCurrentState("Sign Up")}>Click here</span>
          </p>
        ) : (
          <p>
            Already have an account?{" "}
            <span onClick={() => setCurrentState("Login")}>Login here</span>
          </p>
        )}
      </form>
    </div>
  );
};

export default LoginPopup;
