import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useDispatch } from "react-redux";
import { setToken } from "../../redux/slices/authSlice";

const OTPVerification = ({ otpData, url, onVerified }) => {
  const [otp, setOtp] = useState("");
  const dispatch = useDispatch();

  const verifyOtp = async () => {
    try {
      const res = await axios.post(`${url}/api/user/verify-otp`, {
        email: otpData.email,
        otp,
      });

     if (res.data.success) {
       console.log("OTP TOKEN FROM API:", res.data.token);

       dispatch(setToken(res.data.token));

       console.log("LS AFTER DISPATCH:", localStorage.getItem("token"));

       toast.success("Account verified & logged in 🎉");
       onVerified?.();
     } else {
       toast.error(res.data.message);
     }
    } catch (error) {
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
