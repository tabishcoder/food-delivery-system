import Navbar from "./components/Navbar/Navbar";
import Sidebar from "./components/Sidebar/Sidebar";
import { Route, Routes } from "react-router-dom";
import List from "./pages/List/List";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Login from "./components/Login/Login";
import ManageMenu from "./pages/Manage/ManageMenu";
import ConfigSettings from "./pages/ConfigSettings/ConfigSettings";
import UserHistory from "./components/UserHistory/UserHistory";
import OCR_Dashboard from "./pages/OCR_Dashboard/OCR_Dashboard";
import Results from "./pages/OCR_Dashboard/Results";

const App = () => {
  const url =
    "https://gharkaakhana-api-b6bdaaawcya9avhe.centralindia-01.azurewebsites.net"; 
  return (
    <div>
      <ToastContainer />
      <Navbar />
      <hr />
      <div className="app-content">
        <Sidebar />
        <Routes>
          <Route path="/" element={<Login url={url} />} />
          <Route path="/add" element={<ManageMenu url={url} />} />
          <Route path="/list" element={<List url={url} />} />
          <Route path="/settings" element={<ConfigSettings url={url} />} />
          <Route path="/ocr-dashboard" element={<OCR_Dashboard />} />
          <Route path="/ocr-result" element={<Results />} />

          <Route
            path="/admin/user-history/:userId"
            element={<UserHistory url={url} />}
          />
        </Routes>
      </div>
    </div>
  );
};

export default App;
