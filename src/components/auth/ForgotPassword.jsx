import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import OTPVerification from "./OTPVerification";

const ForgotPassword = ({ url, onClose }) => {
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpData, setOtpData] = useState({ email, otp: "" });

  const sendOtp = async () => {
    if (!email) {
      toast.error("Email is required");
      return;
    }
    try {
      const res = await axios.post(`${url}/api/user/forgot-password/send-otp`, {
        email,
      });
      if (res.data.success) {
        toast.success("OTP sent to your email");
        setOtpData({ email, otp: "" });
        setOtpSent(true);
      } else toast.error(res.data.message);
    } catch {
      toast.error("Failed to send OTP");
    }
  };

  const handleOtpVerified = () => {
    toast.success("OTP verified! Now reset your password.");
    onClose();
  };

  return !otpSent ? (
    <div className="auth-form">
      <h2>Forgot Password</h2>
      <input
        placeholder="Enter Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <button onClick={sendOtp}>Send OTP</button>
      <button className="secondary" onClick={onClose}>
        Cancel
      </button>
    </div>
  ) : (
    <OTPVerification
      otpData={otpData}
      url={url}
      onVerified={handleOtpVerified}
    />
  );
};

export default ForgotPassword;
