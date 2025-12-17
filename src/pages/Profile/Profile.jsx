import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import UpdateNameModal from "./UpdateNameModal";
import UpdatePhoneModal from "./UpdatePhoneModal";
import UpdatePasswordModal from "./UpdatePasswordModal";
import UpdateAreaModal from "./UpdateAreaModal";
import "./profile.css";

const Profile = () => {
  const { token, backendUrl: url } = useSelector((state) => state.auth);

  const [user, setUser] = useState(null);
  const [showNameModal, setShowNameModal] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showAreaModal, setShowAreaModal] = useState(false);

  // Load profile
  useEffect(() => {
    if (!token) return;

    const loadUser = async () => {
      try {
        const res = await axios.get(`${url}/api/user/me`, {
          headers: { token },
        });
        if (res.data.success) setUser(res.data.data);
      } catch (err) {
        toast.error("Error loading profile");
      }
    };
    loadUser();
  }, [token, url]);

  if (!user) return <p>Loading...</p>;

  return (
    <div className="profile-page">
      <h2>My Profile</h2>

      <div className="profile-section">
        <p>
          <strong>Name:</strong> {user.name}
        </p>
        <button onClick={() => setShowNameModal(true)}>Edit Name</button>
      </div>

      <div className="profile-section">
        <p>
          <strong>Area:</strong> {user.area}
        </p>
        <button onClick={() => setShowAreaModal(true)}>Edit Area</button>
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
        <button onClick={() => setShowPhoneModal(true)}>Edit Phone</button>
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
      {showAreaModal && (
        <UpdateAreaModal
          user={user}
          close={() => setShowAreaModal(false)}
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
