import { useEffect, useState } from "react";
import { api, Box, errorText, sabotChanged } from "./ui";

export default function Challenges() {
    const [list, setList] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(null);

    useEffect(() => {
        api.get("/challenges/today")
            .then((r) => setList(r.data.challenges))
            .catch((e) => setError(errorText(e)));
    }, []);

    const act = async (id, action) => {
        setBusy(id);
        setError("");
        try {
            const { data } = await api.post(`/challenges/${id}/${action}`);
            setList((prev) => prev.map((c) => (c.id === id ? data.challenge : c)));
            if (action === "complete") sabotChanged();
        } catch (e) {
            setError(errorText(e));
        } finally {
            setBusy(null);
        }
    };

    const button = (c, action, label) => (
        <button type="button" disabled={busy === c.id} onClick={() => act(c.id, action)}>{label}</button>
    );

    return (
        <Box>
            <h3>Bugungi chellenjlar</h3>
            {!list && !error && <p>AI tayyorlamoqda...</p>}
            {list?.map((c) => (
                <div key={c.id} style={{ marginBottom: 14 }}>
                    <strong>{c.title}</strong> (+{c.xp} sabot)
                    <p>{c.description}</p>
                    {c.status === "offered" && <>{button(c, "accept", "Qabul qilaman")}{button(c, "decline", "Bugun emas")}</>}
                    {c.status === "accepted" && <>{button(c, "complete", "Bajardim")}{button(c, "decline", "Voz kechaman")}</>}
                    {c.status === "declined" && button(c, "accept", "Baribir qabul qilaman")}
                    {c.status === "completed" && <p>✓ Bajarildi</p>}
                </div>
            ))}
            {error && <p role="alert">{error}</p>}
        </Box>
    );
}
