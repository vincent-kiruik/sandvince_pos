import axiosInstance from "./axiosInstance";

export const getUsersApi = () => axiosInstance.get("/auth/users/");
export const getUserApi = (id) => axiosInstance.get(`/auth/users/${id}/`);
export const createUserApi = (data) => axiosInstance.post("/auth/users/", data);
export const updateUserApi = (id, data) =>
  axiosInstance.put(`/auth/users/${id}/`, data);
export const deleteUserApi = (id) => axiosInstance.delete(`/auth/users/${id}/`);
