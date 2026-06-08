import Navbar from "../components/Navbar/Navbar";
import Sidebar from "../components/Sidebar/Sidebar";
import { Outlet } from "react-router-dom";
import { AdminShellProvider } from "../context/AdminShellContext";

const AdminLayout = () => {
  return (
    <AdminShellProvider>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <div className="admin-shell">
        <Sidebar />
        <main
          className="admin-main"
          id="main-content"
          tabIndex={-1}
        >
          <Outlet />
        </main>
      </div>
    </AdminShellProvider>
  );
};

export default AdminLayout;
