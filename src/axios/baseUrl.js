// Backend manzili. Vercelda VITE_API* o'zgaruvchilari berilmagan bo'lsa ham
// sayt ishlashi uchun oxirgi zaxira sifatida ochiq API manzili turadi
// (u brauzerning Network bo'limida ham ko'rinadi, maxfiy emas).
const env = import.meta.env;

export const API_BASE =
    env.VITE_API ||
    env.VITE_API_GOALS ||
    env.VITE_API_ROUTINE ||
    env.VITE_API_MISSIONS ||
    "https://tartibos-api.onrender.com/api";

export const pick = (value) => value || API_BASE;
