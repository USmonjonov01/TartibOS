import { useNavigate } from "react-router-dom";
import Dashboard from "../Dashboard";
import SabotCard from "../Intizom/SabotCard";
import PrayerBar from "./PrayerBar";

export default function DashboardPage() {
    const navigate = useNavigate();
    return (
        <>
            <div style={{ padding: "16px 16px 0" }}>
                <SabotCard onClick={() => navigate("/intizom")} />
            </div>
            <Dashboard />
            <PrayerBar />
        </>
    );
}
