import { useEffect, useState } from "react";
import { Alert, Card, Select, Switch, Table, Typography } from "antd";
import { api, errorText, cardStyle } from "../Sabot/ui";

export default function Prayer() {
    const [settings, setSettings] = useState(null);
    const [regions, setRegions] = useState([]);
    const [ramadan, setRamadan] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([api.get("/prayer/settings"), api.get("/prayer/regions")])
            .then(([s, r]) => {
                setSettings(s.data.settings);
                setRegions(r.data.regions);
            })
            .catch((e) => setError(errorText(e)));
    }, []);

    const enabled = settings?.enabled;
    const region = settings?.region;

    useEffect(() => {
        if (!enabled || !region) return undefined;
        let active = true;
        api.get("/prayer/ramadan")
            .then((r) => active && setRamadan(r.data.ramadan))
            .catch((e) => active && setError(errorText(e)));
        return () => {
            active = false;
        };
    }, [enabled, region]);

    const save = async (next) => {
        setError("");
        try {
            const { data } = await api.put("/prayer/settings", next);
            setSettings(data.settings);
        } catch (e) {
            setError(errorText(e));
        }
    };

    return (
        <Card
            title="Namoz va Ramazon"
            style={cardStyle}
            extra={settings && <Switch aria-label="Yoqish" checked={enabled} onChange={(v) => save({ enabled: v })} />}
        >
            <Typography.Paragraph type="secondary">
                Yoqib, hududni tanlasangiz, keyingi namoz Bosh sahifadagi kartada ko'rinadi.
            </Typography.Paragraph>
            {enabled && (
                <Select
                    aria-label="Hudud"
                    placeholder="Hududni tanlang"
                    style={{ width: "100%", maxWidth: 280 }}
                    value={region || undefined}
                    onChange={(value) => save({ enabled: true, region: value })}
                    options={regions.map((r) => ({ value: r.key, label: r.name }))}
                />
            )}
            {enabled && region && ramadan && (
                <details style={{ marginTop: 12 }}>
                    <summary>Ramazon taqvimi{ramadan.official ? "" : " (taxminiy sana)"}</summary>
                    <Table
                        size="small"
                        pagination={false}
                        rowKey="date"
                        dataSource={ramadan.days}
                        columns={[["day", "Kun"], ["date", "Sana"], ["saharlik", "Saharlik"], ["iftorlik", "Iftorlik"]].map(
                            ([key, title]) => ({ dataIndex: key, title })
                        )}
                        scroll={{ x: true }}
                    />
                </details>
            )}
            {error && <Alert type="error" message={error} />}
        </Card>
    );
}
