// UpdatePhoneModal.jsx
import axios from "axios";
import { useState, useContext } from "react";
import { StoreContext } from "../../context/StoreContext";
import { toast } from "react-toastify";

const UpdatePhoneModal = ({ user, close, refresh }) => {
  const { url, token } = useContext(StoreContext);
  const [phone, setPhone] = useState(user.phone);

  const submit = async () => {
    try {
      const res = await axios.patch(
        `${url}/api/user/update`,
        { phone },
        { headers: { token } }
      );

      if (res.data.success) {
        toast.success("Phone updated");
        refresh((prev) => ({ ...prev, phone }));
        close();
      } else toast.error(res.data.message);
    } catch {
      toast.error("Failed to update phone");
    }
  };

  return (
    <div className="modal">
      <div className="modal-box">
        <h3>Edit Phone Number</h3>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} />
        <div className="modal-actions">
          <button onClick={submit}>Save</button>
          <button onClick={close}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default UpdatePhoneModal;
