import axiosInstance from "./axiosInstance";

export const getSalesApi = (params) => axiosInstance.get("/sales/", { params });
export const getSaleApi = (id) => axiosInstance.get(`/sales/${id}/`);
export const createSaleApi = (data) => axiosInstance.post("/sales/", data);
export const cancelSaleApi = (id) => axiosInstance.post(`/sales/${id}/cancel/`);
