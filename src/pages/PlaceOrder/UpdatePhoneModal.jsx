import axios from "axios";
import { useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";

const UpdatePhoneModal = ({ user, close, refresh }) => {
  const { token, backendUrl: url } = useSelector((state) => state.auth);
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
