import axios from "axios";
import styled from "styled-components";
import { tokens } from "../../theme/tokens";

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

export const Box = styled.section`
    padding: 18px 22px;
    margin-bottom: 20px;
    border-radius: ${tokens.radius.lg};
    border: 1px solid ${tokens.colors.hairline};
    background: ${tokens.colors.surface};
    color: ${tokens.colors.textPrimary};
    h3 { margin: 0 0 10px; }
    p { margin: 4px 0; color: ${tokens.colors.textSecondary}; }
    button, select, input {
        font: inherit;
        padding: 7px 14px;
        margin: 6px 8px 0 0;
        border-radius: 8px;
        border: 1px solid ${tokens.colors.hairline};
        background: ${tokens.colors.surfaceRaised};
        color: ${tokens.colors.textPrimary};
    }
    button { cursor: pointer; }
    button:disabled { opacity: 0.5; cursor: default; }
`;
