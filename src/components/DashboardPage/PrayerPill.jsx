import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../Sabot/ui";
import { PrayerNote } from "../Dashboard/style";

const NAMES = { fajr: "Bomdod", dhuhr: "Peshin", asr: "Asr", maghrib: "Shom", isha: "Xufton" };
const CACHE = "prayerTimes";

const cached = () => {
    try {
        return JSON.parse(localStorage.getItem(CACHE));
    } catch {
        return null;
    }
};

// "Navbatdagi ish" kartasi ostida keyingi namoz vaqti. Server javob bermasa oxirgi vaqt yoki taklif.
export default function PrayerPill() {
    const navigate = useNavigate();
    const [data, setData] = useState(cached);
    const [, tick] = useState(0);

    useEffect(() => {
        const load = () =>
            api.get("/prayer/today")
                .then((r) => {
                    setData(r.data);
                    localStorage.setItem(CACHE, JSON.stringify(r.data));
                })
                .catch((e) => {
                    if (e.response?.status !== 409) return;
                    setData(null);
                    localStorage.removeItem(CACHE);
                });
        load();
        const id = setInterval(() => {
            tick((n) => n + 1);
            load();
        }, 60_000);
        return () => clearInterval(id);
    }, []);

    const zone = { timeZone: "Asia/Tashkent" };
    const date = new Date().toLocaleDateString("en-CA", zone);
    const now = new Date().toLocaleTimeString("en-GB", { ...zone, hour: "2-digit", minute: "2-digit" });
    // Eskirgan keshdan boshqa kunning vaqtini ko'rsatmaymiz
    const today = [data?.today, data?.tomorrow].find((d) => d?.date === date);
    const next = today && Object.keys(NAMES).find((k) => today[k] > now);
    const time = next ? today[next] : today && data.tomorrow.date !== date ? data.tomorrow.fajr : null;

    return (
        <PrayerNote type="button" onClick={() => navigate("/profile")} title="Namoz sozlamalari">
            {time ? `${NAMES[next || "fajr"]} ${time}` : "Namoz vaqtini yoqish"}
        </PrayerNote>
    );
}
