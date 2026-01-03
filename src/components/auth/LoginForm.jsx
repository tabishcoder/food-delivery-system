import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import ForgotPassword from "./ForgotPassword";
import { useDispatch } from "react-redux";
import { setToken } from "../../redux/slices/authSlice";

const LoginForm = ({ url, setShowLogin, setCurrentView }) => {
  const [data, setData] = useState({ email: "", password: "" });
  const [forgot, setForgot] = useState(false);
  const [loading, setLoading] = useState(false); // 🔐 LOCK
  const dispatch = useDispatch();

  const onChangeHandler = (e) =>
    setData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const onLogin = async (e) => {
    e.preventDefault();
    if (loading) return; // 🛑 HARD GUARD

    const { email, password } = data;
    if (!email || !password) {
      toast.error("Email and password are required");
      return;
    }

    try {
      setLoading(true);

      const res = await axios.post(`${url}/api/user/login`, data);

      if (res.data.success) {
        dispatch(setToken(res.data.token));
        toast.success("Login Successful");
        setShowLogin(false);
      } else {
        toast.error(res.data.message || "Login failed");
      }
    } catch (error) {
      console.error(error);
      toast.error("Login failed");
    } finally {
      setLoading(false);
    }
  };

  if (forgot)
    return <ForgotPassword url={url} onClose={() => setForgot(false)} />;

  return (
    <div className="auth-form">
      <h2>Login</h2>

      <input
        name="email"
        placeholder="Email"
        value={data.email}
        onChange={onChangeHandler}
        disabled={loading}
        required
      />

      <input
        name="password"
        type="password"
        placeholder="Password"
        value={data.password}
        onChange={onChangeHandler}
        disabled={loading}
        required
      />

      <button onClick={onLogin} disabled={loading}>
        {loading ? "Logging in..." : "Login"}
      </button>

      <p className="auth-link">
        Forgot password?{" "}
        <span onClick={() => !loading && setForgot(true)}>Click here</span>
      </p>

      <p className="auth-link">
        Don't have an account?{" "}
        <span onClick={() => !loading && setCurrentView("signup")}>
          Sign Up
        </span>
      </p>
    </div>
  );
};

export default LoginForm;
