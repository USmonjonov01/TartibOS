import { getTodayHabits } from "../../utils/routine";

// Server availableAt bermaguncha taxmin: bugungi odatlar boshlanish vaqtining medianasi
export const activeTime = (routines) => {
    const starts = getTodayHabits(routines, new Date()).map((h) => h.start).filter(Boolean).sort();
    return starts[Math.floor(starts.length / 2)] || "18:00";
};
export const isDue = (time) => new Date().toTimeString().slice(0, 5) >= time;
// Qabul qilingani birinchi, keyin navbatdagi taklif
export const pickChallenge = (list) =>
    list.find((c) => c.status === "accepted") || list.find((c) => c.status === "offered");
