// src/api/http.js
import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

// Add token from localStorage
API.interceptors.request.use((config) => {
  const saved = localStorage.getItem("auth");
  if (saved) {
    const auth = JSON.parse(saved);
    if (auth?.token) {
      config.headers.Authorization = `Bearer ${auth.token}`;
    }
  }
  return config;
});

export default API;
