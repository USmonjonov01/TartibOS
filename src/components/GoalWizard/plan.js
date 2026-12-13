export const DEFAULT_PLAN = { freeTimes: [], dailyHours: 2, daysPerWeek: 5, deadline: "" };

// Backend bo'sh satrni qabul qilmaydi — muddat tanlanmagan bo'lsa yubormaymiz
export const planPayload = (plan) => ({ ...plan, deadline: plan.deadline || undefined });
