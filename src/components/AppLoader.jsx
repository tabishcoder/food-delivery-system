// src/App.jsx (or a root component)
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";

import { setFoodList, setCurrentDinner } from "../redux/slices/foodSlice";

const AppLoader = () => {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const url = import.meta.env.VITE_API_URL || "http://localhost:4000";

  useEffect(() => {
    const fetchData = async () => {
      try {
        // fetch menus
        const menuRes = await axios.get(`${url}/api/menu/allMenus`);
        dispatch(setFoodList(menuRes.data.data || []));

        const dinnerRes = await axios.get(`${url}/api/menu/currentDinner`);
        dispatch(setCurrentDinner(dinnerRes.data.data || []));


        
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [dispatch, token, url]);

  return null;
};

export default AppLoader;
