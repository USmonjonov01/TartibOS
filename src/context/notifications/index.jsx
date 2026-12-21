import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { App } from "antd";
import { useUser } from "../users";
import { useRoutine } from "../routine";
import { useFreezes } from "../freezes";
import { useWeeks } from "../weaks";
import { missionApi } from "../../axios";
import { filterByOwner } from "../../utils/ownership";
import { dedupeRoutines, getTodayHabits, habitKey } from "../../utils/routine";
import { getDateStr, getDayKey, getISOWeekId } from "../../utils/date";
import { getWeekAvgPct } from "../../utils/stats";
import { frozenKeysOn, daysUntilEnd, getFreezeStatus } from "../../utils/freeze";
import { loadSeenKeys, saveSeenKeys, loadHistory, saveHistory } from "../../utils/notificationStore";

const NotificationsContext = createContext(null);

// Missiyalar fon rejimida shuncha millisekundda bir marta qayta tekshiriladi.
const POLL_MS = 45_000;

const TYPE_META = {
    challenge: { antType: "info", title: "🎯 Bugungi chellenj" },
    "mission-due": { antType: "info", title: "⏰ Missiya vaqti keldi" },
    "mission-completed": { antType: "success", title: "✅ Missiya bajarildi" },
    "habit-missed": { antType: "warning", title: "⌛ Odat muddati o'tdi" },
    "freeze-ending": { antType: "info", title: "❄️ Muzlatish tugayapti" },
    "level-up-day": { antType: "success", title: "🏆 Level Up!" },
    "level-up-week": { antType: "success", title: "🏆 Level Up!" },
    "level-up-goal": { antType: "success", title: "🏔️ Level Up!" },
};

