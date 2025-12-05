// Profile.jsx
import { useEffect, useState, useContext } from "react";
import axios from "axios";
import { StoreContext } from "../../context/StoreContext";
import { toast } from "react-toastify";
import UpdateNameModal from "./UpdateNameModal";
import UpdatePhoneModal from "./UpdatePhoneModal";
import UpdatePasswordModal from "./UpdatePasswordModal";
import "./profile.css"; // relative path to your profile.css

const Profile = () => {
  const { url, token } = useContext(StoreContext);

  const [user, setUser] = useState(null);

  // Pop-up modal states
  const [showNameModal, setShowNameModal] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Load profile
 useEffect(() => {
   const tokenFromStorage = localStorage.getItem("token");
   if (!tokenFromStorage) return;

   const loadUser = async () => {
     try {
       const res = await axios.get(`${url}/api/user/me`, {
         headers: { token: tokenFromStorage },
       });
       if (res.data.success) setUser(res.data.data);
     } catch (err) {
       toast.error("Error loading profile");
     }
   };
   loadUser();
 }, []);


  if (!user) return <p>Loading...</p>;

  return (
    <div className="profile-page">
      <h2>My Profile</h2>

      <div className="profile-section">
        <p>
          <strong>Name:</strong> {user.name}
        </p>
        <button onClick={() => setShowNameModal(true)}>Edit</button>
      </div>

      <div className="profile-section">
        <p>
          <strong>Email:</strong> {user.email}
        </p>
        <button disabled style={{ opacity: 0.4 }}>
          Cannot Edit
        </button>
      </div>

      <div className="profile-section">
        <p>
          <strong>Phone:</strong> {user.phone}
        </p>
        <button onClick={() => setShowPhoneModal(true)}>Edit</button>
      </div>

      <div className="profile-section">
        <p>
          <strong>Password:</strong> ********
        </p>
        <button onClick={() => setShowPasswordModal(true)}>
          Change Password
        </button>
      </div>

      {/* Modals */}
      {showNameModal && (
        <UpdateNameModal
          user={user}
          close={() => setShowNameModal(false)}
          refresh={setUser}
        />
      )}

      {showPhoneModal && (
        <UpdatePhoneModal
          user={user}
          close={() => setShowPhoneModal(false)}
          refresh={setUser}
        />
      )}

      {showPasswordModal && (
        <UpdatePasswordModal close={() => setShowPasswordModal(false)} />
      )}
    </div>
  );
};

export default Profile;
