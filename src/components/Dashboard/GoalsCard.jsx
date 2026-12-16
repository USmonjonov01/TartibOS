import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useGoals, getGoalLevel, getGoalStage } from "../../context/goals";
import {
    colors,
    SectionCard,
    SectionHeader,
    SectionTitle,
    SectionSubtitle,
    CountBadge,
    GoalRow,
    GoalLevel,
    GoalText,
    GoalTitle,
    GoalStage,
    GoalTrack,
} from "./style";

// Har bir faol maqsad — o'z qatorida: nomi to'liq, daraja va bosqichlar bo'yicha progress
export default function GoalsCard() {
    const navigate = useNavigate();
    const { goals, fetchGoals } = useGoals();

    useEffect(() => {
        fetchGoals().catch(() => {});
    }, [fetchGoals]);

    const active = (goals || [])
        .filter((g) => g.status !== "archived")
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    return (
        <SectionCard>
            <SectionHeader>
                <div>
                    <SectionTitle>Maqsadlarim</SectionTitle>
                    <SectionSubtitle>Yo'l xaritasi bo'yicha daraja</SectionSubtitle>
                </div>
                <CountBadge $bg={colors.accentLight} $color={colors.accent}>
                    {active.length}
                </CountBadge>
            </SectionHeader>
            {active.length === 0 ? (
                <GoalRow onClick={() => navigate("/roadmap")}>
                    <GoalText>
                        <GoalTitle>Yo'l xaritangizni boshlang</GoalTitle>
                        <GoalStage>Maqsad qo'shing, AI strategiya tuzib beradi</GoalStage>
                    </GoalText>
                </GoalRow>
            ) : (
                active.map((goal) => {
                    const steps = goal.steps || [];
                    const done = steps.filter((s) => s.completed).length;
                    const stage = getGoalStage(goal);
                    return (
                        <GoalRow key={goal.id} onClick={() => navigate("/roadmap")}>
                            <GoalLevel>
                                LVL
                                <strong>{getGoalLevel(goal)}</strong>
                            </GoalLevel>
                            <GoalText>
                                <GoalTitle>{goal.title}</GoalTitle>
                                <GoalStage>
                                    {stage ? `${stage} · ` : ""}
                                    {done}/{steps.length} bosqich
                                </GoalStage>
                                <GoalTrack $pct={steps.length ? Math.round((done / steps.length) * 100) : 0}>
                                    <span />
                                </GoalTrack>
                            </GoalText>
                        </GoalRow>
                    );
                })
            )}
        </SectionCard>
    );
}
