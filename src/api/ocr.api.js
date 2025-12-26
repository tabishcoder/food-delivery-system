import axios from "axios";

const API = axios.create({
  baseURL:
    "https://gharkaakhana-api-b6bdaaawcya9avhe.centralindia-01.azurewebsites.net/api/ocr",
});

export const uploadImage = (file) => {
  const formData = new FormData();
  formData.append("image", file);
  return API.post("/upload", formData);
};

export const fetchResults = () => API.get("/results");
