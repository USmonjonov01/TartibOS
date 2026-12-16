import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import { Anchor } from "lucide-react";
import { tokens } from "../../theme/tokens";
import useSabot from "./useSabot";
import { CompactPill, PillIconBox, PillBody, PillValue, PillLabel } from "../Dashboard/style";

const Pill = styled(CompactPill)`
    position: relative;
    overflow: hidden;
`;

const Bar = styled.span`
    position: absolute;
    left: 0;
    bottom: 0;
    height: 3px;
    width: ${(p) => p.$pct}%;
    background: ${tokens.colors.amber};
    transition: width 0.3s ease;
`;

// Bosh sahifada intizom darajasi: daraja raqami + keyingi darajagacha ingichka chiziq
export default function SabotPill() {
    const navigate = useNavigate();
    const d = useSabot();
    // Yuklanguncha ham joyini egallab turadi — tugmalar qatori yuklangach sakramasin
    if (!d) {
        return (
            <Pill title="Intizom darajasi yuklanmoqda">
                <PillIconBox $bg={tokens.colors.amberSoft}>
                    <Anchor size={14} color={tokens.colors.amber} />
                </PillIconBox>
                <PillBody>
                    <PillValue>—</PillValue>
                    <PillLabel>Sabot</PillLabel>
                </PillBody>
            </Pill>
        );
    }
    const max = d.level >= d.maxLevel;
    const pct = max ? 100 : Math.floor((d.levelXp / d.levelNeed) * 100);

    return (
        <Pill
            $clickable
            onClick={() => navigate("/statistics")}
            title={`Intizom darajasi ${d.level} · ${d.rank}. ${max ? "Eng yuqori daraja" : `Keyingi darajagacha ${d.levelNeed - d.levelXp} sabot`}. Bugun +${d.today.earned}`}
        >
            <PillIconBox $bg={tokens.colors.amberSoft}>
                <Anchor size={14} color={tokens.colors.amber} />
            </PillIconBox>
            <PillBody>
                <PillValue>{d.level}-daraja</PillValue>
                <PillLabel>Sabot · +{d.today.earned}</PillLabel>
            </PillBody>
            <Bar $pct={pct} />
        </Pill>
    );
}
