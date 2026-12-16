import { useNavigate } from "react-router-dom";
import { Flame, Target } from "lucide-react";
import { tokens } from "../../theme/tokens";
import { StatPillRow, CompactPill, PillIconBox, PillBody, PillValue, PillLabel } from "./style";
import SabotPill from "../Sabot/SabotPill";
import PomodoroButton from "./PomodoroButton";
import GoalsPill from "./GoalsPill";

// Dashboard sarlavhasi yonidagi 3 ta qisqa ko'rsatkich: Sabot, Streak, Missiya.
// Maqsadlar (Level) alohida "Maqsadlarim" kartasida, Pomodoro va namoz esa
// "Navbatdagi ish" kartasida — shuning uchun bu yerda hech narsa kesilmaydi.
function GoalStatsRow({ streakDays, missionsCompleted = 0, missionsTotal = 0 }) {
    const navigate = useNavigate();

    const missionsTitle =
        missionsTotal === 0
            ? "Bugun uchun missiya yo'q"
            : `Bugungi missiyalar: ${missionsCompleted}/${missionsTotal} bajarildi`;

    return (
        <StatPillRow>
            <SabotPill />
            <PomodoroButton />
            <GoalsPill />

            <CompactPill title="TartibOS bilan — ro'yxatdan o'tgan kundan buyon izchil kunlar">
                <PillIconBox $bg={tokens.colors.amberSoft}>
                    <Flame size={14} color={tokens.colors.amber} />
                </PillIconBox>
                <PillBody>
                    <PillValue>{streakDays} kun</PillValue>
                    <PillLabel>Streak</PillLabel>
                </PillBody>
            </CompactPill>

            <CompactPill
                $clickable
                onClick={() => navigate("/missions")}
                title={missionsTitle}
            >
                <PillIconBox $bg={tokens.colors.amberSoft}>
                    <Target size={14} color={tokens.colors.amber} />
                </PillIconBox>
                <PillBody>
                    <PillValue>
                        {missionsCompleted}/{missionsTotal}
                    </PillValue>
                    <PillLabel>Missiya</PillLabel>
                </PillBody>
            </CompactPill>
        </StatPillRow>
    );
}

export default GoalStatsRow;