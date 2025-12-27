// import { useState, useEffect } from "react";
// import UploadQueue from "./UploadQueue";

// export default function OCR_Dashboard() {
//   const [files, setFiles] = useState([]);

//   const onSelect = (e) => {
//     const selected = Array.from(e.target.files).map((file) => ({
//       id: crypto.randomUUID(),
//       file,
//       status: "pending",
//     }));
//     setFiles((prev) => [...prev, ...selected]);
//   };

//   return (
//     <div style={{ padding: 20 }}>
//       <h2>Upload Forms</h2>
//       <input type="file" accept="image/*" multiple onChange={onSelect} />
//       <UploadQueue items={files} setItems={setFiles} />
//     </div>
//   );
// }
