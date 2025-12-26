import axios from "axios";

const API = axios.create({
  baseURL:
    "http://localhost:4000/api/ocr",
});

export const uploadImage = (file) => {
  const formData = new FormData();
  formData.append("image", file);
  return API.post("/upload", formData);
};

export const fetchResults = () => API.get("/results");
