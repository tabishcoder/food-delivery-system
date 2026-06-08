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
import DinnerMenu from "./pages/DinnerMenu/DinnerMenu.jsx";
import LunchMenu from "./pages/LunchMenu/LunchMenu.jsx";
import { useSelector } from "react-redux";

import { Toaster } from "sonner";
import ScrollToTop from "./components/ScrollToTop.jsx";

const App = () => {
  const [showLogin, setShowLogin] = useState(false);
  

  return (
    <>
      <AppLoader />
      {showLogin ? <AuthPopup setShowLogin={setShowLogin} /> : <></>}
      <div className="app">
        <Navbar setShowLogin={setShowLogin} />
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dinner" element={<DinnerMenu />} />
          <Route path="/lunch" element={<LunchMenu />} />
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