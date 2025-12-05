import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import OTPVerification from "./OTPVerification";

const SignupForm = ({ url, setShowLogin, setToken, setCurrentView }) => {
  const [data, setData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [otpSent, setOtpSent] = useState(false);
  const [otpData, setOtpData] = useState({ email: "", otp: "" });

  const onChangeHandler = (e) =>
    setData({ ...data, [e.target.name]: e.target.value });

  const sendOtp = async () => {
    if (!data.name || !data.email || !data.phone || !data.password) {
      toast.error("All fields are required!");
      return;
    }

    try {
      const res = await axios.post(`${url}/api/user/send-otp`, data);
      if (res.data.success) {
        toast.success("OTP sent to your email");
        setOtpData({ email: data.email, otp: "" }); // store email for verification
        setOtpSent(true);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      console.error("Send OTP error:", error.response?.data || error.message);
      toast.error("Failed to send OTP");
    }
  };

  const handleOtpVerified = (token) => {
    // store token in localStorage and parent context
    setToken(token);
    localStorage.setItem("token", token);
    toast.success("Account created successfully!");
    setShowLogin(false);
  };

  return !otpSent ? (
    <div className="auth-form">
      <h2>Sign Up</h2>
      <input
        name="name"
        placeholder="Your Name"
        value={data.name}
        onChange={onChangeHandler}
      />
      <input
        name="email"
        placeholder="Email"
        value={data.email}
        onChange={onChangeHandler}
      />
      <input
        name="phone"
        placeholder="Phone Number e.g. +923001234567"
        value={data.phone}
        onChange={onChangeHandler}
      />
      <input
        name="password"
        type="password"
        placeholder="Password"
        value={data.password}
        onChange={onChangeHandler}
      />
      <button onClick={sendOtp}>Send OTP</button>
      <p className="auth-link">
        Already have an account?{" "}
        <span onClick={() => setCurrentView("login")}>Login here</span>
      </p>
    </div>
  ) : (
    <OTPVerification
      otpData={otpData}
      url={url}
      onVerified={handleOtpVerified} // pass the callback correctly
    />
  );
};

export default SignupForm;
