import { useEffect, useState } from "react";
import { api, Box, errorText } from "./ui";

const NAMES = { fajr: "Bomdod", sunrise: "Quyosh", dhuhr: "Peshin", asr: "Asr", maghrib: "Shom", isha: "Xufton" };

export default function Prayer() {
    const [settings, setSettings] = useState(null);
    const [regions, setRegions] = useState([]);
    const [times, setTimes] = useState(null);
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
        Promise.all([api.get("/prayer/today"), api.get("/prayer/ramadan")])
            .then(([t, r]) => {
                if (!active) return;
                setTimes(t.data.today);
                setRamadan(r.data.ramadan);
            })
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
        <Box>
            <h3>Namoz va Ramazon</h3>
            {settings && (
                <>
                    <button type="button" onClick={() => save({ enabled: !enabled })}>{enabled ? "O'chirish" : "Yoqish"}</button>
                    {enabled && (
                        <select aria-label="Hudud" value={region || ""} onChange={(e) => save({ enabled: true, region: e.target.value })}>
                            <option value="" disabled>Hududni tanlang</option>
                            {regions.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
                        </select>
                    )}
                </>
            )}
            {enabled && region && times && (
                <>
                    {Object.entries(NAMES).map(([key, name]) => <p key={key}>{name}: <strong>{times[key]}</strong></p>)}
                    <p>Hisoblangan vaqtlar. Diniy idora taqvimi bilan solishtiring.</p>
                </>
            )}
            {enabled && region && ramadan && (
                <details>
                    <summary>Ramazon taqvimi{ramadan.official ? "" : " (taxminiy sana)"}</summary>
                    <table style={{ width: "100%", textAlign: "left" }}>
                        <thead><tr><th>Kun</th><th>Sana</th><th>Saharlik</th><th>Iftorlik</th></tr></thead>
                        <tbody>
                            {ramadan.days.map((d) => (
                                <tr key={d.date}><td>{d.day}</td><td>{d.date}</td><td>{d.saharlik}</td><td>{d.iftorlik}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </details>
            )}
            {error && <p role="alert">{error}</p>}
        </Box>
    );
}
