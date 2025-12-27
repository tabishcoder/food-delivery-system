// import { useEffect, useState } from "react";
// import { uploadImage } from "../../api/ocr.api";
// import QueueItem from "./QueueItem";

// export default function UploadQueue({ items, setItems }) {
//   const [processing, setProcessing] = useState(false);

//   useEffect(() => {
//     if (processing) return;

//     const next = items.find((i) => i.status === "pending");
//     if (!next) return;

//     process(next);
//   }, [items]);

//   const process = async (item) => {
//     setProcessing(true);
//     update(item.id, "processing");

//     try {
//       await uploadImage(item.file);
//       update(item.id, "done");
//     } catch {
//       update(item.id, "error");
//     }

//     setProcessing(false);
//   };

//   const update = (id, status) => {
//     setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
//   };

//   return (
//     <div style={{ marginTop: 20 }}>
//       {items.map((item) => (
//         <QueueItem key={item.id} item={item} />
//       ))}
//     </div>
//   );
// }
