import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Flex, Popover, Progress, Segmented, Typography } from "antd";
import { Timer } from "lucide-react";
import { tokens } from "../../theme/tokens";
import { CompactPill, PillIconBox, PillBody, PillValue, PillLabel } from "./style";
import { api, errorText, sabotChanged } from "../Sabot/ui";
import { prepareAlert, fireAlert } from "./pomodoroAlert";

// "Navbatdagi ish" kartasidagi tugma: bosilganda taymer oynasi ochiladi
export default function PomodoroButton() {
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
            prepareAlert();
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
    const clock = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
    const ready = Boolean(session) && left === 0;

    // Vaqt tugaganini shu sahifa ochiq turganda ko'rgan bo'lsak ovoz va bildirishnoma beramiz
    // (sahifa tugagandan keyin ochilsa, bot allaqachon xabar bergan bo'ladi)
    const watched = useRef(null);
    const alerted = useRef(null);
    const sessionId = session?.id;
    const plannedMin = session?.plannedMin;
    useEffect(() => {
        if (!sessionId) return;
        if (!ready) {
            watched.current = sessionId;
        } else if (watched.current === sessionId && alerted.current !== sessionId) {
            alerted.current = sessionId;
            fireAlert(plannedMin);
        }
    }, [ready, sessionId, plannedMin]);

    // Telegramdan boshlangan yoki boshqa qurilmadagi seans ham ko'rinsin
    useEffect(() => {
        const onVisible = () => document.visibilityState === "visible" && load();
        document.addEventListener("visibilitychange", onVisible);
        return () => document.removeEventListener("visibilitychange", onVisible);
    }, [load]);

    const content = (
        <Flex vertical gap={10} style={{ width: 230 }}>
            {session ? (
                <Flex vertical align="center" gap={10}>
                    <Progress
                        type="circle"
                        size={96}
                        percent={100 - (left / (session.plannedMin * 60)) * 100}
                        format={() => clock}
                    />
                    <Flex gap={8}>
                        <Button type="primary" disabled={left > 0} loading={busy} onClick={finish}>Yakunlash</Button>
                        <Button disabled={busy} onClick={cancel}>Bekor qilish</Button>
                    </Flex>
                </Flex>
            ) : (
                <>
                    <Typography.Text type="secondary">Bitta ishga e'tibor qarating. Tugagach "Yakunlash"ni bosing.</Typography.Text>
                    <Segmented
                        block
                        value={minutes}
                        onChange={setMinutes}
                        options={[15, 25, 45, 60].map((m) => ({ value: m, label: `${m}` }))}
                    />
                    <Button type="primary" loading={busy} onClick={start}>{minutes} daqiqa boshlash</Button>
                </>
            )}
            {today && <Typography.Text type="secondary">Bugun: {today.count} ta, {today.minutes} daqiqa</Typography.Text>}
            {error && <Alert type="error" message={error} />}
        </Flex>
    );

    return (
        <Popover content={content} trigger="click" placement="bottomRight" title="Pomodoro">
            <CompactPill as="button" type="button" $clickable title="Pomodoro: diqqat taymeri" style={{ font: "inherit", textAlign: "left" }}>
                <PillIconBox $bg={tokens.colors.amberSoft}>
                    <Timer size={14} color={tokens.colors.amber} />
                </PillIconBox>
                <PillBody>
                    <PillValue>{ready ? "Yakunlash" : session ? clock : "Fokus"}</PillValue>
                    <PillLabel>{session ? "Pomodoro" : "Boshlash"}</PillLabel>
                </PillBody>
            </CompactPill>
        </Popover>
    );
}
