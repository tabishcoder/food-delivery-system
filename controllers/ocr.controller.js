import fs from "fs";
import OcrResult from "../models/OcrResult.model.js";
import { extractFromImage } from "../utils/azureOcr.util.js";

export const uploadAndProcess = async (req, res) => {
  try {
    const filePath = req.file.path;

    const { extractedData, confidence } = await extractFromImage(filePath);

    const record = await OcrResult.create({
      originalFileName: req.file.originalname,
      extractedData,
      confidence,
      status: "success",
    });

    fs.unlinkSync(filePath);

    res.status(200).json({
      success: true,
      data: record,
    });
  } catch (err) {
    console.error(err);
    if (req.file?.path) fs.unlinkSync(req.file.path);

    res.status(500).json({
      success: false,
      message: "OCR processing failed",
    });
  }
};

export const getAllResults = async (req, res) => {
  const data = await OcrResult.find().sort({ createdAt: -1 });
  res.json({ success: true, data });
};
