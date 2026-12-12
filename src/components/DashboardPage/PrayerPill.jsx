import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Moon } from "lucide-react";
import { tokens } from "../../theme/tokens";
import { api } from "../Intizom/ui";
import { CompactPill, PillIconBox, PillBody, PillValue, PillLabel } from "../Dashboard/style";

const NAMES = { fajr: "Bomdod", dhuhr: "Peshin", asr: "Asr", maghrib: "Shom", isha: "Xufton" };
const CACHE = "prayerTimes";

const cached = () => {
    try {
        return JSON.parse(localStorage.getItem(CACHE));
    } catch {
        return null;
    }
};

// Karta doim o'z joyida turadi: server javob bermasa oxirgi vaqtlar yoki "—"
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
        <CompactPill $clickable onClick={() => navigate("/intizom")} title="Keyingi namoz">
            <PillIconBox $bg={tokens.colors.amberSoft}>
                <Moon size={14} color={tokens.colors.amber} />
            </PillIconBox>
            <PillBody>
                <PillValue>{time || "—"}</PillValue>
                <PillLabel>{time ? NAMES[next || "fajr"] : "Namoz"}</PillLabel>
            </PillBody>
        </CompactPill>
    );
}
