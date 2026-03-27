import axiosInstance from "./axiosInstance";

export const getDashboardApi = () => axiosInstance.get("/reports/dashboard/");
export const getSalesReportApi = (params) =>
  axiosInstance.get("/reports/sales/", { params });
export const getStockReportApi = (params) =>
  axiosInstance.get("/reports/stock/", { params });
export const getTopProductsApi = (params) =>
  axiosInstance.get("/reports/top-products/", { params });
export const getProfitReportApi = (params) =>
  axiosInstance.get("/reports/profit/", { params });
