import axios from "axios";
import { toast } from "sonner";
import { useState } from "react";
import { useSelector } from "react-redux";
import "./UpdateAddressModal.css";

const UpdateAddressModal = ({ user, close, refresh }) => {
  const { token, backendUrl: url } = useSelector((state) => state.auth);
  const [address, setAddress] = useState(user?.address || "");

  const submit = async () => {
    try {
      const res = await axios.patch(
        `${url}/api/user/update`,
        { address },
        { headers: { token } }
      );

      if (res.data.success) {
        toast.success("Address updated");
        refresh((prev) => ({ ...prev, address }));
        close();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to update");
    }
  };

  return (
    <div className="fp-overlay" onClick={close}>
      <div className="fp-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="fp-header">
          <div className="fp-handle"></div>
          <h2>Update Delivery Details</h2>
        </div>

        <div className="fp-body">
          <div className="fp-field">
            <label>Area</label>
            <div className="fp-readonly-box">
              {user?.area || "Not available"}
            </div>
          </div>

          <div className="fp-field">
            <label>Full Address</label>
            <textarea
              className="fp-input"
              rows={4}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House / Street / Landmark..."
            />
          </div>
        </div>

        <div className="fp-actions">
          <button className="fp-save" onClick={submit}>
            Save
          </button>
          <button className="fp-cancel" onClick={close}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpdateAddressModal;
