import { createContext, useCallback, useContext, useEffect, useReducer } from "react";
import { routineApi } from "../../axios";
import { useUser } from "../users";
import { freezeReducer, initialState } from "./reducer";

// Odatlarni muzlatish (ta'til rejimi). Muzlatishlar sana oralig'i sifatida backendda saqlanadi
// (/freezes); statistika, tarix va dashboard hisobi shu ro'yxat bo'yicha muzlagan kunlarni chiqarib tashlaydi.
const FreezeContext = createContext(null);

export const FreezeProvider = ({ children }) => {
    const [state, dispatch] = useReducer(freezeReducer, initialState);
    const { user } = useUser();

    const fetchFreezes = useCallback(async () => {
        if (!user) return [];
        dispatch({ type: "FREEZE_LOADING" });
        try {
            const { data } = await routineApi.get("/freezes");
            const freezes = data.freezes || [];
            dispatch({ type: "FREEZE_SUCCESS", payload: freezes });
            return freezes;
        } catch (err) {
            const message = err.response?.data?.message || err.message || "Muzlatishlarni olishda xatolik";
            dispatch({ type: "FREEZE_ERROR", payload: message });
            throw err;
        }
    }, [user]);

    // User almashganda oldingi foydalanuvchi muzlatishlari ko'rinib qolmasin; yangisi uchun darhol yuklaymiz —
    // statistika/dashboard hisobi muzlatishlarsiz noto'g'ri chiqmasligi uchun.
    useEffect(() => {
        dispatch({ type: "FREEZE_RESET" });
        if (user?.id) fetchFreezes().catch(() => {});
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const createFreeze = async (payload) => {
        if (!user) throw new Error("Avval tizimga kiring");
        const { data } = await routineApi.post("/freezes", payload);
        const freeze = data.freeze;
        dispatch({ type: "FREEZE_SUCCESS", payload: [...state.freezes, freeze] });
        return freeze;
    };

    // Muddatni o'zgartirish: { endDate: "YYYY-MM-DD" | null (muddatsiz), reason, notifyDaysBefore }
    const updateFreeze = async (id, payload) => {
        if (!user) throw new Error("Avval tizimga kiring");
        const { data } = await routineApi.patch(`/freezes/${id}`, payload);
        dispatch({ type: "FREEZE_SUCCESS", payload: state.freezes.map((f) => (f.id === id ? data.freeze : f)) });
        return data.freeze;
    };

    // Odatni darhol qaytarish (o'tgan kunlar o'zgarmaydi)
    const endFreeze = async (id) => {
        if (!user) throw new Error("Avval tizimga kiring");
        const { data } = await routineApi.post(`/freezes/${id}/end`);
        dispatch({
            type: "FREEZE_SUCCESS",
            payload: data.removed ? state.freezes.filter((f) => f.id !== id) : state.freezes.map((f) => (f.id === id ? data.freeze : f)),
        });
        return data;
    };

    return (
        <FreezeContext.Provider value={{ ...state, fetchFreezes, createFreeze, updateFreeze, endFreeze }}>
            {children}
        </FreezeContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components -- context + hook birga joylashgan, bu keng tarqalgan pattern
export const useFreezes = () => {
    const ctx = useContext(FreezeContext);
    if (!ctx) {
        throw new Error("useFreezes faqat FreezeProvider ichida ishlatilishi kerak");
    }
    return ctx;
};
