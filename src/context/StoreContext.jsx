import axios from "axios";
import { createContext, useEffect, useState } from "react";

export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {
  const [token, setToken] = useState(null); // initialize as null
  const [admin, setAdmin] = useState(null); // initialize as null

  useEffect(() => {
    async function loadData() {
      const storedToken = localStorage.getItem("token");
      if (storedToken) setToken(storedToken);

      const storedAdmin = localStorage.getItem("admin");
      if (storedAdmin) setAdmin(JSON.parse(storedAdmin)); // convert string to boolean
    }
    loadData();
  }, []);

  const contextValue = {
    token,
    setToken,
    admin,
    setAdmin,
  };

  return (
    <StoreContext.Provider value={contextValue}>
      {props.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;
