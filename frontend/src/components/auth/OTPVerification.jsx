import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useDispatch } from "react-redux";
import { setToken } from "../../redux/slices/authSlice";

const OTPVerification = ({ otpData, url, onVerified }) => {
  const [otp, setOtp] = useState("");
  const [verifying, setVerifying] = useState(false); // 🔐 LOCK
  const dispatch = useDispatch();

  const verifyOtp = async () => {
    if (verifying) return; // 🛑 HARD GUARD

    if (!otp) {
      toast.error("Please enter the OTP");
      return;
    }

    try {
      setVerifying(true);

      const res = await axios.post(`${url}/api/user/verify-otp`, {
        email: otpData.email,
        otp,
      });

      if (res.data.success) {
        dispatch(setToken(res.data.token));

        toast.success("Account verified & logged in 🎉");
        onVerified?.();
      } else {
        toast.error(res.data.message || "Invalid OTP");
      }
    } catch (error) {
      console.error(error);
      toast.error("OTP verification failed");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="auth-form">
      <h3>OTP Verification</h3>
      <p>
        We have sent an OTP to <strong>{otpData.email}</strong>
      </p>

      <input
        placeholder="Enter OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        disabled={verifying}
        required
      />

      <button onClick={verifyOtp} disabled={verifying}>
        {verifying ? "Verifying..." : "Verify OTP"}
      </button>
    </div>
  );
};

export default OTPVerification;
