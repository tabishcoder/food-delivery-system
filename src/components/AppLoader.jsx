// src/AppLoader.jsx
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";

import {
  setFoodList,
  setCurrentDinner,
  setDinnerDate,
} from "../redux/slices/foodSlice";

import { setActiveOrder, setOrders } from "../redux/slices/orderSlice";

const AppLoader = () => {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const url = import.meta.env.VITE_API_URL;
  const currentDinnerDate = useSelector((state) => state.food.dinnerDate);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1️⃣ Fetch all menus
        const menuRes = await axios.get(`${url}/api/menu/allMenus`);
        dispatch(setFoodList(menuRes.data.data || []));

        // 2️⃣ Fetch today's dinner
        const dinnerRes = await axios.get(`${url}/api/menu/currentDinner`);
        const dinnerItems = dinnerRes.data.data || [];
        const dinnerDate = dinnerRes.data.dinnerDate;

        dispatch(setCurrentDinner(dinnerItems));
        dispatch(setDinnerDate(dinnerDate));

        // 3️⃣ Fetch user's orders if logged in
        if (token) {
          const ordersRes = await axios.get(`${url}/api/orders/my-orders`, {
            headers: { token },
          });

          if (ordersRes.data.success) {
            const orders = ordersRes.data.data;

            // Save all orders in Redux (optional, helps if you want global access)
            dispatch(setOrders(orders));

            // Find active order for today's dinner
            const active = orders.find(
              (o) => o.status === "placed" && o.deliveryDate === dinnerDate
            );

            dispatch(setActiveOrder(active || null));
          }
        }
      } catch (err) {
        console.error("AppLoader error:", err);
        dispatch(setActiveOrder(null));
      }
    };

    fetchData();
  }, [dispatch, token, url]);

  return null;
};

export default AppLoader;