// NotificationsProvider — ilovadagi "voqea"larga asoslangan bildirishnomalar:
//   1) Missiya uchun belgilangan vaqt keldi
//   2) Missiya bajarildi
//   3) Odat (habit) uchun belgilangan vaqt o'tib ketdi, hali bajarilmagan
//   4) Yangi rekord — bugungi natija kechagidan, yoki bu haftaniki o'tgan
//      haftadan yaxshi bo'lsa — "Level Up!"
//
// (1)-(3) fon rejimidagi tekshiruv (poll + har bir ma'lumot yangilanganda)
// orqali aniqlanadi, chunki bular vaqtga bog'liq. (4) esa routines/weeks
// state o'zgarganda deyarli zudlik bilan (event-driven) tekshiriladi — bu
// state RoutineProvider/WeeksProvider orqali butun ilova bo'ylab umumiy.
// (2) esa aniq ma'lum bir foydalanuvchi harakati bo'lgani uchun komponentlar
// (Dashboard, Missions) uni to'g'ridan-to'g'ri notifyMissionCompleted orqali chaqiradi.
export const NotificationsProvider = ({ children }) => {
    const { notification } = App.useApp();
    const { user } = useUser();
    const { routines, fetchRoutines } = useRoutine();
    const { freezes } = useFreezes();
    const { weeks, fetchWeeks } = useWeeks();

    const [missions, setMissions] = useState([]);
    const [history, setHistory] = useState([]);

    const seenRef = useRef(loadSeenKeys());

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- foydalanuvchi almashganda saqlangan tarixni yuklaymiz, standart pattern
        setHistory(user ? loadHistory(user.id) : []);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const pushNotification = useCallback(
        (type, { description, dedupeKey } = {}) => {
            if (dedupeKey) {
                if (seenRef.current.has(dedupeKey)) return;
                seenRef.current.add(dedupeKey);
                saveSeenKeys(seenRef.current);
            }

            const meta = TYPE_META[type] || { antType: "info", title: "Bildirishnoma" };
            const entry = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                type,
                title: meta.title,
                description: description || "",
                time: new Date().toISOString(),
                read: false,
            };

            notification[meta.antType]({
                message: meta.title,
                description,
                placement: "topRight",
                duration: type.startsWith("level-up") ? 6 : 4.5,
            });

            setHistory((prev) => {
                const next = [entry, ...prev].slice(0, 30);
                if (user) saveHistory(user.id, next);
                return next;
            });
        },
        [notification, user]
    );

    // Ilovada umumiy MissionsContext yo'q (Dashboard/Missions/Statistics har
    // biri o'zicha mustaqil yuklaydi) — shu naqshga mos holda bu yerda ham
    // fon rejimida, jim (toast'siz) o'z nusxasini yuklaymiz.
    const fetchMissionsQuiet = useCallback(async () => {
        if (!user) return;
        try {
            const { data } = await missionApi.get("/missions", { meta: { silent: true } });
            const rawMissions = data?.missions || data || [];
            setMissions(filterByOwner(rawMissions, user.id).filter((m) => !m.__container));
        } catch {
            // tarmoq xatosi MessagesProvider orqali allaqachon ko'rsatiladi
        }
    }, [user]);

    const runTimeChecks = useCallback(() => {
        if (!user) return;
        const now = new Date();
        const currentHHMM = now.toTimeString().slice(0, 5);
        const todayDateStr = getDateStr(now);
        const todayKey = getDayKey(now);
        const currentWeekId = getISOWeekId(now);

        missions
            .filter((m) => !m.cancelled && m.date === todayDateStr && !m.completed && m.start)
            .forEach((mission) => {
                if (currentHHMM < mission.start) return;
                pushNotification("mission-due", {
                    description: `"${mission.title}" — rejalashtirilgan vaqt keldi (${mission.start}).`,
                    dedupeKey: `mission-due:${user.id}:${mission.id}:${todayDateStr}`,
                });
            });

        const currentWeek = weeks.find((w) => w.weekId === currentWeekId);
        const completedToday = new Set(currentWeek?.completions?.[todayKey] || []);

        // Muzlagan (ta'tildagi) odatlar uchun "muddati o'tdi" bildirishnomasi chiqmaydi
        getTodayHabits(routines, now, freezes).forEach((habit) => {
            if (!habit.end || currentHHMM <= habit.end) return;
            // Tungi odat (masalan Uyqu 22:00–06:00): tugash vaqti ertangi kunga tushadi,
            // shuning uchun bugun kunduzi "muddati o'tdi" deyish noto'g'ri.
            if (habit.start && habit.end <= habit.start) return;
            // Odat bugun, o'z vaqti allaqachon o'tib bo'lgach yaratilgan bo'lsa (masalan AI
            // ertalabki odatni tushdan keyin tuzgan) — foydalanuvchi uni o'tkazib yubora olmagan.
            if (habit.createdAt) {
                const created = new Date(habit.createdAt);
                if (getDateStr(created) === todayDateStr && created.toTimeString().slice(0, 5) > habit.end) return;
            }
            if (completedToday.has(habitKey(habit))) return;
            pushNotification("habit-missed", {
                description: `"${habit.title}" uchun belgilangan vaqt (${habit.end}) o'tib ketdi, hali bajarilmagan.`,
                dedupeKey: `habit-missed:${user.id}:${habitKey(habit)}:${todayDateStr}`,
            });
        });

        // Muzlatish tugashiga foydalanuvchi belgilagan kun qolganda (eng ko'pi 5) ogohlantiramiz.
        // Bugun yaratilgan muzlatish uchun chiqarmaymiz — foydalanuvchi buni hozirgina o'zi belgilagan.
        freezes.forEach((freeze) => {
            if (getFreezeStatus(freeze, todayDateStr) !== "active") return;
            const daysLeft = daysUntilEnd(freeze, todayDateStr);
            if (daysLeft === null || daysLeft > freeze.notifyDaysBefore) return;
            if (freeze.createdAt && getDateStr(new Date(freeze.createdAt)) === todayDateStr) return;
            pushNotification("freeze-ending", {
                description: `"${freeze.title}" muzlatish muddati ${
                    daysLeft === 0 ? "bugun tugaydi" : `${daysLeft} kundan keyin tugaydi`
                }. Keyin odat o'zi qaytadi — uzaytirish yoki o'chirish uchun Kun tartibim bo'limiga kiring.`,
                dedupeKey: `freeze-ending:${user.id}:${freeze.id}:${freeze.endDate}`,
            });
        });
    }, [user, missions, weeks, routines, freezes, pushNotification]);

    const runRecordChecks = useCallback(() => {
        if (!user) return;
        const now = new Date();
        const todayKey = getDayKey(now);
        const currentWeekId = getISOWeekId(now);
        const previousWeekId = getISOWeekId(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000));
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const yesterdayKey = getDayKey(yesterday);
        const yesterdayWeekId = getISOWeekId(yesterday);

        if (!dedupeRoutines(routines).length) return;
        // Muzlagan odatlar o'sha kunning maxrajiga kirmaydi (kechagi va bugungi kun alohida tekshiriladi)
        const countHabitsOn = (date) => {
            const frozen = frozenKeysOn(freezes, getDateStr(date));
            return dedupeRoutines(routines).filter((h) => !frozen.has(habitKey(h))).length;
        };
        const todayHabitsCount = countHabitsOn(now);
        const yesterdayHabitsCount = countHabitsOn(yesterday);

        const currentWeek = weeks.find((w) => w.weekId === currentWeekId);
        const yesterdayWeek = weeks.find((w) => w.weekId === yesterdayWeekId);
        const previousWeek = weeks.find((w) => w.weekId === previousWeekId);

        const todayExecutions = currentWeek?.executions?.[todayKey];
        const yesterdayExecutions = yesterdayWeek?.executions?.[yesterdayKey];

        if (todayExecutions !== undefined && yesterdayExecutions !== undefined && todayHabitsCount > 0 && yesterdayHabitsCount > 0) {
            const todayPct = Math.round((todayExecutions / todayHabitsCount) * 100);
            const yesterdayPct = Math.round((yesterdayExecutions / yesterdayHabitsCount) * 100);
            if (todayPct > yesterdayPct) {
                pushNotification("level-up-day", {
                    description: `Bugungi ijro ${todayPct}% — kechagi ${yesterdayPct}%dan yaxshi natija!`,
                    dedupeKey: `level-up-day:${user.id}:${getDateStr(now)}`,
                });
            }
        }

        const currentWeekPct = getWeekAvgPct(currentWeek, routines, freezes);
        const previousWeekPct = getWeekAvgPct(previousWeek, routines, freezes);
        if (currentWeekPct !== null && previousWeekPct !== null && currentWeekPct > previousWeekPct) {
            pushNotification("level-up-week", {
                description: `Bu hafta o'rtacha ijro ${currentWeekPct}% — o'tgan hafta ${previousWeekPct}%dan yaxshi!`,
                dedupeKey: `level-up-week:${user.id}:${currentWeekId}`,
            });
        }
    }, [user, routines, weeks, freezes, pushNotification]);

    // Foydalanuvchi almashganda oldingi foydalanuvchining missiyalari qolib ketmasin
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- foydalanuvchi almashganda holatni tozalash
        setMissions([]);
    }, [user?.id]);

    // Foydalanuvchi tizimga kirganda ma'lumotlarni tayyorlaymiz va muntazam yangilaymiz
    useEffect(() => {
        if (!user) return;
        fetchRoutines().catch(() => {});
        fetchWeeks().catch(() => {});
        // eslint-disable-next-line react-hooks/set-state-in-effect -- montaj vaqtida ma'lumot olish, standart pattern
        fetchMissionsQuiet();

        const interval = setInterval(fetchMissionsQuiet, POLL_MS);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    // routines/weeks/missions yangilanishi bilanoq tekshiruvni ishga tushiramiz —
    // shu sabab Level Up 45 soniya kutmasdan, deyarli zudlik bilan chiqadi.
    useEffect(() => {
        runTimeChecks();
        runRecordChecks();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [routines, weeks, missions, freezes]);

    const notifyMissionCompleted = useCallback(
        (mission) => {
            if (!user) return;
            pushNotification("mission-completed", {
                description: `"${mission.title}" muvaffaqiyatli bajarildi. Zo'r!`,
                dedupeKey: `mission-completed:${user.id}:${mission.id}:${getDateStr(new Date())}`,
            });
        },
        [pushNotification, user]
    );

    // Goal-asosidagi Level tizimi uchun — bosqich bajarilib, level oshganda
    // GoalProvider shuni chaqiradi. dedupeKey level raqamiga bog'langan,
    // shuning uchun bitta level uchun bildirishnoma faqat bir marta chiqadi.
    const notifyGoalLevelUp = useCallback(
        (newLevel, stageLabel) => {
            if (!user) return;
            pushNotification("level-up-goal", {
                description: stageLabel
                    ? `Level ${newLevel} — ${stageLabel}`
                    : `Siz endi Level ${newLevel} dasiz!`,
                dedupeKey: `level-up-goal:${user.id}:${newLevel}`,
            });
        },
        [pushNotification, user]
    );

    const notifyChallenge = useCallback(
        (challenge, date) => {
            if (!user) return;
            pushNotification("challenge", {
                description: `${challenge.title} (+${challenge.xp} sabot). Vazifalarim sahifasida qabul qiling.`,
                dedupeKey: `challenge:${user.id}:${date}`,
            });
        },
        [pushNotification, user]
    );

    const markAllRead = useCallback(() => {
        setHistory((prev) => {
            const next = prev.map((n) => ({ ...n, read: true }));
            if (user) saveHistory(user.id, next);
            return next;
        });
    }, [user]);

    const unreadCount = useMemo(() => history.filter((n) => !n.read).length, [history]);

    const value = useMemo(
        () => ({ history, unreadCount, markAllRead, notifyMissionCompleted, notifyGoalLevelUp, notifyChallenge }),
        [history, unreadCount, markAllRead, notifyMissionCompleted, notifyGoalLevelUp, notifyChallenge]
    );

    return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components -- context + hook birga joylashgan, bu keng tarqalgan pattern
export const useNotifications = () => {
    const ctx = useContext(NotificationsContext);
    if (!ctx) {
        throw new Error("useNotifications faqat NotificationsProvider ichida ishlatilishi kerak");
    }
    return ctx;
};