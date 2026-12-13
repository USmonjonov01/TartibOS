import { Label, ChipRow, Chip, DateInput } from "./style";

const SLOTS = [
    ["morning", "Ertalab 5–9"],
    ["noon", "Kunduzi 9–13"],
    ["afternoon", "Tushdan keyin 13–17"],
    ["evening", "Kechqurun 17–21"],
    ["night", "Tunda 21–23"],
];
const HOURS = [1, 2, 3, 4];
const DAYS = [3, 4, 5, 6, 7];

function PlanFields({ plan, onChange }) {
    const set = (key, value) => onChange({ ...plan, [key]: value });
    const toggle = (slot) =>
        set(
            "freeTimes",
            plan.freeTimes.includes(slot) ? plan.freeTimes.filter((s) => s !== slot) : [...plan.freeTimes, slot]
        );

    const group = (label, options, active, onPick) => (
        <>
            <Label>{label}</Label>
            <ChipRow style={{ marginTop: 0 }}>
                {options.map(([value, text]) => (
                    <Chip key={value} type="button" aria-pressed={active(value)} $active={active(value)} onClick={() => onPick(value)}>
                        {text}
                    </Chip>
                ))}
            </ChipRow>
        </>
    );

    return (
        <>
            {group("Qaysi vaqtda bo'shsiz? (bir nechtasini tanlash mumkin)", SLOTS, (v) => plan.freeTimes.includes(v), toggle)}
            {group("Kuniga qancha vaqt?", HOURS.map((h) => [h, h === 4 ? "4+ soat" : `${h} soat`]), (v) => plan.dailyHours === v, (v) => set("dailyHours", v))}
            {group("Haftada necha kun?", DAYS.map((d) => [d, `${d} kun`]), (v) => plan.daysPerWeek === v, (v) => set("daysPerWeek", v))}
            <Label>Muddat (ixtiyoriy)</Label>
            <DateInput
                type="date"
                aria-label="Muddat"
                min={new Date().toLocaleDateString("en-CA")}
                value={plan.deadline}
                onChange={(e) => set("deadline", e.target.value)}
            />
        </>
    );
}

export default PlanFields;
