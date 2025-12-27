// import fs from "fs";
// import OcrResult from "../models/OcrResult.model.js";
// import { extractFromImage } from "../utils/azureOcr.util.js";

// export const uploadAndProcess = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res
//         .status(400)
//         .json({ success: false, message: "No file uploaded" });
//     }

//     const { extractedData, confidence } = await extractFromImage(
//       req.file.buffer
//     );

//     const record = await OcrResult.create({
//       originalFileName: req.file.originalname,
//       extractedData,
//       confidence,
//       status: "success",
//     });

//     res.status(200).json({ success: true, data: record });
//   } catch (err) {
//     console.error("OCR Controller Error:", err.message);

//     res.status(500).json({
//       success: false,
//       message: "OCR processing failed",
//     });
//   }
// };



// export const getAllResults = async (req, res) => {
//   const data = await OcrResult.find().sort({ createdAt: -1 });
//   res.json({ success: true, data });
// };
