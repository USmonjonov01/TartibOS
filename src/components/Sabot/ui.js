import axios from "axios";

// Bildirishnomasiz instance: xatolar har bir bo'lim ichida ko'rsatiladi
// Loyihaning boshqa axios nusxalari bilan bir xil manzil: .../api. VITE_API Vercelda
// berilmagan bo'lsa ham ishlashi uchun boshqa o'zgaruvchilarga tayanadi.
const env = import.meta.env;
export const API_BASE = env.VITE_API || env.VITE_API_GOALS || env.VITE_API_ROUTINE || env.VITE_API_MISSIONS;
export const api = axios.create({ baseURL: API_BASE });
api.interceptors.request.use((c) => {
    const token = localStorage.getItem("token");
    if (token) c.headers.Authorization = `Bearer ${token}`;
    return c;
});
export const errorText = (e) => e.response?.data?.message || "So'rov bajarilmadi";
// Sabot o'zgarishi mumkin bo'lgan amaldan keyin chaqiriladi
export const sabotChanged = () => window.dispatchEvent(new Event("sabot"));
export const cardStyle = { marginBottom: 16 };
