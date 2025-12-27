// import { useEffect, useState } from "react";
// import { fetchResults } from "../../api/ocr.api";
// import { exportToExcel } from "./exportExcel";

// export default function Results() {
//   const [data, setData] = useState([]);

//   useEffect(() => {
//     fetchResults().then((res) => setData(res.data.data));
//   }, []);

//   return (
//     <div style={{ padding: 20 }}>
//       <h2>OCR Results</h2>
//       <button onClick={() => exportToExcel(data)}>Export Excel</button>

//       <pre style={{ marginTop: 20 }}>{JSON.stringify(data, null, 2)}</pre>
//     </div>
//   );
// }
