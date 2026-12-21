import { getDateStr, getDateForWeekDay } from "./date";

// Odatni muzlatish (ta'til rejimi) yordamchilari — backend src/lib/freeze.js bilan bir xil mantiq.
// Muzlatish SANA ORALIG'I: startDate..endDate (ikkala kun ham muzlagan), endDate=null — muddatsiz.
// Muzlagan kunlar statistika, tarix va dashboard hisobiga kirmaydi; o'tmish kunlar o'zgarmaydi.

export const MAX_NOTIFY_DAYS = 5;

export const freezeCoversDate = (freeze, dateStr) =>
    freeze.startDate <= dateStr && (freeze.endDate == null || dateStr <= freeze.endDate);

export const isFrozenOn = (freezes, key, dateStr) =>
    (freezes || []).some((f) => f.habitKey === key && freezeCoversDate(f, dateStr));

// Berilgan sanada muzlagan odatlar kalitlari
export const frozenKeysOn = (freezes, dateStr) =>
    new Set((freezes || []).filter((f) => freezeCoversDate(f, dateStr)).map((f) => f.habitKey));

// weekId + dayKey -> "YYYY-MM-DD" (haftalik yozuvlar uchun aniq sana)
export const dateStrForWeekDay = (weekId, dayKey) => {
    const d = getDateForWeekDay(weekId, dayKey);
    return d ? getDateStr(d) : null;
};

// Haftalik yozuvdagi kun uchun muzlagan odatlar kalitlari
export const frozenKeysForWeekDay = (freezes, weekId, dayKey) => {
    const dateStr = dateStrForWeekDay(weekId, dayKey);
    return dateStr ? frozenKeysOn(freezes, dateStr) : new Set();
};

// "YYYY-MM-DD" ± n kun (mahalliy kalendar bo'yicha)
export const addDaysStr = (dateStr, n) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    return getDateStr(new Date(y, m - 1, d + n));
};

// Muzlatish tugashiga necha kun qolgani (bugun = 0, oxirgi muzlagan kun). Muddatsiz bo'lsa null.
export const daysUntilEnd = (freeze, todayStr) => {
    if (freeze.endDate == null) return null;
    const [y1, m1, d1] = todayStr.split("-").map(Number);
    const [y2, m2, d2] = freeze.endDate.split("-").map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
};

// "upcoming" (hali boshlanmagan) | "active" (hozir muzlagan) | "ended" (tugagan)
export const getFreezeStatus = (freeze, todayStr) => {
    if (freeze.endDate != null && freeze.endDate < todayStr) return "ended";
    if (freeze.startDate > todayStr) return "upcoming";
    return "active";
};

// Odat uchun hozir faol yoki kelajakdagi muzlatish (tugaganlari hisobga olinmaydi)
export const getCurrentFreezeFor = (freezes, key, todayStr) =>
    (freezes || [])
        .filter((f) => f.habitKey === key && getFreezeStatus(f, todayStr) !== "ended")
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] || null;

const MONTHS_UZ = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];

// "2026-12-22" -> "22 dek"; boshqa yil bo'lsa yil ham qo'shiladi
export const formatFreezeDate = (dateStr, todayStr = getDateStr()) => {
    if (!dateStr) return "";
    const [y, m, d] = dateStr.split("-").map(Number);
    const base = `${d} ${MONTHS_UZ[m - 1]}`;
    return String(y) === todayStr.slice(0, 4) ? base : `${base} ${y}`;
};

// Kartada ko'rsatiladigan qisqa matn: "22 dek – 10 yan" yoki "22 dekdan muddatsiz"
export const formatFreezeRange = (freeze, todayStr = getDateStr()) =>
    freeze.endDate == null
        ? `${formatFreezeDate(freeze.startDate, todayStr)} dan muddatsiz`
        : `${formatFreezeDate(freeze.startDate, todayStr)} – ${formatFreezeDate(freeze.endDate, todayStr)}`;
