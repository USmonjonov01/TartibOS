import { useEffect, useState } from "react";
import styled from "styled-components";
import { tokens } from "../../theme/tokens";
import { api } from "../Intizom/ui";

const NAMES = { fajr: "Bomdod", sunrise: "Quyosh", dhuhr: "Peshin", asr: "Asr", maghrib: "Shom", isha: "Xufton" };

// sticky: sidebar ustiga chiqmaydi va kontent oxirini yopib qo'ymaydi
const Bar = styled.div`
    position: sticky;
    bottom: 0;
    z-index: 5;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 4px;
    padding: 8px 12px calc(8px + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid ${tokens.colors.hairline};
    background: ${tokens.colors.surface};

    @media (max-width: 480px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
`;

const Item = styled.div`
    text-align: center;
    font-size: 12px;
    border-radius: 8px;
    padding: 4px 0;
    color: ${(p) => (p.$next ? tokens.colors.amber : tokens.colors.textSecondary)};
    background: ${(p) => (p.$next ? tokens.colors.amberSoft : "transparent")};
    strong { display: block; font-size: 14px; }
`;

const tashkentNow = () =>
    new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" });

export default function PrayerBar() {
    const [times, setTimes] = useState(null);
    const [now, setNow] = useState(tashkentNow);

    useEffect(() => {
        const load = async () => {
            setNow(tashkentNow());
            try {
                const { data } = await api.get("/prayer/settings");
                if (!data.settings.enabled || !data.settings.region) return;
                const res = await api.get("/prayer/today");
                setTimes(res.data.today);
            } catch {
                // ixtiyoriy bo'lim: xatoda panel ko'rsatilmaydi
            }
        };
        load();
        const id = setInterval(load, 60_000);
        return () => clearInterval(id);
    }, []);

    if (!times) return null;
    const next = Object.keys(NAMES).find((k) => k !== "sunrise" && times[k] > now) || "fajr";

    return (
        <Bar aria-label="Namoz vaqtlari">
            {Object.entries(NAMES).map(([key, name]) => (
                <Item key={key} $next={key === next}>
                    {name}
                    <strong>{times[key]}</strong>
                </Item>
            ))}
        </Bar>
    );
}
