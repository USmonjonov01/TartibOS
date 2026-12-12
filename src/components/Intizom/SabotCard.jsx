import { useEffect, useState } from "react";
import { Button, Card, Progress, Typography } from "antd";
import { api, sabotChanged, cardStyle } from "./ui";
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
        <Card title={`Intizom darajasi ${d.level} · ${d.rank}`} style={cardStyle}>
            <Progress percent={max ? 100 : Math.floor((d.levelXp / d.levelNeed) * 100)} />
            <Typography.Paragraph type="secondary">
                {max ? "Eng yuqori daraja" : `Keyingi darajagacha ${d.levelNeed - d.levelXp} sabot`} · Bugun +{d.today.earned}
                {d.today.penalty ? `, −${Math.abs(d.today.penalty)}` : ""} (kunlik chegara {d.today.cap})
            </Typography.Paragraph>
            {onClick ? (
                <Button onClick={onClick}>Chellenj va pomodoro</Button>
            ) : (
                <Typography.Text type="secondary">
                    Sabot odat, missiya, bosqich, chellenj va pomodoro bajarganda beriladi.
                </Typography.Text>
            )}
        </Card>
    );
}
