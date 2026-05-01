import axios from "axios";
import { createContext, useEffect, useState } from "react";
import { toast } from "sonner";

export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {
  const [cartItems, setCartItems] = useState({});
  const url = "http://localhost:4000";
  const [token, setToken] = useState("");
  const [food_list, setFoodList] = useState([]);
  const [currentDinner, setCurrentDinner] = useState([]);

  // ---------------- ADD TO CART ----------------
  const addToCart = async (itemId) => {
    setCartItems((prev) => ({ ...prev, [itemId]: (prev[itemId] || 0) + 1 }));

    if (token) {
      try {
        const response = await axios.post(
          `${url}/api/cart/add`,
          { itemId },
          { headers: { token } }
        );
        if (response.data.success) toast.success("Added to cart");
      } catch (err) {
        toast.error("Something went wrong");
      }
    }
  };

  // ---------------- REMOVE FROM CART ----------------
  const removeFromCart = async (itemId) => {
    setCartItems((prev) => ({
      ...prev,
      [itemId]: Math.max((prev[itemId] || 0) - 1, 0),
    }));

    if (token) {
      try {
        const response = await axios.post(
          `${url}/api/cart/remove`,
          { itemId },
          { headers: { token } }
        );
        if (response.data.success) toast.success("Removed from cart");
      } catch (err) {
        toast.error("Something went wrong");
      }
    }
  };

  // ---------------- CART TOTAL ----------------
  const getTotalCartAmount = () => {
    let total = 0;

    for (const itemId in cartItems) {
      if (cartItems[itemId] > 0) {
        const s = String(itemId);
        const idx = s.lastIndexOf("|");
        const id = idx > 0 ? s.slice(0, idx) : s;
        const size = idx > 0 && s.slice(idx + 1) === "half" ? "half" : "full";
        const item =
          food_list.find((f) => f._id === id) ||
          currentDinner.find((f) => f._id === id);

        if (item) {
          const full = Number(item.priceFull ?? item.price);
          const half =
            item.priceHalf === undefined || item.priceHalf === null
              ? null
              : Number(item.priceHalf);
          const unit = size === "half" ? half : full;
          if (!Number.isFinite(unit)) continue;
          total += unit * cartItems[itemId];
        }
      }
    }

    return total;
  };

  // ---------------- FETCH ALL MENUS ----------------
  const fetchFoodList = async () => {
    try {
      const response = await axios.get(`${url}/api/menu/allMenus`);
      if (response.data.success) setFoodList(response.data.data);
    } catch (err) {
      toast.error("Failed to fetch menus");
    }
  };

  // ---------------- FETCH CURRENT DINNER ----------------
  const fetchCurrentDinner = async () => {
    try {
      const response = await axios.get(`${url}/api/menu/currentDinner`);
      setCurrentDinner(response.data.data || []);
    } catch (err) {
      toast.error("Failed to fetch dinner");
    }
  };

  // ---------------- LOAD CART FROM DB ----------------
  const loadCartData = async (token) => {
    try {
      const response = await axios.post(
        `${url}/api/cart/get`,
        {},
        { headers: { token } }
      );
      if (response.data.success) {
        setCartItems(response.data.cartData);
      }
    } catch (err) {
      console.log("Cart load failed");
    }
  };

  // ---------------- INITIAL LOAD ----------------
  useEffect(() => {
    async function init() {
      await fetchFoodList();
      await fetchCurrentDinner();

      const savedToken = localStorage.getItem("token");
      if (savedToken) {
        setToken(savedToken);
        await loadCartData(savedToken);
      }
    }

    init();
  }, []);

  return (
    <StoreContext.Provider
      value={{
        food_list,
        currentDinner,
        cartItems,
        setCartItems,
        addToCart,
        removeFromCart,
        getTotalCartAmount,
        url,
        token,
        setToken,
      }}
    >
      {props.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;
