import styled from "styled-components";

export const Wrap = styled.div`
    display: flex;
    flex-direction: column;
    gap: 8px;

    button {
        width: 100%;
    }
`;

export const Hint = styled.p`
    max-width: 44ch;
    font-size: 14px;
    color: var(--mut);
`;
