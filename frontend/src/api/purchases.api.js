import axiosInstance from "./axiosInstance";

export const getPurchasesApi = (params) =>
  axiosInstance.get("/purchases/", { params });
export const getPurchaseApi = (id) => axiosInstance.get(`/purchases/${id}/`);
export const createPurchaseApi = (data) =>
  axiosInstance.post("/purchases/", data);
