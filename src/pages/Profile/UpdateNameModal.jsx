// UpdateNameModal.jsx
import axios from "axios";
import { toast } from "react-toastify";
import { useContext, useState } from "react";
import { StoreContext } from "../../context/StoreContext";

const UpdateNameModal = ({ user, close, refresh }) => {
  const { url, token } = useContext(StoreContext);
  const [name, setName] = useState(user.name);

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
      } else {
        toast.error(res.data.message);
      }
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
