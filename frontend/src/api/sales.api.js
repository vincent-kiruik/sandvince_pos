import axiosInstance from "./axiosInstance";

export const getSalesApi = (params) => axiosInstance.get("/sales/", { params });
export const getSaleApi = (id) => axiosInstance.get(`/sales/${id}/`);
export const createSaleApi = (data) => axiosInstance.post("/sales/", data);
export const cancelSaleApi = (id) => axiosInstance.post(`/sales/${id}/cancel/`);

export const getCreditsApi = (params) =>
  axiosInstance.get("/sales/credits/", { params });
export const getCreditApi = (id) => axiosInstance.get(`/sales/credits/${id}/`);
export const payCreditApi = (id, data) =>
  axiosInstance.post(`/sales/credits/${id}/pay/`, data);
export const getCreditSummaryApi = () =>
  axiosInstance.get("/sales/credits/summary/");
export const updateCreditApi = (id, data) =>
  axiosInstance.put(`/sales/credits/${id}/`, data);
