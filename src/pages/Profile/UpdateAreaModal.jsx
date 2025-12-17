
import axios from "axios";
import { toast } from "react-toastify";
import { useState, useEffect } from "react";
import { useSelector } from "react-redux";

const UpdateAreaModal = ({ user, close, refresh }) => {
  const { token, backendUrl: url } = useSelector((state) => state.auth);

  const [areas, setAreas] = useState([]);
  const [selectedArea, setSelectedArea] = useState(user.area);

  // Fetch areas from backend
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const res = await axios.get(`${url}/api/user/areas`);
        if (res.data.success) {
          setAreas(res.data.areas);
        }
      } catch (err) {
        toast.error("Failed to load areas");
      }
    };

    fetchAreas();
  }, [url]);

  const submit = async () => {
    try {
      const res = await axios.patch(
        `${url}/api/user/update`,
        { area: selectedArea },
        { headers: { token } }
      );

      if (res.data.success) {
        toast.success("Area updated");
        refresh((prev) => ({ ...prev, area: selectedArea }));
        close();
      } else {
        toast.error(res.data.message);
      }
    } catch {
      toast.error("Failed to update area");
    }
  };

  return (
    <div className="modal">
      <div className="modal-box">
        <h3>Edit Area</h3>

        <select
          value={selectedArea}
          onChange={(e) => setSelectedArea(e.target.value)}
        >
          <option value="">Select Area</option>
          {areas.map((a) => (
            <option key={a._id} value={a.name}>
              {a.name}
            </option>
          ))}
        </select>

        <div className="modal-actions">
          <button onClick={submit}>Save</button>
          <button onClick={close}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default UpdateAreaModal;
