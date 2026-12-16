import { useEffect, useState } from "react";
import { App, Button, Card, Flex, Switch, Typography } from "antd";
import { api, errorText, sabotChanged, cardStyle } from "../Sabot/ui";

const PRAYERS = [["fajr", "Bomdod"], ["dhuhr", "Peshin"], ["asr", "Asr"], ["maghrib", "Shom"], ["isha", "Xufton"]];

const saved = (key) => localStorage.getItem(key) === "1";

// Foydalanuvchi o'zi yoqmaguncha o'chiq. Sabot faqat belgilaganda qo'shiladi.
export default function Worship() {
    const { message } = App.useApp();
    const [prayer, setPrayer] = useState(() => saved("countPrayer"));
    const [fast, setFast] = useState(() => saved("countFast"));
    const [state, setState] = useState(null);

    useEffect(() => {
        if (!prayer && !fast) return;
        api.get("/prayer/worship").then((r) => setState(r.data)).catch(() => {});
    }, [prayer, fast]);

    const toggle = (key, set) => (value) => {
        localStorage.setItem(key, value ? "1" : "0");
        set(value);
    };

    const mark = async (item) => {
        try {
            const { data } = await api.post("/prayer/worship", { item, done: !state.done.includes(item) });
            setState(data);
            sabotChanged();
        } catch (e) {
            message.error(errorText(e));
        }
    };

    const button = (item, label) => (
        <Button
            key={item}
            type={state?.done.includes(item) ? "primary" : "default"}
            disabled={!state?.open.includes(item)}
            onClick={() => mark(item)}
        >
            {label}
        </Button>
    );

    return (
        <Card title="Namoz va ro'za uchun sabot" style={cardStyle}>
            <Flex vertical gap={12}>
                <Flex justify="space-between">
                    Namozni hisoblaymizmi?
                    <Switch aria-label="Namoz" checked={prayer} onChange={toggle("countPrayer", setPrayer)} />
                </Flex>
                <Flex justify="space-between">
                    Ramazonda ro'zani hisoblaymizmi?
                    <Switch aria-label="Ro'za" checked={fast} onChange={toggle("countFast", setFast)} />
                </Flex>
                {prayer && <Flex gap={8} wrap>{PRAYERS.map(([k, n]) => button(k, `${n} +3`))}</Flex>}
                {fast && (state?.ramadan
                    ? button("fast", "Ro'za tutdim +15")
                    : <Typography.Text type="secondary">Ro'za belgisi Ramazonda ochiladi.</Typography.Text>)}
                {(prayer || fast) && (
                    <Typography.Text type="secondary">
                        Vaqti kirgach belgilanadi. Buning uchun quyida hududni tanlang. Belgilanmasa, sabot ayirilmaydi.
                    </Typography.Text>
                )}
            </Flex>
        </Card>
    );
}
