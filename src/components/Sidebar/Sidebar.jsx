import './Sidebar.css'
import { assets } from '../../assets/assets'
import { NavLink } from 'react-router-dom'

const Sidebar = () => {
  return (
    <div className="sidebar">
      <div className="sidebar-options">
        <NavLink to="add" className="sidebar-option">
          <img src={assets.add_icon} alt="" />
          <p>Add Menu</p>
        </NavLink>

        <NavLink to="users" className="sidebar-option">
          <img src={assets.admin} alt="" />
          <p>Users</p>
        </NavLink>

        <NavLink to="list" className="sidebar-option">
          <img src={assets.order_icon} alt="" />
          <p>List Orders</p>
        </NavLink>
        <NavLink to="settings" className="sidebar-option">
          <img src={assets.admin} alt="" />
          <p>Settings</p>
        </NavLink>
      </div>
    </div>
  );
}

export default Sidebar
