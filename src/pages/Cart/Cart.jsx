import "./Cart.css";
import { useSelector, useDispatch } from "react-redux";
import { addToCart, removeFromCart } from "../../redux/slices/cartSlice";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import axios from "axios";

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const cartItems = useSelector((state) => state.cart.cartItems);
  const food_list = useSelector((state) => state.food.food_list);
  const currentDinner = useSelector((state) => state.food.currentDinner);
  const { token, backendUrl } = useSelector((state) => state.auth);

  const [bill, setBill] = useState(null);
  const [loadingBill, setLoadingBill] = useState(false);

  const orderEditItems = JSON.parse(
    localStorage.getItem("orderEditItems") || "[]"
  );
  const allItems = [...food_list, ...currentDinner, ...orderEditItems];

  const isCartEmpty = Object.keys(cartItems).length === 0;

  useEffect(() => {
    const calculateBill = async () => {
      if (!token || Object.keys(cartItems).length === 0) {
        setBill(null);
        return;
      }

      try {
        setLoadingBill(true);
        const res = await axios.post(
          `${backendUrl}/api/orders/calculate`,
          { cartItems },
          { headers: { token } }
        );

        if (res.data.success) {
          setBill(res.data.bill);
        } else {
          toast.error(res.data.message || "Failed to calculate bill");
          setBill(null);
        }
      } catch (err) {
        if (err.response && err.response.data && err.response.data.message) {
          toast.error(err.response.data.message);
        } else {
          toast.error("Failed to calculate bill");
        }
        setBill(null);
      } finally {
        setLoadingBill(false);
      }
    };

    calculateBill();
  }, [cartItems, token, backendUrl]);

  const handleCheckout = () => {
    if (!token) {
      toast.info("Please sign in first to proceed to checkout");

      return;
    }
    if (Object.keys(cartItems).length === 0) {
      toast.info("Your cart is empty");
      return;
    }
    if (!bill) {
      toast.error("Bill not ready yet");
      return;
    }
    navigate("/order", {
      state: { bill },
    });
  };

  const visibleOffers = bill
    ? [
        bill.discounts.items.amount > 0 && bill.discounts.items.label,
        bill.discounts.delivery.discountAmount > 0 &&
          bill.discounts.delivery.label,
      ].filter(Boolean)
    : [];

  if (isCartEmpty) {
    return (
      <div className="cart">
        <div className="cart-empty" role="status">
          <span className="cart-empty-icon" aria-hidden="true">
            🛒
          </span>
          <h3>Your cart is empty</h3>
          <p>
            Browse today&apos;s menu and add something delicious. Your picks will
            show up here.
          </p>
          <button
            type="button"
            className="cart-empty-btn"
            onClick={() => navigate("/menu")}
          >
            Browse menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cart">
      <div className="cart-items">
        <div className="cart-items-title">
          <p>Title</p>
          <p>Price</p>
          <p>Qty</p>
          <p>Total</p>
          <p>Remove</p>
        </div>
        <hr />

        {allItems
          .filter((item) => cartItems[item._id] > 0)
          .map((item) => (
            <div key={item._id} className="cart-item-wrapper">
              <div className="cart-items-item">
                <p>{item.name}</p>
                <p>Rs {item.price}</p>

                <div className="cart-counter">
                  <button
                    type="button"
                    onClick={() => dispatch(removeFromCart(item._id))}
                  >
                    -
                  </button>
                  <span>{cartItems[item._id]}</span>
                  <button
                    type="button"
                    onClick={() => dispatch(addToCart(item._id))}
                  >
                    +
                  </button>
                </div>

                <p>Rs {item.price * cartItems[item._id]}</p>

                <button
                  type="button"
                  onClick={() => dispatch(removeFromCart(item._id))}
                  className="cross"
                  aria-label={`Remove ${item.name} from cart`}
                >
                  ✕
                </button>
              </div>
              <hr />
            </div>
          ))}
      </div>

      <div className="cart-bottom">
        <div className="cart-total">
          <h2>Cart Summary</h2>

          {!token && <p className="cart-warning">Login to see final bill</p>}
          {loadingBill && <p>Calculating bill...</p>}

          {bill && (
            <>
              <div className="cart-total-details">
                <p>Subtotal</p>
                <p>Rs {bill.subtotal}</p>
              </div>

              {bill.discounts.items.amount > 0 && (
                <div className="cart-total-details discount">
                  <p>{bill.discounts.items.label}</p>
                  <p>
                    - Rs {bill.discounts.items.amount} (
                    {bill.discounts.items.percentage}%)
                  </p>
                </div>
              )}

              <div className="cart-total-details">
                <p>Delivery Fee</p>
                <p>
                  Rs {bill.discounts.delivery.finalFee}
                  {bill.discounts.delivery.discountAmount > 0 && (
                    <span>
                      {" "}
                      (- Rs {bill.discounts.delivery.discountAmount} |{" "}
                      {bill.discounts.delivery.discountPercentage}%)
                    </span>
                  )}
                </p>
              </div>

              <hr />

              <div className="cart-total-details total">
                <b>Total</b>
                <b>Rs {bill.total}</b>
              </div>

              {visibleOffers.length > 0 && (
                <div className="cart-offers">
                  <p>Applied Offers:</p>
                  <ul>
                    {visibleOffers.map((offer, idx) => (
                      <li key={idx}>🎉 {offer}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          <button
            type="button"
            onClick={handleCheckout}
            className="checkout-btn"
          >
            PROCEED TO CHECKOUT
          </button>
        </div>
      </div>
    </div>
  );
};

export default Cart;
