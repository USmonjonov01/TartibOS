import { useState, useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { Wrap, Hint } from "./style";

/* Chrome `beforeinstallprompt` hodisasini bir marta, sahifa yuklanishi bilan yuboradi.
   Shuning uchun uni komponent ichida emas, modul darajasida ushlab qolamiz. */
let promptEvent = null;
let installed = false;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        promptEvent = e;
        emit();
    });
    window.addEventListener("appinstalled", () => {
        installed = true;
        promptEvent = null;
        emit();
    });
}

const subscribe = (l) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

const isStandalone = () =>
    window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;

const platform = () => {
    const ua = navigator.userAgent;
    if (/android/i.test(ua)) return "android";
    // iPadOS o'zini Mac deb tanishtiradi, sensorli ekranidan ajratamiz
    if (/iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
    return "other";
};

const HINTS = {
    android: "Chrome'da o'ng yuqoridagi ⋮ menyusini oching va “Ilovani o'rnatish” yoki “Bosh ekranga qo'shish”ni tanlang.",
    ios: "Safari'da “Ulashish” tugmasini bosing va “Bosh ekranga qo'shish”ni tanlang.",
};

export default function InstallApp({ className }) {
    const event = useSyncExternalStore(subscribe, () => promptEvent);
    const done = useSyncExternalStore(subscribe, () => installed);
    const [hint, setHint] = useState(false);
    const os = platform();

    // Ilova ichida ochilgan yoki o'rnatib bo'lingan — tugma kerak emas.
    // Kompyuterda brauzer o'rnatishni taklif qilmasa, ko'rsatadigan narsa yo'q.
    if (done || isStandalone() || (!event && os === "other")) return null;

    const install = async () => {
        if (!event) {
            setHint((v) => !v);
            return;
        }
        event.prompt();
        await event.userChoice;
        // Bitta hodisani faqat bir marta ishlatsa bo'ladi
        promptEvent = null;
        emit();
    };

    return (
        <Wrap className={className}>
            <button
                type="button"
                className="tos-btn tos-btn--line"
                onClick={install}
                aria-expanded={event ? undefined : hint}
            >
                <Download size={18} /> Ilovani o'rnatish
            </button>
            {hint && !event && <Hint role="status">{HINTS[os]}</Hint>}
        </Wrap>
    );
}
