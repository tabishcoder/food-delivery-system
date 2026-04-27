import { useEffect, useCallback } from "react";
import "./Verify.css";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { toast } from "sonner";

const Verify = () => {
  const [searchParams] = useSearchParams();
  const success = searchParams.get("success");
  const orderId = searchParams.get("orderId");
  const navigate = useNavigate();
  const url = useSelector((state) => state.auth.backendUrl);

  const verifyPayment = useCallback(async () => {
    const response = await axios.post(url + "/api/order/verify", {
      success,
      orderId,
    });
    if (response.data.success) {
      navigate("/myorders");
      toast.success("Order Placed Successfully");
    } else {
      toast.error("Something went wrong");
      navigate("/");
    }
  }, [url, success, orderId, navigate]);

  useEffect(() => {
    verifyPayment();
  }, [verifyPayment]);

  return (
    <div className="verify" role="status" aria-live="polite">
      <div className="verify-card">
        <p className="verify-logo">Ghar Ka Khana</p>
        <div className="spinner" aria-hidden="true" />
        <h1 className="verify-title">Confirming your order…</h1>
        <p className="verify-subtitle">
          Please do not close this tab while we verify your payment.
        </p>
      </div>
    </div>
  );
};

export default Verify;
