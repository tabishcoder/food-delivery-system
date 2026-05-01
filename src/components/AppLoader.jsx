// src/AppLoader.jsx
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";

import { setSelectedAreaId } from "../redux/slices/areaSlice";
import {
  setFoodList,
  setCurrentDinner,
  setDinnerDate,
  setCurrentLunch,
  setLunchDate,
} from "../redux/slices/foodSlice";

import {
  setActiveOrder,
  setActiveLunchOrder,
  setOrders,
} from "../redux/slices/orderSlice";

const AppLoader = () => {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const selectedAreaId = useSelector((state) => state.area.selectedAreaId);
  const url =
    useSelector((state) => state.auth.backendUrl) ||
    import.meta.env.VITE_API_URL ||
    "";

  useEffect(() => {
    if (!url) return undefined;
    const fetchData = async () => {
      try {
        const menuRes = await axios.get(`${url}/api/menu/allMenus`);
        dispatch(setFoodList(menuRes.data.data || []));

        // Prefer server-truth user area when logged in
        let effectiveAreaId = selectedAreaId;
        if (token) {
          try {
            const meRes = await axios.get(`${url}/api/user/me`, {
              headers: { token },
            });
            const fromProfile = meRes.data?.data?.areaId;
            if (fromProfile) {
              effectiveAreaId = String(fromProfile);
              dispatch(setSelectedAreaId(effectiveAreaId));
            }
          } catch {
            /* ignore - continue with stored selectedAreaId */
          }
        }

        if (!effectiveAreaId) {
          dispatch(setCurrentDinner([]));
          dispatch(setDinnerDate(""));
          dispatch(setCurrentLunch([]));
          dispatch(setLunchDate(""));
        }

        const dinnerRes = await axios.get(`${url}/api/menu/currentDinner`, {
          params: { areaId: effectiveAreaId || undefined },
        });
        const dinnerItems = dinnerRes.data.data || [];
        const dinnerDate = dinnerRes.data.dinnerDate;

        dispatch(setCurrentDinner(dinnerItems));
        dispatch(setDinnerDate(dinnerDate));

        const lunchRes = await axios.get(`${url}/api/menu/currentLunch`, {
          params: { areaId: effectiveAreaId || undefined },
        });
        const lunchItems = lunchRes.data.data || [];
        const lunchDate =
          lunchRes.data.lunchDate ?? lunchRes.data.dinnerDate;

        dispatch(setCurrentLunch(lunchItems));
        dispatch(setLunchDate(lunchDate));

        if (token) {
          const ordersRes = await axios.get(`${url}/api/orders/my-orders`, {
            headers: { token },
          });

          if (ordersRes.data.success) {
            const orders = ordersRes.data.data;
            dispatch(setOrders(orders));

            const active = orders.find(
              (o) =>
                o.status === "placed" &&
                o.deliveryDate === dinnerDate &&
                (o.mealType === "dinner" || !o.mealType)
            );

            dispatch(setActiveOrder(active || null));

            const activeLunch = orders.find(
              (o) =>
                o.status === "placed" &&
                o.deliveryDate === lunchDate &&
                o.mealType === "lunch"
            );

            dispatch(setActiveLunchOrder(activeLunch || null));
          }
        }
      } catch (err) {
        console.error("AppLoader error:", err);
        dispatch(setActiveOrder(null));
        dispatch(setActiveLunchOrder(null));
      }
    };

    fetchData();
  }, [dispatch, selectedAreaId, token, url]);

  return null;
};

export default AppLoader;
