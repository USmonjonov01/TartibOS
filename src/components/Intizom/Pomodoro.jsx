import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Flex, Progress, Segmented, Typography } from "antd";
import { api, errorText, sabotChanged, cardStyle } from "./ui";

export default function Pomodoro() {
    const [session, setSession] = useState(null);
    const [endAt, setEndAt] = useState(0);
    const [now, setNow] = useState(() => Date.now());
    const [today, setToday] = useState(null);
    const [minutes, setMinutes] = useState(25);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    // Qolgan vaqt server soatiga tayanadi, fon rejimida ham adashmaydi
    const apply = (s, serverTime) => {
        setSession(s);
        setNow(Date.now());
        if (s) setEndAt(Date.now() + Date.parse(s.startedAt) + s.plannedMin * 60000 - Date.parse(serverTime));
    };

    const load = useCallback(
        () =>
            api.get("/pomodoro")
                .then(({ data }) => {
                    apply(data.session, data.serverTime);
                    setToday(data.today);
                })
                .catch((e) => setError(errorText(e))),
        []
    );

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        if (!session) return undefined;
        const id = setInterval(() => setNow(Date.now()), 500);
        return () => clearInterval(id);
    }, [session]);

    const run = async (fn) => {
        setBusy(true);
        setError("");
        try {
            await fn();
        } catch (e) {
            setError(errorText(e));
            await load();
        } finally {
            setBusy(false);
        }
    };

    const start = () =>
        run(async () => {
            const { data } = await api.post("/pomodoro", { plannedMin: minutes });
            apply(data.session, data.serverTime);
        });
    const finish = () =>
        run(async () => {
            await api.post(`/pomodoro/${session.id}/finish`);
            setSession(null);
            sabotChanged();
            await load();
        });
    const cancel = () =>
        run(async () => {
            await api.post(`/pomodoro/${session.id}/cancel`);
            setSession(null);
        });

    const left = Math.max(0, Math.ceil((endAt - now) / 1000));

    return (
        <Card title="Pomodoro: diqqat taymeri" style={cardStyle}>
            <Typography.Paragraph type="secondary">
                Vaqtni tanlang va bitta ishga e'tibor qarating. Tugagach "Yakunlash"ni bosing.
            </Typography.Paragraph>
            {session ? (
                <Flex vertical align="center" gap={12}>
                    <Progress
                        type="circle"
                        percent={100 - (left / (session.plannedMin * 60)) * 100}
                        format={() => `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`}
                    />
                    <Flex gap={8}>
                        <Button type="primary" disabled={left > 0} loading={busy} onClick={finish}>Yakunlash</Button>
                        <Button disabled={busy} onClick={cancel}>Bekor qilish</Button>
                    </Flex>
                </Flex>
            ) : (
                <Flex gap={8} wrap>
                    <Segmented
                        value={minutes}
                        onChange={setMinutes}
                        options={[15, 25, 45, 60].map((m) => ({ value: m, label: `${m} daq` }))}
                    />
                    <Button type="primary" loading={busy} onClick={start}>Boshlash</Button>
                </Flex>
            )}
            {today && <Typography.Paragraph type="secondary">Bugun: {today.count} ta, {today.minutes} daqiqa</Typography.Paragraph>}
            {error && <Alert type="error" message={error} />}
        </Card>
    );
}
