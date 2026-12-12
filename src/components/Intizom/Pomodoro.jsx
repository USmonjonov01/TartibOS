import { useCallback, useEffect, useState } from "react";
import { api, Box, errorText, sabotChanged } from "./ui";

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
        <Box>
            <h3>Pomodoro</h3>
            {session ? (
                <>
                    <h1 style={{ margin: 0 }}>
                        {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
                    </h1>
                    <button type="button" disabled={busy || left > 0} onClick={finish}>Yakunlash</button>
                    <button type="button" disabled={busy} onClick={cancel}>Bekor qilish</button>
                </>
            ) : (
                <>
                    <select aria-label="Davomiyligi" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                        {[15, 25, 45, 60, 90].map((m) => <option key={m} value={m}>{m} daqiqa</option>)}
                    </select>
                    <button type="button" disabled={busy} onClick={start}>Boshlash</button>
                </>
            )}
            {today && <p>Bugun: {today.count} ta, {today.minutes} daqiqa</p>}
            {error && <p role="alert">{error}</p>}
        </Box>
    );
}
