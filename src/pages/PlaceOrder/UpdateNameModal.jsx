import axios from "axios";
import { toast } from "react-toastify";
import { useState } from "react";
import { useSelector } from "react-redux";

const UpdateNameModal = ({ user, close, refresh }) => {
  const { token, backendUrl: url } = useSelector((state) => state.auth);
  const [name, setName] = useState(user.name);
  const [user, setUser] = useState(null);
  const [showNameModal, setShowNameModal] = useState(false);
  

  const submit = async () => {
    try {
      const res = await axios.patch(
        `${url}/api/user/update`,
        { name },
        { headers: { token } }
      );
      if (res.data.success) {
        toast.success("Name updated");
        refresh((prev) => ({ ...prev, name }));
        close();
      } else toast.error(res.data.message);
    } catch {
      toast.error("Failed to update name");
    }
  };

  return (
    <div className="modal">
      <div className="modal-box">
        <h3>Edit Name</h3>
        <input value={name} onChange={(e) => setName(e.target.value)} />
        <div className="modal-actions">
          <button onClick={submit}>Save</button>
          <button onClick={close}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default UpdateNameModal;
