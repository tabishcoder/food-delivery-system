import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import OTPVerification from "./OTPVerification";

const SignupForm = ({ url, setShowLogin, setCurrentView }) => {
  const [data, setData] = useState({
    name: "",
    email: "",
    phone: "",
    area: "", // UI snapshot
    areaId: "", // backend-safe ID
    password: "",
  });

  const [areas, setAreas] = useState([]);
  const [otpSent, setOtpSent] = useState(false);
  const [otpData, setOtpData] = useState({ email: "", otp: "" });
  const [sendingOtp, setSendingOtp] = useState(false); // 🔐 LOCK

  /* ================= FETCH AREAS ================= */
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const res = await axios.get(`${url}/api/user/areas`);
        if (res.data.success) {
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

  /* ================= INPUT HANDLERS ================= */
  const onChangeHandler = (e) =>
    setData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleAreaChange = (e) => {
    const selectedAreaId = e.target.value;
    const selectedArea = areas.find((a) => a._id === selectedAreaId);

    if (!selectedArea) return;

    setData((prev) => ({
      ...prev,
      areaId: selectedArea._id,
      area: selectedArea.name,
    }));
  };

  /* ================= SEND OTP ================= */
  const sendOtp = async () => {
    if (sendingOtp) return; // 🛑 HARD GUARD

    const { name, email, phone, password, area, areaId } = data;
    if (!name || !email || !phone || !password || !area || !areaId) {
      toast.error("All fields including Area are required!");
      return;
    }
    if(phone.length < 11 || phone.length > 15){
      toast.error("Please Enter Correct Phone Number")
      return;
    }

    try {
      setSendingOtp(true);

      const res = await axios.post(`${url}/api/user/send-otp`, data);

      if (res.data.success) {
        toast.success("OTP sent to your email");
        setOtpData({ email, otp: "" });
        setOtpSent(true);
      } else {
        toast.error(res.data.message || "Failed to send OTP");
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to send OTP");
    } finally {
      setSendingOtp(false);
    }
  };

  /* ================= RENDER ================= */
  return !otpSent ? (
    <div className="auth-form">
      <h5
        style={{
          color: "orange",
          fontWeight: "bold",
          fontSize: "0.8rem",
          letterSpacing: "0.5px",
          textTransform: "uppercase",
          textAlign: "center",
        }}
      >
        Welcome To__ گھر کا کھانا
      </h5>

      <h2>Create New Account</h2>

      <input
        name="name"
        placeholder="Your Name"
        value={data.name}
        onChange={onChangeHandler}
        disabled={sendingOtp}
      />

      <input
        name="email"
        placeholder="Email"
        value={data.email}
        onChange={onChangeHandler}
        disabled={sendingOtp}
      />

      <input
        name="phone"
        placeholder="Phone Number e.g. +923001234567"
        value={data.phone}
        onChange={onChangeHandler}
        disabled={sendingOtp}
      />

      {/* AREA DROPDOWN */}
      <select
        value={data.areaId}
        onChange={handleAreaChange}
        disabled={sendingOtp}
      >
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
        disabled={sendingOtp}
      />

      <button onClick={sendOtp} disabled={sendingOtp}>
        {sendingOtp ? "Sending OTP..." : "Send OTP"}
      </button>

      <p className="auth-link">
        Already have an account?{" "}
        <span onClick={() => !sendingOtp && setCurrentView("login")}>
          Login here
        </span>
      </p>
    </div>
  ) : (
    <OTPVerification
      otpData={otpData}
      url={url}
      onVerified={() => setShowLogin(false)}
    />
  );
};

export default SignupForm;
