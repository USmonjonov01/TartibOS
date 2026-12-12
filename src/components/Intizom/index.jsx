import SabotCard from "./SabotCard";
import Challenges from "./Challenges";
import Pomodoro from "./Pomodoro";
import Prayer from "./Prayer";

export default function Intizom() {
    return (
        <div style={{ padding: "24px 16px", maxWidth: 760, margin: "0 auto" }}>
            <SabotCard />
            <Challenges />
            <Pomodoro />
            <Prayer />
        </div>
    );
}
