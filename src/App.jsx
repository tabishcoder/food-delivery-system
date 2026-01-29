import { Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Login from "./components/Login/Login";
import ManageMenu from "./pages/Manage/ManageMenu";
import List from "./pages/List/List";
import ConfigSettings from "./pages/ConfigSettings/ConfigSettings";
import UserHistory from "./components/UserHistory/UserHistory";
import AdminLayout from "./pages/AdminLayout";
import All_Users from "./pages/All_Users/All_Users.jsx";

const App = () => {
  const url =
    "https://gharkaakhana-api-b6bdaaawcya9avhe.centralindia-01.azurewebsites.net";

  return (
    <>
      <ToastContainer />

      <Routes>
        {/* Public */}
        <Route path="/" element={<Login url={url} />} />

        {/* Admin Protected Layout */}
        <Route element={<AdminLayout />}>
          <Route path="/add" element={<ManageMenu url={url} />} />
          <Route path="/list" element={<List url={url} />} />
          <Route path="/settings" element={<ConfigSettings url={url} />} />
          <Route path="/users" element={<All_Users url={url}/>}/>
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
