import { useEffect, useState } from "react";
import { Alert, Button, Card, Checkbox, Flex, Input, Select, Typography } from "antd";
import { goalApi } from "../../axios";
import { useRoutine } from "../../context/routine";
import PlanFields from "./PlanFields";
import { DEFAULT_PLAN, planPayload } from "./plan";

const DAYS = [["mon", "Du"], ["tue", "Se"], ["wed", "Ch"], ["thu", "Pa"], ["fri", "Ju"], ["sat", "Sh"], ["sun", "Ya"]];
const daysOf = (r) => (r.days?.length ? r.days : DAYS.map(([key]) => key));
const clash = (a, b) => a.start < b.end && b.start < a.end && daysOf(a).some((d) => daysOf(b).includes(d));

// AI faqat taklif qiladi: foydalanuvchi tahrirlab, tasdiqlamaguncha hech narsa saqlanmaydi
export default function RoutineSuggest({ goal, onDone }) {
    const { routines, fetchRoutines, createRoutine } = useRoutine();
    const [plan, setPlan] = useState(() => ({
        freeTimes: goal.freeTimes || [],
        dailyHours: goal.dailyHours || DEFAULT_PLAN.dailyHours,
        daysPerWeek: goal.daysPerWeek || DEFAULT_PLAN.daysPerWeek,
        deadline: goal.deadline || "",
    }));
    const [step, setStep] = useState("closed");
    const [rows, setRows] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchRoutines().catch(() => {});
    }, [fetchRoutines]);

    const existing = (routines || []).filter((r) => !r.retired && r.active !== false);
    const problem = (row) => {
        if (!row.title.trim()) return "Nomini yozing";
        if (!row.start || !row.end || row.start >= row.end) return "Tugash vaqti boshlanishdan keyin bo'lsin";
        if (!row.days.length) return "Kamida bitta kun tanlang";
        const other = existing.find((r) => clash(row, r)) || rows.find((r) => r.key !== row.key && r.checked && clash(row, r));
        return other ? `"${other.title}" (${other.start}–${other.end}) bilan to'qnashyapti` : null;
    };

    const selected = rows.filter((r) => r.checked);
    const invalid = selected.some(problem);
    const update = (key, patch) => setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));

    const suggest = async () => {
        setBusy(true);
        setError(null);
        try {
            const { freeTimes, dailyHours, daysPerWeek } = planPayload(plan);
            const { data } = await goalApi.post(
                `/goals/${goal.id}/routine/suggest`,
                { freeTimes, dailyHours, daysPerWeek },
                { meta: { label: "AI odat taklifi", silent: true } }
            );
            setRows(data.suggestions.map((s, i) => ({ ...s, key: i, checked: true })));
            setStep("review");
            if (!data.suggestions.length) setError("Bo'sh vaqtingizga sig'adigan yangi odat topilmadi.");
        } catch (err) {
            setError(err.response?.data?.message || "Taklif olib bo'lmadi. Qayta urinib ko'ring.");
        } finally {
            setBusy(false);
        }
    };

    const save = async () => {
        setBusy(true);
        setError(null);
        const created = [];
        try {
            for (const row of selected) {
                const routine = { ...row };
                delete routine.key;
                delete routine.checked;
                created.push(await createRoutine({ ...routine, title: routine.title.trim(), groupId: `goal:${goal.id}` }));
                setRows((prev) => prev.filter((r) => r.key !== row.key));
            }
            setStep("closed");
            onDone?.(created);
        } catch (err) {
            setError(err.response?.data?.message || "Saqlashda xatolik. Qolganlarini qayta qo'shib ko'ring.");
        } finally {
            setBusy(false);
        }
    };

    if (step === "closed") {
        return (
            <Button type="primary" block style={{ marginBottom: 16 }} onClick={() => setStep("ask")}>
                Strategiyaga mos odatlarni taklif qilish
            </Button>
        );
    }

    return (
        <Card title={`Odat takliflari: ${goal.title}`} style={{ marginBottom: 16, textAlign: "left" }}>
            {error && <Alert type="warning" message={error} style={{ marginBottom: 12 }} />}
            {step === "ask" ? (
                <>
                    <Typography.Paragraph type="secondary">Avval bo'sh vaqtingizni tasdiqlang.</Typography.Paragraph>
                    <PlanFields plan={plan} onChange={setPlan} />
                </>
            ) : (
                <>
                    <Typography.Paragraph type="secondary">
                        Hali hech narsa saqlanmadi. Nom, vaqt va kunlarni o'zgartiring, keraksizini belgidan chiqaring.
                    </Typography.Paragraph>
                    {rows.map((row) => (
                        <Card size="small" key={row.key} style={{ marginBottom: 8 }}>
                            <Flex gap={8} align="center">
                                <Checkbox checked={row.checked} onChange={(e) => update(row.key, { checked: e.target.checked })} />
                                <Input value={row.title} maxLength={40} onChange={(e) => update(row.key, { title: e.target.value })} />
                            </Flex>
                            <Flex gap={8} wrap style={{ marginTop: 8 }}>
                                {["start", "end"].map((field) => (
                                    <Input
                                        key={field}
                                        type="time"
                                        aria-label={field === "start" ? "Boshlanishi" : "Tugashi"}
                                        style={{ width: 130 }}
                                        value={row[field]}
                                        onChange={(e) => update(row.key, { [field]: e.target.value })}
                                    />
                                ))}
                                <Select
                                    mode="multiple"
                                    aria-label="Kunlar"
                                    style={{ flex: 1, minWidth: 200 }}
                                    value={row.days}
                                    onChange={(days) => update(row.key, { days })}
                                    options={DAYS.map(([value, label]) => ({ value, label }))}
                                />
                            </Flex>
                            {row.checked && problem(row) && <Typography.Text type="danger">{problem(row)}</Typography.Text>}
                        </Card>
                    ))}
                </>
            )}
            <Flex gap={8} justify="flex-end" wrap style={{ marginTop: 12 }}>
                <Button disabled={busy} onClick={() => setStep("closed")}>Bekor qilish</Button>
                {step === "review" && <Button disabled={busy} onClick={() => setStep("ask")}>Vaqtni o'zgartirish</Button>}
                <Button
                    type="primary"
                    loading={busy}
                    disabled={step === "review" && (!selected.length || invalid)}
                    onClick={step === "ask" ? suggest : save}
                >
                    {step === "ask" ? "Takliflarni olish" : `Kun tartibiga qo'shish (${selected.length})`}
                </Button>
            </Flex>
        </Card>
    );
}
