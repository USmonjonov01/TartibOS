import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Flag } from "lucide-react";
import { tokens } from "../../theme/tokens";
import { useGoals, getGoalLevel } from "../../context/goals";
import { CompactPill, PillIconBox, PillBody, PillValue, PillLabel } from "./style";

// Sarlavhadagi ixcham "Maqsadlar" ko'rsatkichi: faol maqsadlar soni va eng yuqori daraja
export default function GoalsPill() {
    const navigate = useNavigate();
    const { goals, fetchGoals } = useGoals();

    useEffect(() => {
        fetchGoals().catch(() => {});
    }, [fetchGoals]);

    const active = (goals || []).filter((g) => g.status !== "archived");
    const top = active.reduce((m, g) => Math.max(m, getGoalLevel(g) || 0), 0);
    const title = active.length
        ? active.map((g) => `LVL ${getGoalLevel(g)} · ${g.title}`).join("\n")
        : "Yo'l xaritasini boshlang";

    return (
        <CompactPill $clickable onClick={() => navigate("/roadmap")} title={title}>
            <PillIconBox $bg={tokens.colors.amberSoft}>
                <Flag size={14} color={tokens.colors.amber} />
            </PillIconBox>
            <PillBody>
                <PillValue>{active.length ? `${active.length} maqsad` : "Maqsad"}</PillValue>
                <PillLabel>{active.length ? `LVL ${top}` : "Qo'shish"}</PillLabel>
            </PillBody>
        </CompactPill>
    );
}
