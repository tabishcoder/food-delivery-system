import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const OTPVerification = ({ otpData, url, onVerified }) => {
  const [otp, setOtp] = useState("");

  const verifyOtp = async () => {
    console.log("Sending OTP verification:", { email: otpData.email, otp });

    try {
      const res = await axios.post(`${url}/api/user/verify-otp`, {
        email: otpData.email,
        otp,
      });

      console.log("OTP verification response:", res.data);

      if (res.data.success) {
        // call parent handler
        onVerified(res.data.token);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      console.error(
        "OTP verification error:",
        error.response?.data || error.message
      );
      toast.error("OTP verification failed");
    }
  };

  return (
    <div className="auth-form">
      <h3>OTP Verification</h3>
      <p>We have sent OTP to {otpData.email}</p>
      <input
        placeholder="Enter OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        required
      />
      <button onClick={verifyOtp}>Verify OTP</button>
    </div>
  );
};

export default OTPVerification;
