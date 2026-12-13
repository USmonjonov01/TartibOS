import { StrategyBox, StrategyTitle, StrategyText, StrategyList, Warning } from "./style";

const Block = ({ title, children }) => (
    <>
        <StrategyTitle>{title}</StrategyTitle>
        {children}
    </>
);

const Bullets = ({ items }) => (
    <StrategyList>
        {items.map((item, i) => (
            <li key={i}>{item}</li>
        ))}
    </StrategyList>
);

function StrategyView({ strategy }) {
    if (!strategy) return null;
    const { summary, warning, approach = [], phases = [], weeklyPlan = [], firstWeek = [], resources = [], risks = [] } = strategy;

    return (
        <StrategyBox>
            {warning && <Warning>{warning}</Warning>}
            <StrategyText>{summary}</StrategyText>
            {approach.length > 0 && <Block title="Yondashuv"><Bullets items={approach} /></Block>}
            {phases.length > 0 && (
                <Block title="Fazalar">
                    <Bullets
                        items={phases.map((p) => (
                            <>
                                <strong>{p.title}</strong> {p.weeks && `(${p.weeks})`}
                                <div>{p.focus}</div>
                                {p.milestone && <div>Natija: {p.milestone}</div>}
                            </>
                        ))}
                    />
                </Block>
            )}
            {weeklyPlan.length > 0 && (
                <Block title="Haftalik jadval">
                    <Bullets
                        items={weeklyPlan.map((d) => (
                            <>
                                <strong>{d.day}</strong> {d.time}: {d.activity}
                            </>
                        ))}
                    />
                </Block>
            )}
            {firstWeek.length > 0 && <Block title="Birinchi hafta"><Bullets items={firstWeek} /></Block>}
            {risks.length > 0 && (
                <Block title="Qayerda to'xtab qolish mumkin">
                    <Bullets items={risks.map((r) => `${r.risk} → ${r.solution}`)} />
                </Block>
            )}
            {resources.length > 0 && <Block title="Manbalar"><Bullets items={resources} /></Block>}
        </StrategyBox>
    );
}

export default StrategyView;
