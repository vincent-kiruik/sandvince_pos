import axiosInstance from "./axiosInstance";

export const loginApi = (credentials) =>
  axiosInstance.post("/auth/login/", credentials);

export const logoutApi = (refresh) =>
  axiosInstance.post("/auth/logout/", { refresh });

export const getMeApi = () => axiosInstance.get("/auth/me/");
