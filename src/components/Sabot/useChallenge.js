import { useCallback, useEffect, useState } from "react";
import { api, sabotChanged } from "./ui";

// Bugungi QABUL QILINGAN (yoki bajarilgan) chellenj — Bosh sahifada missiya sifatida ko'rsatiladi.
// ?existing=1: faqat bor chellenj o'qiladi, Bosh sahifa AI orqali yangisini tuzdirmaydi.
export default function useChallenge() {
    const [challenge, setChallenge] = useState(null);

    useEffect(() => {
        let active = true;
        api.get("/challenges/today?existing=1")
            .then((r) => {
                const mine = r.data.challenges.find((c) => c.status === "accepted" || c.status === "completed");
                if (active) setChallenge(mine || null);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    const complete = useCallback(async () => {
        const { data } = await api.post(`/challenges/${challenge.id}/complete`);
        setChallenge(data.challenge);
        sabotChanged();
    }, [challenge]);

    return { challenge, complete };
}
