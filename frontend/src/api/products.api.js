import axiosInstance from "./axiosInstance";

export const getProductsApi = (params) =>
  axiosInstance.get("/products/", { params });
export const getProductApi = (id) => axiosInstance.get(`/products/${id}/`);
export const createProductApi = (formData) =>
  axiosInstance.post("/products/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const updateProductApi = (id, formData) =>
  axiosInstance.put(`/products/${id}/`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const deleteProductApi = (id) =>
  axiosInstance.delete(`/products/${id}/`);

export const getCategoriesApi = () =>
  axiosInstance.get("/products/categories/");
export const createCategoryApi = (data) =>
  axiosInstance.post("/products/categories/", data);

export const getVariantsApi = (productId) =>
  axiosInstance.get(`/products/${productId}/variants/`);
export const createVariantApi = (productId, data) =>
  axiosInstance.post(`/products/${productId}/variants/`, data);
export const updateVariantApi = (productId, id, data) =>
  axiosInstance.put(`/products/${productId}/variants/${id}/`, data);
export const deleteVariantApi = (productId, id) =>
  axiosInstance.delete(`/products/${productId}/variants/${id}/`);

export const importProductsApi = (formData) =>
  axiosInstance.post("/products/import/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const updateCategoryApi = (id, data) =>
  axiosInstance.put(`/products/categories/${id}/`, data);

export const deleteCategoryApi = (id) =>
  axiosInstance.delete(`/products/categories/${id}/`);