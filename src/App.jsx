import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Login from "./components/Login/Login";
import ManageMenu from "./pages/Manage/ManageMenu";
import List from "./pages/List/List";
import ConfigSettings from "./pages/ConfigSettings/ConfigSettings";
import UserHistory from "./components/UserHistory/UserHistory";
import AdminLayout from "./pages/AdminLayout";
import All_Users from "./pages/All_Users/All_Users";
import Home from "./pages/Home/Home";

import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import AdminReviews from "./pages/AdminReviews/AdminReviews";
import ManageCoupons from "./pages/Coupons/ManageCoupons";

const App = () => {
  const url = import.meta.env.VITE_BACKEND_URL;
  return (
    <>
      <ToastContainer />

      <Routes>
        {/* Default Route */}
        <Route path="/" element={<Navigate to="/home" />} />

        {/* Login (Public) */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login url={url} />
            </PublicRoute>
          }
        />

        {/* Protected Admin Layout */}
        <Route
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/home" element={<Home url={url} />} />
          <Route path="/add" element={<ManageMenu url={url} />} />
          <Route path="/list" element={<List url={url} />} />
          <Route path="/settings" element={<ConfigSettings url={url} />} />
          <Route path="/users" element={<All_Users url={url} />} />
          <Route path="/reviews" element={<AdminReviews url={url} />} />
          <Route path="/coupons" element={<ManageCoupons url={url} />} />
          <Route
            path="/admin/user-history/:userId"
            element={<UserHistory url={url} />}
          />
        </Route>
      </Routes>
    </>
  );
};

export default App;
