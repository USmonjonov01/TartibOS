import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { tokens } from "../../theme/tokens";

const { colors, font } = tokens;
const axis = { fontSize: 11, fontFamily: font.mono, fill: colors.textSubtle };

const Frame = ({ data, children, domain, unit }) => (
    <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid stroke={colors.hairline} strokeDasharray="3 4" vertical={false} />
            <XAxis dataKey="label" minTickGap={24} tick={axis} tickLine={false} axisLine={{ stroke: colors.hairline }} />
            <YAxis tick={axis} tickLine={false} axisLine={false} domain={domain} unit={unit} />
            <Tooltip
                contentStyle={{ background: colors.surface, border: `1px solid ${colors.hairline}`, borderRadius: 8, fontSize: 12 }}
            />
            <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
            {children}
        </LineChart>
    </ResponsiveContainer>
);

// Bu hafta va o'tgan hafta: kunlar bo'yicha ijro foizi. Kuzatilmagan kun uzilish bo'lib qoladi.
export const WeekLine = ({ data }) => (
    <Frame data={data} domain={[0, 100]} unit="%">
        <Line name="O'tgan hafta" dataKey="previous" stroke={colors.textSubtle} strokeDasharray="4 4" strokeWidth={2} dot={{ r: 3 }} />
        <Line name="Bu hafta" dataKey="current" stroke={colors.amber} strokeWidth={3} dot={{ r: 4 }} />
    </Frame>
);

// So'nggi 30 kun: topilgan sabot va jarima
export const SabotLine = ({ data }) => (
    <Frame data={data}>
        <Line name="Sabot" dataKey="plus" stroke={colors.amber} strokeWidth={3} dot={false} />
        <Line name="Jarima" dataKey="minus" stroke={colors.danger} strokeWidth={2} dot={false} />
    </Frame>
);
