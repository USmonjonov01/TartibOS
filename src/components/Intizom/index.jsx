import { tokens } from "../../theme/tokens";
import SabotCard from "./SabotCard";
import Challenges from "./Challenges";
import Pomodoro from "./Pomodoro";
import Prayer from "./Prayer";
import Worship from "./Worship";

export default function Intizom() {
    return (
        <div style={{ padding: "24px 16px", color: tokens.colors.textPrimary, maxWidth: 760, margin: "0 auto" }}>
            <h2 style={{ marginTop: 0 }}>Intizom</h2>
            <SabotCard />
            <Challenges />
            <Pomodoro />
            <Worship />
            <Prayer />
        </div>
    );
}
