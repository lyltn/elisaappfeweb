import axios from "axios";

export const apiClient = axios.create({
  baseURL: "", // dùng vite proxy: gọi /api/...
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});
