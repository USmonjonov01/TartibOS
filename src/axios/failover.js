import axios from "axios";
import { API_BASES } from "./baseUrl";

// Bir nechta backend orasida avtomatik almashish.
//
// - Barcha so'rovlar "faol" serverga ketadi (oxirgi ishlagani, localStorage'da eslab qolinadi).
// - Server javob bermasa (tarmoq xatosi) yoki shlyuz xatosi (502/503/504) bersa, so'rov
//   ro'yxatdagi keyingi serverga qayta yuboriladi.
// - Xavfsizlik: faqat GET so'rovlar timeout bo'lganda qayta yuboriladi. POST/PUT/PATCH/DELETE
//   timeout bo'lsa QAYTA YUBORILMAYDI — uxlab yotgan server uyg'onib, so'rovni baribir
//   bajarishi mumkin va ikkinchi serverga yuborish ma'lumotni ikki marta yozardi.
// - 4xx (401, 404, 422...) xatolari — server ishlayapti, almashilmaydi.
// - Faol server asosiy emas bo'lsa, asosiysi har 3 daqiqada /health bilan tekshiriladi va
//   tiklangan bo'lsa, qaytariladi.

const STORAGE_KEY = "tos_api_active";
const ATTEMPT_TIMEOUT_MS = 25 * 1000; // bepul host uyg'onishi uchun yetarli ~ birinchi urinish
const WAKE_TIMEOUT_MS = 90 * 1000; // hamma server yiqilgan bo'lsa, oxirgi urinish
const RECHECK_MS = 3 * 60 * 1000;
const GATEWAY = new Set([502, 503, 504]);

const read = () => {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
};
const write = (value) => {
    try {
        localStorage.setItem(STORAGE_KEY, value);
    } catch {
        // localStorage yopiq bo'lsa ham ishlayveradi
    }
};

let active = API_BASES.includes(read()) ? read() : API_BASES[0];
let recheckTimer = null;

export const getActiveBase = () => active;

const healthUrl = (base) => `${base.replace(/\/api$/, "")}/health`;

const scheduleRecheck = () => {
    if (recheckTimer || active === API_BASES[0] || typeof window === "undefined") return;
    recheckTimer = setInterval(async () => {
        try {
            const res = await fetch(healthUrl(API_BASES[0]), { signal: AbortSignal.timeout(8000) });
            if (res.ok) setActive(API_BASES[0]);
        } catch {
            // asosiy hali ishlamayapti
        }
    }, RECHECK_MS);
};

const setActive = (base) => {
    if (base === active) return;
    active = base;
    write(base);
    if (base === API_BASES[0]) {
        clearInterval(recheckTimer);
        recheckTimer = null;
    } else {
        scheduleRecheck();
    }
};

if (active !== API_BASES[0]) scheduleRecheck();

const isGetLike = (method) => ["get", "head", "options"].includes((method || "get").toLowerCase());

const shouldFailover = (error) => {
    const config = error.config;
    if (!config || axios.isCancel(error)) return false;
    if (error.response) return GATEWAY.has(error.response.status);
    // Javob umuman kelmadi: tarmoq xatosi yoki timeout
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return isGetLike(config.method);
    return true; // ERR_NETWORK (ulanish rad etildi, DNS, CORS...)
};

/**
 * Axios instance'ga failover ulaydi. MUHIM: networkNotifier'dan OLDIN chaqiring —
 * shunda qayta urinish muvaffaqiyatli bo'lsa, foydalanuvchiga xato toast'i chiqmaydi.
 */
export const attachFailover = (instance) => {
    if (API_BASES.length === 0) return;

    instance.interceptors.request.use((config) => {
        // Qayta urinish (retry) o'z manzilini o'zi belgilagan
        if (!config.__failover) {
            config.baseURL = active;
            if (isGetLike(config.method)) config.timeout = config.timeout || ATTEMPT_TIMEOUT_MS;
            else config.timeout = config.timeout || WAKE_TIMEOUT_MS;
        }
        return config;
    });

    instance.interceptors.response.use(
        (response) => {
            const base = response.config?.baseURL;
            if (base && API_BASES.includes(base) && base !== active) setActive(base);
            return response;
        },
        async (error) => {
            if (API_BASES.length < 2 || !shouldFailover(error)) throw error;

            const config = error.config;
            const startedWith = config.__failover?.tried || [config.baseURL];
            const getLike = isGetLike(config.method);
            let lastError = error;
            const tried = [...startedWith];

            // Qolgan serverlar (hali sinalmaganlar), ro'yxat tartibida
            const order = API_BASES.filter((b) => !tried.includes(b));
            for (const base of order) {
                tried.push(base);
                try {
                    const res = await axios.request({
                        ...config,
                        baseURL: base,
                        timeout: getLike ? ATTEMPT_TIMEOUT_MS : WAKE_TIMEOUT_MS,
                        __failover: { tried },
                    });
                    setActive(base);
                    return res;
                } catch (err) {
                    lastError = err;
                    if (!shouldFailover(err)) throw err; // server javob berdi (masalan 401/422) — shuni qaytaramiz
                }
            }

            // Hammasi yiqilgan bo'lsa, GET uchun oxirgi bor: uxlab yotgan serverlar
            // uyg'onishi uchun uzoq kutamiz (asosiy serverga).
            if (getLike && !config.__failover?.wake) {
                try {
                    const res = await axios.request({
                        ...config,
                        baseURL: API_BASES[0],
                        timeout: WAKE_TIMEOUT_MS,
                        __failover: { tried: [], wake: true },
                    });
                    setActive(API_BASES[0]);
                    return res;
                } catch (err) {
                    lastError = err;
                }
            }
            throw lastError;
        }
    );
};
