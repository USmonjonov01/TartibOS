import axios from "axios";

// Bildirishnomasiz instance: xatolar har bir bo'lim ichida ko'rsatiladi
export const api = axios.create({ baseURL: import.meta.env.VITE_API });
api.interceptors.request.use((c) => {
    const token = localStorage.getItem("token");
    if (token) c.headers.Authorization = `Bearer ${token}`;
    return c;
});
export const errorText = (e) => e.response?.data?.message || "So'rov bajarilmadi";
// Sabot o'zgarishi mumkin bo'lgan amaldan keyin chaqiriladi
export const sabotChanged = () => window.dispatchEvent(new Event("sabot"));
export const cardStyle = { marginBottom: 16 };
