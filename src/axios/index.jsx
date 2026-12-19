import axios from "axios";
import { attachNetworkNotifier } from "./networkNotifier";
import { API_BASE, pick } from "./baseUrl";
import { attachFailover } from "./failover";

const attachAuthInterceptor = (apiInstance) => {
    apiInstance.interceptors.request.use((config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    });
};

// Foydalanuvchi ro'yxatdan o'tishi / kirishi uchun
export const authApi = axios.create({
    baseURL: API_BASE,
});
attachAuthInterceptor(authApi);
attachFailover(authApi);
attachNetworkNotifier(authApi, "Hisob");

// Routine (odatlar) va haftalik statuslar uchun
export const routineApi = axios.create({
    baseURL: pick(import.meta.env.VITE_API_ROUTINE),
});
attachAuthInterceptor(routineApi);
attachFailover(routineApi);
attachNetworkNotifier(routineApi, (config) =>
    (config.url || "").includes("/weeks") ? "Haftalik holat" : "Odat"
);

// Missiyalar va kunlik review uchun
export const missionApi = axios.create({
    baseURL: pick(import.meta.env.VITE_API_MISSIONS),
});
attachAuthInterceptor(missionApi);
attachFailover(missionApi);
attachNetworkNotifier(missionApi, "Missiya");

export const dailyReviewApi = axios.create({
    baseURL: pick(import.meta.env.VITE_API_DAILYREVIEW),
});
attachAuthInterceptor(dailyReviewApi);
attachFailover(dailyReviewApi);
attachNetworkNotifier(dailyReviewApi, "Kunlik xulosa");

// Maqsadlar (Goal) va Yo'l xaritasi bosqichlari uchun
export const goalApi = axios.create({
    baseURL: pick(import.meta.env.VITE_API_GOALS),
});
attachAuthInterceptor(goalApi);
attachFailover(goalApi);
attachNetworkNotifier(goalApi, (config) =>
    (config.url || "").includes("/steps") ? "Bosqich" : "Maqsad"
);

export default authApi;
