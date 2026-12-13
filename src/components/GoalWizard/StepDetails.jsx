import { StepMeta, StrategyList } from "./style";

function StepDetails({ step }) {
    return (
        <>
            {step.estimateDays && <StepMeta>Taxminan {step.estimateDays} kun</StepMeta>}
            {step.successCriteria && <StepMeta>Tayyor bo'ldi, agar: {step.successCriteria}</StepMeta>}
            {step.tasks?.length > 0 && (
                <StrategyList>
                    {step.tasks.map((task, i) => (
                        <li key={i}>{task}</li>
                    ))}
                </StrategyList>
            )}
        </>
    );
}

export default StepDetails;
