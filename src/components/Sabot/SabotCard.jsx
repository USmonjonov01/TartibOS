import { Card, Progress, Typography } from "antd";
import { cardStyle } from "./ui";
import useSabot from "./useSabot";

export default function SabotCard() {
    const d = useSabot();

    if (!d) return null;
    const max = d.level >= d.maxLevel;
    const pct = max ? 100 : Math.floor((d.levelXp / d.levelNeed) * 100);

    return (
        <Card title={`Intizom darajasi ${d.level} · ${d.rank}`} style={cardStyle}>
            <Progress percent={pct} />
            <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
                {max ? "Eng yuqori daraja" : `Keyingi darajagacha ${d.levelNeed - d.levelXp} sabot`} · Bugun +{d.today.earned}
                {d.today.penalty ? `, −${Math.abs(d.today.penalty)}` : ""} (kunlik chegara {d.today.cap})
            </Typography.Paragraph>
            <Typography.Text type="secondary">
                Sabot odat, missiya, bosqich, chellenj va pomodoro bajarganda beriladi.
            </Typography.Text>
        </Card>
    );
}
