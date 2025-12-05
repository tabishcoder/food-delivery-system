// UpdatePasswordModal.jsx
import axios from "axios";
import { useState, useContext } from "react";
import { StoreContext } from "../../context/StoreContext";
import { toast } from "react-toastify";

const UpdatePasswordModal = ({ close }) => {
  const { url, token } = useContext(StoreContext);

  const [oldPassword, setOld] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirmPassword, setConfirm] = useState("");

  const submit = async () => {
    if (newPassword !== confirmPassword)
      return toast.error("Passwords do not match");

    try {
      const res = await axios.patch(
        `${url}/api/user/update`,
        { oldPassword, newPassword },
        { headers: { token } }
      );

      if (res.data.success) {
        toast.success("Password updated successfully");
        close();
      } else toast.error(res.data.message);
    } catch {
      toast.error("Failed to update password");
    }
  };

  return (
    <div className="modal">
      <div className="modal-box">
        <h3>Change Password</h3>

        <input
          type="password"
          placeholder="Old Password"
          value={oldPassword}
          onChange={(e) => setOld(e.target.value)}
        />
        <input
          type="password"
          placeholder="New Password"
          value={newPassword}
          onChange={(e) => setNew(e.target.value)}
        />
        <input
          type="password"
          placeholder="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirm(e.target.value)}
        />

        <div className="modal-actions">
          <button onClick={submit}>Update</button>
          <button onClick={close}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default UpdatePasswordModal;
