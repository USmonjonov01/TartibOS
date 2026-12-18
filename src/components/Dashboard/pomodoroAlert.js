// Fokus vaqti tugaganda foydalanuvchini ogohlantirish: ovoz + brauzer bildirishnomasi.

let ctx = null;

// Brauzerlar ovozni faqat foydalanuvchi harakatidan keyin ruxsat beradi,
// shuning uchun "Boshlash" bosilganda chaqiriladi.
export const prepareAlert = () => {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && !ctx) ctx = new AudioCtx();
        ctx?.resume?.();
        if ("Notification" in window && Notification.permission === "default") {
            Notification.requestPermission().catch(() => {});
        }
    } catch {
        // ovoz yoki bildirishnoma bo'lmasa ham taymer ishlayveradi
    }
};

const beep = (start, freq) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.5);
};

export const fireAlert = (minutes) => {
    try {
        if (ctx) {
            ctx.resume?.();
            const t = ctx.currentTime + 0.05;
            [880, 1100, 1320].forEach((f, i) => beep(t + i * 0.55, f));
        }
    } catch {
        // ovoz chiqmasa ham bildirishnoma ishlaydi
    }
    try {
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification("Fokus vaqti tugadi", {
                body: `${minutes} daqiqa tugadi. Yakunlash tugmasini bossangiz, sabot qo'shiladi.`,
                icon: "/icon-192.png",
                tag: "tartibos-pomodoro",
            });
        }
    } catch {
        // ba'zi mobil brauzerlar Notification konstruktorini qo'llamaydi
    }
};
