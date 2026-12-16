import { useEffect, useState } from "react";
import { App, Button, Card, Empty, Flex, Skeleton, Tag, Typography } from "antd";
import { useRoutine } from "../../context/routine";
import { api, errorText, sabotChanged, cardStyle } from "../Sabot/ui";
import { activeTime, isDue, pickChallenge } from "../Sabot/activeTime";

const LEVELS = { 10: ["Oson", "green"], 20: ["O'rtacha", "gold"], 30: ["Qiyin", "red"] };

export default function Challenges() {
    const { message } = App.useApp();
    const { routines, loading, fetchRoutines } = useRoutine();
    const [list, setList] = useState(null);
    const [asked, setAsked] = useState(false);
    const [busy, setBusy] = useState(false);
    const due = !loading && isDue(activeTime(routines));

    useEffect(() => {
        fetchRoutines().catch(() => {});
    }, [fetchRoutines]);

    // Avval bor chellenj o'qiladi (AI chaqirilmaydi). Yo'q bo'lsa — faol vaqt kelganda
    // o'zi tuziladi, undan oldin esa foydalanuvchi "Chellenj olish"ni bosadi.
    useEffect(() => {
        if (loading) return;
        const generate = asked || due;
        api.get(`/challenges/today${generate ? "" : "?existing=1"}`)
            .then((r) => setList(r.data.challenges))
            .catch((e) => {
                setList([]);
                message.error(errorText(e));
            });
    }, [loading, due, asked, message]);

    const act = async (id, action, done) => {
        setBusy(true);
        try {
            const { data } = await api.post(`/challenges/${id}/${action}`);
            setList((prev) => prev.map((c) => (c.id === id ? data.challenge : c)));
            message.success(done);
            if (action === "complete") sabotChanged();
        } catch (e) {
            message.error(errorText(e));
        } finally {
            setBusy(false);
        }
    };

    const current = list && pickChallenge(list);
    const [label, color] = LEVELS[current?.xp] || [];

    let body;
    if (!list) {
        body = <Skeleton active />;
    } else if (!current && list.length === 0) {
        body = (
            <Empty description="Bugun uchun chellenj hali olinmagan">
                <Button type="primary" size="large" loading={asked} onClick={() => setAsked(true)}>
                    Chellenj olish
                </Button>
            </Empty>
        );
    } else if (!current) {
        const done = list.find((c) => c.status === "completed");
        body = (
            <Empty
                description={
                    done ? `Bugungi chellenj bajarildi: +${done.xp} sabot. Ertaga yangisi bo'ladi.` : "Bugunga chellenj qolmadi"
                }
            />
        );
    } else {
        const accepted = current.status === "accepted";
        body = (
            <>
                <Tag color={color}>{label}</Tag>
                <Tag>+{current.xp} sabot</Tag>
                <Typography.Title level={5}>{current.title}</Typography.Title>
                <Typography.Paragraph type="secondary">{current.description}</Typography.Paragraph>
                <Flex gap={8} wrap>
                    <Button
                        type="primary"
                        loading={busy}
                        onClick={() =>
                            accepted
                                ? act(current.id, "complete", "Bajarildi, sabot qo'shildi")
                                : act(current.id, "accept", "Qabul qilindi")
                        }
                    >
                        {accepted ? "Bajardim" : "Qabul qilaman"}
                    </Button>
                    <Button disabled={busy} onClick={() => act(current.id, "decline", "Bu chellenj o'tkazib yuborildi")}>
                        {accepted ? "Voz kechaman" : "Boshqasini ko'rsat"}
                    </Button>
                </Flex>
            </>
        );
    }

    return <Card title="Bugungi chellenj" style={cardStyle}>{body}</Card>;
}
