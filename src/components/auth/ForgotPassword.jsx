import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const ForgotPassword = ({ url, onClose }) => {
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Send OTP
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
        setOtpSent(true);
      } else toast.error(res.data.message);
    } catch {
      toast.error("Failed to send OTP");
    }
  };

  // Verify OTP and reset password
  const verifyOtpAndReset = async () => {
    if (!otp || !newPassword) {
      toast.error("OTP and New Password are required");
      return;
    }

    try {
      const res = await axios.post(
        `${url}/api/user/forgot-password/verify-otp`,
        {
          email,
          otp,
          newPassword,
        }
      );

      if (res.data.success) {
        toast.success("Password reset successfully!");
        onClose();
      } else toast.error(res.data.message);
    } catch (err) {
      toast.error("Failed to reset password");
      console.error(err);
    }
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
    <div className="auth-form">
      <h2>Reset Password</h2>
      <input
        placeholder="Enter OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Enter New Password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        required
      />
      <button onClick={verifyOtpAndReset}>Reset Password</button>
      <button className="secondary" onClick={onClose}>
        Cancel
      </button>
    </div>
  );
};

export default ForgotPassword;
