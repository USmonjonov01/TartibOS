import { useEffect, useState } from "react";
import { api } from "./ui";
import { routineApi, missionApi, goalApi } from "../../axios";

// Intizom darajasi (sabot). Odat, missiya yoki bosqich saqlangach (yoki "sabot"
// hodisasi kelgach) qayta o'qiladi. Bosh sahifa, Taraqqiyot va Profil shu hookni ishlatadi.
export default function useSabot() {
    const [data, setData] = useState(null);

    useEffect(() => {
        let active = true;
        const load = () =>
            api.get("/discipline")
                .then((r) => active && setData(r.data.discipline))
                .catch(() => {});
        load();
        const ids = [routineApi, missionApi, goalApi].map((i) => [
            i,
            i.interceptors.response.use((res) => {
                if (res.config.method !== "get") load();
                return res;
            }),
        ]);
        window.addEventListener("sabot", load);
        return () => {
            active = false;
            window.removeEventListener("sabot", load);
            ids.forEach(([i, id]) => i.interceptors.response.eject(id));
        };
    }, []);

    return data;
}
