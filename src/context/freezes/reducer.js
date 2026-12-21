export const initialState = {
    freezes: [],
    loading: false,
    error: null,
};

export const freezeReducer = (state, action) => {
    switch (action.type) {
        case "FREEZE_LOADING":
            return { ...state, loading: true, error: null };

        case "FREEZE_SUCCESS":
            return { ...state, loading: false, freezes: action.payload };

        case "FREEZE_RESET":
            return initialState;

        case "FREEZE_ERROR":
            return { ...state, loading: false, error: action.payload };

        default:
            return state;
    }
};
