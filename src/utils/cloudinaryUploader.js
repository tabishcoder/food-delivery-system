// utils/uploadToCloudinary.js

export const uploadToCloudinary = async (file) => {
  try {
    if (!file) throw new Error("No file provided");

    // Cloudinary credentials from .env
    const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset)
      throw new Error("Cloudinary credentials not set in .env");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await res.json();

    if (!res.ok) throw new Error(data.error?.message || "Upload failed");

    return data.secure_url; // This is your image URL
  } catch (err) {
    console.error("Cloudinary upload error:", err);
    throw err;
  }
};
