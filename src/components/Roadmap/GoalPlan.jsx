import { useState } from "react";
import PlanFields from "../GoalWizard/PlanFields";
import { DEFAULT_PLAN, planPayload } from "../GoalWizard/plan";
import StrategyView from "../GoalWizard/StrategyView";
import StepDetails from "../GoalWizard/StepDetails";
import {
    StrategyBox,
    StrategyTitle,
    StrategyText,
    Actions,
    PrimaryButton,
    SecondaryButton,
    ErrorNote,
} from "../GoalWizard/style";

// Zinapoya ostida: hozirgi bosqich tafsiloti va maqsad strategiyasi
function GoalPlan({ goal, onCreate }) {
    const [editing, setEditing] = useState(false);
    const [plan, setPlan] = useState(() => ({
        freeTimes: goal.freeTimes || [],
        dailyHours: goal.dailyHours || DEFAULT_PLAN.dailyHours,
        daysPerWeek: goal.daysPerWeek || DEFAULT_PLAN.daysPerWeek,
        deadline: goal.deadline || "",
    }));
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const current = (goal.steps || []).find((s) => !s.completed);

    const create = async () => {
        setLoading(true);
        setError(null);
        try {
            await onCreate(goal.id, planPayload(plan));
            setEditing(false);
        } catch (err) {
            setError(err.response?.data?.message || "Strategiyani tuzib bo'lmadi. Qayta urinib ko'ring.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ marginTop: 16 }}>
            {current && (
                <StrategyBox>
                    <StrategyTitle style={{ marginTop: 0 }}>Hozirgi bosqich</StrategyTitle>
                    <StrategyText>{current.title}</StrategyText>
                    <StepDetails step={current} />
                </StrategyBox>
            )}

            <StrategyView strategy={goal.strategy} />

            {editing ? (
                <StrategyBox>
                    <PlanFields plan={plan} onChange={setPlan} />
                    {error && <ErrorNote>{error}</ErrorNote>}
                    <Actions>
                        <SecondaryButton type="button" disabled={loading} onClick={() => setEditing(false)}>
                            Bekor qilish
                        </SecondaryButton>
                        <PrimaryButton type="button" disabled={loading} onClick={create}>
                            {loading ? "Tuzilmoqda, 1 daqiqagacha..." : "Strategiyani tuzish"}
                        </PrimaryButton>
                    </Actions>
                </StrategyBox>
            ) : (
                <SecondaryButton type="button" onClick={() => setEditing(true)}>
                    {goal.strategy ? "Strategiyani yangilash" : "Bu maqsadga strategiya tuzish"}
                </SecondaryButton>
            )}
        </div>
    );
}

export default GoalPlan;
