import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import ForgotPassword from "./ForgotPassword";
import { useDispatch } from "react-redux";
import { setToken } from "../../redux/slices/authSlice";


const LoginForm = ({ url, setShowLogin, setCurrentView }) => {
  const [data, setData] = useState({ email: "", password: "" });
  const [forgot, setForgot] = useState(false);
  const dispatch = useDispatch();
  const onChangeHandler = (e) =>
    setData({ ...data, [e.target.name]: e.target.value });

  const onLogin = async (e) => {
    e.preventDefault();
    try {
      
      const res = await axios.post(`${url}/api/user/login`, data);
      if (res.data.success) {
        dispatch(setToken(res.data.token)); // <-- Use dispatch from Redux
        toast.success("Login Successful");
        setShowLogin(false);
      } else toast.error(res.data.message);
    } catch {
      toast.error("Login failed");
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
        required
      />
      <input
        name="password"
        type="password"
        placeholder="Password"
        value={data.password}
        onChange={onChangeHandler}
        required
      />
      <button onClick={onLogin}>Login</button>

      <p className="auth-link">
        Forgot password? <span onClick={() => setForgot(true)}>Click here</span>
      </p>
      <p className="auth-link">
        Don't have an account?{" "}
        <span onClick={() => setCurrentView("signup")}>Sign Up</span>
      </p>
    </div>
  );
};

export default LoginForm;
