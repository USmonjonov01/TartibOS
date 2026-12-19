// Backend manzillari. Loyiha bir nechta serverda (Fly.io, Render, SnapDeploy)
// parallel ishlaydi va hammasi BITTA bazaga ulangan. Ro'yxatdagi birinchisi —
// asosiy; u javob bermasa, so'rovlar navbatdagisiga o'tadi (qarang: failover.js).
//
// Ro'yxatni Vercelda VITE_API_URLS (vergul bilan ajratilgan, oxiri /api bilan)
// orqali almashtirish mumkin. Manzillar ochiq va Network bo'limida ko'rinadi, maxfiy emas.
const env = import.meta.env;

const DEFAULT_BASES = [
    "https://tartibos-backend.fly.dev/api", // Fly.io — asosiy
    "https://tartibos-api.onrender.com/api", // Render
    "https://tartibos-backend-ef040.containers.snapdeploy.app/api", // SnapDeploy
];

const clean = (url) => String(url || "").trim().replace(/\/+$/, "");
const unique = (list) => [...new Set(list.map(clean).filter(Boolean))];

const single = env.VITE_API || env.VITE_API_GOALS || env.VITE_API_ROUTINE || env.VITE_API_MISSIONS;

const resolveBases = () => {
    if (env.VITE_API_URLS) return unique(env.VITE_API_URLS.split(","));
    // Lokal ishlab chiqishda (npm run dev) — bitta manzil (odatda lokal backend)
    if (!env.PROD) return unique([single || DEFAULT_BASES[0]]);
    // Production: Vercelda eski VITE_API qolgan bo'lsa ham failover ishlashi uchun
    // standart ro'yxat ustun; eski manzil ro'yxatda bo'lmasa, oxiriga qo'shiladi.
    return unique([...DEFAULT_BASES, single]);
};

export const API_BASES = resolveBases();

// Bazaviy qiymat: birinchi (asosiy) manzil. Haqiqiy manzilni failover.js har so'rovda
// faol serverga almashtiradi.
export const API_BASE = API_BASES[0];

export const pick = () => API_BASE;
