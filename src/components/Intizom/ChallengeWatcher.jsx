import { useEffect } from "react";
import { useRoutine } from "../../context/routine";
import { useNotifications } from "../../context/notifications";
import { api } from "./ui";
import { activeTime, isDue, pickChallenge } from "./activeTime";

// Faol vaqt kelganda (ilova ochiq bo'lsa) kunlik chellenj bildirishnomasi
export default function ChallengeWatcher() {
    const { routines, loading } = useRoutine();
    const { notifyChallenge } = useNotifications();

    useEffect(() => {
        if (loading) return undefined;
        let done = false;
        const check = async () => {
            if (done || !isDue(activeTime(routines))) return;
            done = true;
            try {
                const { data } = await api.get("/challenges/today");
                const next = pickChallenge(data.challenges);
                if (next?.status === "offered") notifyChallenge(next, data.date);
            } catch {
                done = false;
            }
        };
        check();
        const id = setInterval(check, 60_000);
        return () => clearInterval(id);
    }, [routines, loading, notifyChallenge]);

    return null;
}
