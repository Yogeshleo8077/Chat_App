// src/api/authApi.js
import API from "./http";

export const registerApi = (data) => API.post("/auth/register", data);
export const loginApi = (data) => API.post("/auth/login", data);
