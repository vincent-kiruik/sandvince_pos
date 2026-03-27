import axiosInstance from "./axiosInstance";

export const getUsersApi = () => axiosInstance.get("/users/");
export const getUserApi = (id) => axiosInstance.get(`/users/${id}/`);
export const createUserApi = (data) => axiosInstance.post("/users/", data);
export const updateUserApi = (id, data) =>
  axiosInstance.put(`/users/${id}/`, data);
export const deleteUserApi = (id) => axiosInstance.delete(`/users/${id}/`);
