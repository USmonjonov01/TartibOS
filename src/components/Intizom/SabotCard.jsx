import { useEffect, useState } from "react";
import { api, Box, sabotChanged } from "./ui";
import { routineApi, missionApi, goalApi } from "../../axios";

export default function SabotCard({ onClick }) {
    const [d, setD] = useState(null);

    useEffect(() => {
        let active = true;
        const load = () =>
            api.get("/discipline")
                .then((r) => active && setD(r.data.discipline))
                .catch(() => {});
        load();
        // Odat, missiya yoki bosqich saqlangach ball qayta o'qiladi
        const ids = [routineApi, missionApi, goalApi].map((i) => [
            i,
            i.interceptors.response.use((res) => {
                if (res.config.method !== "get") sabotChanged();
                return res;
            }),
        ]);
        window.addEventListener("sabot", load);
        return () => {
            active = false;
            window.removeEventListener("sabot", load);
            ids.forEach(([i, id]) => i.interceptors.response.eject(id));
        };
    }, []);

    if (!d) return null;
    const max = d.level >= d.maxLevel;

    return (
        <Box>
            <h3>Intizom darajasi {d.level} · {d.rank}</h3>
            <progress
                style={{ width: "100%" }}
                value={max ? 1 : d.levelXp}
                max={max ? 1 : d.levelNeed}
                aria-label="Keyingi darajagacha"
            />
            <p>
                {max ? "Eng yuqori daraja" : `${d.levelXp} / ${d.levelNeed} sabot`} · Bugun +{d.today.earned}
                {d.today.penalty ? `, −${Math.abs(d.today.penalty)}` : ""} (chegara {d.today.cap})
            </p>
            {onClick && <button type="button" onClick={onClick}>Chellenj, pomodoro, namoz →</button>}
        </Box>
    );
}
