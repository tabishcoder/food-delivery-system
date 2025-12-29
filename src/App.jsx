import  { useEffect, useState } from "react";
import Navbar from "./components/Navbar/Navbar";
import { Route, Routes } from "react-router-dom";
import Home from "./pages/Home/Home";
import Cart from "./pages/Cart/Cart";
import PlaceOrder from "./pages/PlaceOrder/PlaceOrder";
import Footer from "./components/Footer/Footer";

import Verify from "./pages/Verify/Verify";
import MyOrders from "./pages/MyOrders/MyOrders";
import AuthPopup from "./components/auth/AuthPopup.jsx";
import Profile from "./pages/Profile/Profile.jsx";
import AppLoader from "./components/AppLoader.jsx";
import ExploreMenu from "./pages/ExploreMenu/ExploreMenu.jsx";
import { useSelector } from "react-redux";

import { Toaster } from "sonner";
import ScrollToTop from "./components/ScrollToTop.jsx";

const App = () => {
  const [showLogin, setShowLogin] = useState(false);
  const token = useSelector((state) => state.auth.token);
  //  useEffect(() => {
  //    if (!token) {
  //      setShowLogin(true);
  //    }
  //  }, [token]);
  
useEffect(() => {
  console.log("REDUX TOKEN:", token);
  console.log("LS TOKEN:", localStorage.getItem("token"));
}, [token]);
  return (
    <>
      <AppLoader />
      {showLogin ? <AuthPopup setShowLogin={setShowLogin} /> : <></>}
      <div className="app">
        {/* <Toaster position="top-right" richColors closeButton /> */}
        <Navbar setShowLogin={setShowLogin} />
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/order" element={<PlaceOrder />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/myorders" element={<MyOrders />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/menu" element={<ExploreMenu />} />
        </Routes>
      </div>
      <Footer />
    </>
  );
};

export default App;