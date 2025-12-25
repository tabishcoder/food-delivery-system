import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import OTPVerification from "./OTPVerification";

const SignupForm = ({ url, setShowLogin, setToken, setCurrentView }) => {
  const [data, setData] = useState({
    name: "",
    email: "",
    phone: "",
    area: "", // area name (UI)
    areaId: "", // area ObjectId (backend logic)
    password: "",
  });

  const [areas, setAreas] = useState([]);
  const [otpSent, setOtpSent] = useState(false);
  const [otpData, setOtpData] = useState({ email: "", otp: "" });

  // 🔹 Fetch areas
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const res = await axios.get(`${url}/api/user/areas`);
        if (res.data.success) {
          console.log(res.data.areas, "areas are:");
          setAreas(res.data.areas || []);
        } else {
          toast.error("Failed to load areas");
        }
      } catch (err) {
        console.error(err);
        toast.error("Unable to fetch area list");
      }
    };

    fetchAreas();
  }, [url]);

  // 🔹 Normal inputs
  const onChangeHandler = (e) =>
    setData({ ...data, [e.target.name]: e.target.value });

  // 🔹 Area dropdown handler (IMPORTANT)
  const handleAreaChange = (e) => {
    const selectedAreaId = e.target.value;
    const selectedArea = areas.find((a) => a._id === selectedAreaId);

    if (!selectedArea) return;

    setData((prev) => ({
      ...prev,
      areaId: selectedArea._id, // ✅ backend-safe
      area: selectedArea.name, // ✅ UI-friendly
    }));
  };

  // 🔹 Send OTP
  const sendOtp = async () => {
    const { name, email, phone, password, area, areaId } = data;

    if (!name || !email || !phone || !password || !area || !areaId) {
      toast.error("All fields including Area are required!");
      return;
    }

    try {
      const res = await axios.post(`${url}/api/user/send-otp`, data);

      if (res.data.success) {
        toast.success("OTP sent to your email");
        setOtpData({ email, otp: "" });
        setOtpSent(true);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to send OTP");
    }
  };

  const handleOtpVerified = (token) => {
    setToken(token);
    localStorage.setItem("token", token);
    toast.success("Account created successfully!");
    setShowLogin(false);
  };

  return !otpSent ? (
    <div className="auth-form">
      <h5
        style={{
          color: "orange",
          fontWeight: "bold",
          fontSize: "0.8rem",
          letterSpacing: "0.5px",
          textTransform: "uppercase",
          textAlign: "center"
        }}
      > Welcome To__
        گھر کا کھانا
      </h5>

      <h2>Create New Account</h2>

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

      {/* ✅ AREA DROPDOWN */}
      <select value={data.areaId} onChange={handleAreaChange}>
        <option value="">Select Area</option>
        {areas.map((a) => (
          <option key={a._id} value={a._id}>
            {a.name}
          </option>
        ))}
      </select>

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
      onVerified={handleOtpVerified}
    />
  );
};

export default SignupForm;
