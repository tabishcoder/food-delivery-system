
import "./Cart.css";
import { useSelector, useDispatch } from "react-redux";
import { addToCart, removeFromCart } from "../../redux/slices/cartSlice";
import { useNavigate } from "react-router-dom";

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Redux state
  const cartItems = useSelector((state) => state.cart.cartItems);
  const food_list = useSelector((state) => state.food.food_list);
  const currentDinner = useSelector((state) => state.food.currentDinner);
  console.log(cartItems, food_list, currentDinner)
  const allItems = [...food_list, ...currentDinner];

  // Total calculation
  const getTotalCartAmount = () => {
    let total = 0;
    for (const id in cartItems) {
      const item =
        food_list.find((f) => f._id === id) ||
        currentDinner.find((f) => f._id === id);
      if (item) total += item.price * cartItems[id];
    }
    return total;
  };

  return (
    <div className="cart">
      <div className="cart-items">
        <div className="cart-items-title">
          <p>Items</p>
          <p>Title</p>
          <p>Price</p>
          <p>Quantity</p>
          <p>Total</p>
          <p>Remove</p>
        </div>

        <hr />

        {allItems
          .filter((item) => cartItems[item._id] > 0)
          .map((item) => (
            <div key={item._id}>
              <div className="cart-items-title cart-items-item">
                <img src={`/images/${item.image}`} alt={item.name} />
                <p>{item.name}</p>
                <p>Rs {item.price}</p>
                <div className="cart-counter">
                  <button onClick={() => dispatch(removeFromCart(item._id))}>
                    -
                  </button>
                  <span>{cartItems[item._id]}</span>
                  <button onClick={() => dispatch(addToCart(item._id))}>
                    +
                  </button>
                </div>
                <p>Rs {item.price * cartItems[item._id]}</p>
                <p
                  onClick={() => dispatch(removeFromCart(item._id))}
                  className="cross"
                >
                  x
                </p>
              </div>
              <hr />
            </div>
          ))}
      </div>

      <div className="cart-bottom">
        <div className="cart-total">
          <h2>Cart Totals</h2>

          <div>
            <div className="cart-total-details">
              <p>Subtotals</p>
              <p>Rs {getTotalCartAmount()}</p>
            </div>

            <hr />

            <div className="cart-total-details">
              <p>Delivery Fee</p>
              <p>Rs {getTotalCartAmount() === 0 ? 0 : 50}</p>
            </div>

            <hr />

            <div className="cart-total-details">
              <b>Total</b>
              <b>
                Rs {getTotalCartAmount() === 0 ? 0 : getTotalCartAmount() + 50}
              </b>
            </div>
          </div>

          <button onClick={() => navigate("/order")}>
            PROCEED TO CHECKOUT
          </button>
        </div>

        
      </div>
    </div>
  );
};

export default Cart;
