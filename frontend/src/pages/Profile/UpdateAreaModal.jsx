import axios from "axios";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setSelectedAreaId } from "../../redux/slices/areaSlice";

const UpdateAreaModal = ({ user, close, refresh }) => {
  const dispatch = useDispatch();
  const { token, backendUrl: url } = useSelector((state) => state.auth);

  const [areas, setAreas] = useState([]);
  const [selectedAreaId, setSelectedAreaId] = useState(user.areaId || "");

  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const res = await axios.get(`${url}/api/user/areas`);
        if (res.data.success) {
          setAreas(res.data.areas);
        }
      } catch {
        toast.error("Failed to load areas");
      }
    };

    fetchAreas();
  }, [url]);

  const submit = async () => {
    try {
      const res = await axios.patch(
        `${url}/api/user/update`,
        { areaId: selectedAreaId },
        { headers: { token } }
      );

      if (res.data.success) {
        toast.success("Area updated");
        dispatch(setSelectedAreaId(selectedAreaId));

        refresh((prev) => ({
          ...prev,
          areaId: selectedAreaId,
          area: res.data.data.area, // updated name from backend
        }));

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
          value={selectedAreaId}
          onChange={(e) => setSelectedAreaId(e.target.value)}
        >
          <option value="">Select Area</option>
          {areas.map((a) => (
            <option key={a._id} value={a._id}>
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
