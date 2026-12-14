import axios from "axios";
export const api = axios.create({ baseURL: "/api/v1", withCredentials: true });
export const errorText = (error) => {
  const info = error.response?.data?.error;
  return (
    info?.details
      ?.map(({ path, message }) => [path, message].filter(Boolean).join(" — "))
      .join(". ") ||
    info?.message ||
    error.message
  );
};
