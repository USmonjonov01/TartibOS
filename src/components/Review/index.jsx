import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, RotateCcw, NotebookPen, CalendarDays, CalendarRange, Trash2, Sparkles } from "lucide-react";
import { useUser } from "../../context/users";
import { useRoutine } from "../../context/routine";
import { useFreezes } from "../../context/freezes";
import { useWeeks } from "../../context/weaks";
import { dailyReviewApi, missionApi } from "../../axios";
import { dedupeRoutines } from "../../utils/routine";
import { getDateStr, getISOWeekId } from "../../utils/date";
import { getWeekAvgPct, getMissionStatsForWeek, getHabitRates } from "../../utils/stats";
import {
    Wrapper,
    Inner,
    HeaderRow,
    Eyebrow,
    Title,
    Subtitle,
    StatusText,
    ErrorBanner,
    ModeTabs,
    ModeTab,
    InfoBanner,
    InfoBannerLabel,
    InfoBannerDate,
    ScoreGrid,
    ScoreCard,
    ScoreCardLabel,
    ScoreCardSub,
    ScoreButtonsRow,
    ScoreButton,
    ScoreResultLabel,
    FieldStack,
    Field,
    FieldLabel,
    Textarea,
    AutoInsightBox,
    AutoInsightLabel,
    InsightList,
    InsightItem,
    InsightMarker,
    AiConclusionBox,
    AiConclusionHead,
    AiConclusionLabel,
    AiRefreshButton,
    AiConclusionText,
    AiConclusionEmpty,
    AiConclusionError,
    ActionsRow,
    SaveButton,
    ClearButton,
    HistorySection,
    HistorySectionTitle,
    HistoryGrid,
    HistoryCard,
    HistoryCardHead,
    HistoryCardTitle,
    HistoryCardCount,
    HistoryList,
    HistoryEmpty,
    HistoryEntry,
    HistoryEntryHead,
    HistoryEntryDate,
    HistoryEntryScores,
    HistoryScorePill,
    HistoryDeleteBtn,
    HistoryEntryText,
    HistoryEntryLabel,
    colors,
} from "./style";

const SCORE_LABELS = ["", "Juda past", "Past", "O'rtacha", "Yaxshi", "Cho'qqida"];
const SCORE_COLORS = ["", colors.danger, "#D98276", colors.amber, colors.success, colors.amberStrong];

const emptyDaily = { achievement: "", mistake: "", summary: "", nextFocus: "", discipline: 0, execution: 0 };
const emptyWeekly = { discipline: 0, execution: 0, missionRate: 0, habitConsistency: 0, reflection: "" };

const mondayOf = (date) => {
    const d = new Date(date);
    const day = d.getDay() || 7;
    if (day !== 1) d.setDate(d.getDate() - day + 1);
    d.setHours(0, 0, 0, 0);
    return d;
};

const ScoreField = ({ label, sublabel, value, onChange }) => (
    <ScoreCard>
        <ScoreCardLabel>{label}</ScoreCardLabel>
        <ScoreCardSub>{sublabel}</ScoreCardSub>
        <ScoreButtonsRow>
            {[1, 2, 3, 4, 5].map((n) => (
                <ScoreButton
                    key={n}
                    type="button"
                    $active={value === n}
                    $color={SCORE_COLORS[n]}
                    onClick={() => onChange(n)}
                >
                    {n}
                </ScoreButton>
            ))}
        </ScoreButtonsRow>
        {value > 0 && <ScoreResultLabel $color={SCORE_COLORS[value]}>{SCORE_LABELS[value]}</ScoreResultLabel>}
    </ScoreCard>
);

const ReviewField = ({ label, placeholder, value, onChange, rows }) => (
    <Field>
        <FieldLabel>{label}</FieldLabel>
        <Textarea placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} rows={rows} />
    </Field>
);

const Review = () => {
    const { user } = useUser();
    const { routines, fetchRoutines } = useRoutine();
    const { freezes } = useFreezes();
    const { weeks, fetchWeeks, generateWeeklyConclusion } = useWeeks();

    const [missions, setMissions] = useState([]);
    const fetchMissions = useCallback(async () => {
        if (!user) return;
        try {
            const { data } = await missionApi.get("/missions");
            const list = data.missions || data || [];
            setMissions(Array.isArray(list) ? list.filter((m) => !m.cancelled && !m.__container) : []);
        } catch {
            // Haftalik auto-tahlil ixtiyoriy — missiya ma'lumoti kelmasa ham review sahifasi ishlashda davom etadi
        }
    }, [user]);

    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(null);
    const [saveError, setSaveError] = useState(null);

    const fetchReviews = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        setLoadError(null);
        try {
            const { data } = await dailyReviewApi.get("/reviews");
            const list = data.reviews || data || [];
            setReviews(Array.isArray(list) ? list : []);
        } catch (err) {
            setLoadError(
                err.response?.data?.message || err.message || "Review tarixini olishda xatolik"
            );
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (!user) return;
        fetchRoutines();
        fetchWeeks();
        // eslint-disable-next-line react-hooks/set-state-in-effect -- montaj vaqtida ma'lumot olish, standart pattern
        fetchMissions();
        fetchReviews();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const [mode, setMode] = useState("daily");
    const [saved, setSaved] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [daily, setDaily] = useState(emptyDaily);
    const [weekly, setWeekly] = useState(emptyWeekly);

    const now = useMemo(() => new Date(), []);
    const todayStr = useMemo(() => getDateStr(now), [now]);
    const currentWeekId = useMemo(() => getISOWeekId(now), [now]);
    const previousWeekId = useMemo(
        () => getISOWeekId(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)),
        [now]
    );

    // Backend "mode + date" (kunlik) yoki "mode + weekId" (haftalik) bo'yicha
    // upsert qiladi — bitta kun/hafta uchun bazada har doim bittagina yozuv
    // bo'ladi, shuning uchun oddiy find yetarli.
    const todayEntry = useMemo(
        () => reviews.find((r) => r.mode === "daily" && r.date === todayStr),
        [reviews, todayStr]
    );
    const weekEntry = useMemo(
        () => reviews.find((r) => r.mode === "weekly" && r.weekId === currentWeekId),
        [reviews, currentWeekId]
    );

    // Serverdan kelgan yozuvni forma holatiga sinxronlaymiz — faqat entry ID
    // o'zgarganda (birinchi yuklanganda yoki save qilingandan keyin). Bu Dashboard
    // sahifasidagi serverHabitIds/syncedServerIds bilan bir xil pattern: effect
    // ichida emas, render vaqtida taqqoslab moslashtiriladi, shunda foydalanuvchi
    // hozir yozayotgan matn har render'da qayta yozib qo'yilmaydi.
    const dailyEntryId = todayEntry?.id ?? null;
    const [syncedDailyId, setSyncedDailyId] = useState(dailyEntryId);
    if (dailyEntryId !== syncedDailyId) {
        setSyncedDailyId(dailyEntryId);
        setDaily(
            todayEntry
                ? {
                      achievement: todayEntry.achievement || "",
                      mistake: todayEntry.mistake || "",
                      summary: todayEntry.summary || "",
                      nextFocus: todayEntry.nextFocus || "",
                      discipline: todayEntry.discipline || 0,
                      execution: todayEntry.execution || 0,
                  }
                : emptyDaily
        );
    }

    const weeklyEntryId = weekEntry?.id ?? null;
    const [syncedWeeklyId, setSyncedWeeklyId] = useState(weeklyEntryId);
    if (weeklyEntryId !== syncedWeeklyId) {
        setSyncedWeeklyId(weeklyEntryId);
        setWeekly(
            weekEntry
                ? {
                      discipline: weekEntry.discipline || 0,
                      execution: weekEntry.execution || 0,
                      missionRate: weekEntry.missionRate || 0,
                      habitConsistency: weekEntry.habitConsistency || 0,
                      reflection: weekEntry.reflection || "",
                  }
                : emptyWeekly
        );
    }

    const todayLabel = useMemo(
        () => now.toLocaleDateString("uz-UZ", { weekday: "long", day: "numeric", month: "long" }),
        [now]
    );
    const weekStartLabel = useMemo(
        () => mondayOf(now).toLocaleDateString("uz-UZ", { day: "numeric", month: "long" }),
        [now]
    );

    // Haftalik auto-tahlil — Statistics sahifasidagi kabi FAQAT haqiqiy
    // hisoblangan qiymatlardan, hech qanday statik/soxta matn yo'q.
    const totalHabitsCount = useMemo(() => dedupeRoutines(routines).length, [routines]);
    const currentWeek = useMemo(() => weeks.find((w) => w.weekId === currentWeekId), [weeks, currentWeekId]);
    const previousWeek = useMemo(() => weeks.find((w) => w.weekId === previousWeekId), [weeks, previousWeekId]);
    const currentPct = useMemo(() => getWeekAvgPct(currentWeek, routines, freezes), [currentWeek, routines, freezes]);
    const previousPct = useMemo(
        () => getWeekAvgPct(previousWeek, routines, freezes),
        [previousWeek, routines, freezes]
    );
    const missionCurrent = useMemo(() => getMissionStatsForWeek(missions, currentWeekId), [missions, currentWeekId]);
    const habitRates = useMemo(
        () => getHabitRates(routines, weeks, freezes).filter((h) => h.scheduled > 0),
        [routines, weeks, freezes]
    );
    const weakestHabit = habitRates.length ? habitRates[habitRates.length - 1] : null;

    const autoInsights = useMemo(() => {
        const list = [];
        if (currentPct !== null && previousPct !== null) {
            const delta = currentPct - previousPct;
            const direction = delta > 0 ? "oshdi" : delta < 0 ? "pasaydi" : "o'zgarmadi";
            list.push(
                <>
                    Bu hafta intizom ko'rsatkichi o'tgan haftaga nisbatan{" "}
                    <strong>
                        {delta > 0 ? "+" : ""}
                        {delta}%
                    </strong>{" "}
                    {direction}.
                </>
            );
        } else if (currentPct !== null) {
            list.push(
                <>
                    Bu hafta o'rtacha ijro <strong>{currentPct}%</strong>.
                </>
            );
        }

        if (weakestHabit && weakestHabit.rate !== null && weakestHabit.rate < 70) {
            list.push(
                <>
                    <strong>{weakestHabit.title}</strong> odati faqat {weakestHabit.completed}/
                    {weakestHabit.scheduled} kun bajarildi — diqqat talab qiladi.
                </>
            );
        }

        if (missionCurrent.total > 0) {
            list.push(
                <>
                    <strong>
                        {missionCurrent.completed}/{missionCurrent.total}
                    </strong>{" "}
                    missiya ({missionCurrent.rate}%) shu hafta yakunlandi.
                </>
            );
        }

        return list;
    }, [currentPct, previousPct, weakestHabit, missionCurrent]);

    // AI haftalik xulosasi — currentWeek.conclusion'da saqlanadi (server
    // buni har Dushanba boshida avtomatik ham to'ldiradi). Bu yerdagi
    // tugma foydalanuvchiga istalgan vaqt qayta so'rash/yaratish imkonini
    // beradi (masalan hafta o'rtasida taraqqiyotni ko'rish uchun).
    const [aiLoading, setAiLoading] = useState(false);
    const [aiError, setAiError] = useState(null);

    const handleGenerateAiConclusion = async () => {
        setAiLoading(true);
        setAiError(null);
        try {
            await generateWeeklyConclusion(currentWeekId);
        } catch (err) {
            setAiError(
                err.response?.status === 404
                    ? "Bu hafta uchun hali odat/missiya ma'lumoti yo'q — avval Dashboard'da bugungi holatingizni belgilang."
                    : err.response?.data?.message || err.message || "AI xulosa yaratishda xatolik"
            );
        } finally {
            setAiLoading(false);
        }
    };

    const saveReview = async () => {
        if (!user) return;
        setSubmitting(true);
        setSaveError(null);
        try {
            // Backend "mode + date" (kunlik) / "mode + weekId" (haftalik) bo'yicha
            // o'zi upsert qiladi (mavjud bo'lsa yangilaydi, bo'lmasa yaratadi) —
            // shu sabab frontend to'g'ridan-to'g'ri o'z maydon nomlarini yuboradi,
            // qo'shimcha pack/unpack shart emas.
            const payload =
                mode === "daily"
                    ? {
                          mode: "daily",
                          date: todayStr,
                          achievement: daily.achievement || null,
                          mistake: daily.mistake || null,
                          summary: daily.summary || null,
                          nextFocus: daily.nextFocus || null,
                          discipline: daily.discipline || 0,
                          execution: daily.execution || 0,
                      }
                    : {
                          mode: "weekly",
                          date: todayStr,
                          weekId: currentWeekId,
                          discipline: weekly.discipline || 0,
                          execution: weekly.execution || 0,
                          missionRate: weekly.missionRate || 0,
                          habitConsistency: weekly.habitConsistency || 0,
                          reflection: weekly.reflection || null,
                      };

            const { data } = await dailyReviewApi.post("/reviews", payload);
            const saved = data.review || data;
            setReviews((prev) => {
                const idx = prev.findIndex((r) => r.id === saved.id);
                if (idx >= 0) {
                    const next = [...prev];
                    next[idx] = saved;
                    return next;
                }
                return [...prev, saved];
            });

            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (err) {
            setSaveError(err.response?.data?.message || err.message || "Reviewni saqlashda xatolik");
        } finally {
            setSubmitting(false);
        }
    };

    const clearCurrent = () => {
        if (mode === "daily") setDaily(emptyDaily);
        else setWeekly(emptyWeekly);
    };

    // Review tarixidan bitta yozuvni o'chirish. Ortiqcha bosishning oldini
    // olish uchun o'chirilayotgan ID saqlanadi; muvaffaqiyatli o'chirilgach
    // ro'yxatdan mahalliy ravishda (qayta so'rovsiz) olib tashlanadi.
    const [deletingId, setDeletingId] = useState(null);
    const deleteReviewEntry = async (id) => {
        if (deletingId) return;
        if (!window.confirm("Bu review yozuvini butunlay o'chirmoqchimisiz?")) return;
        setDeletingId(id);
        try {
            await dailyReviewApi.delete(`/reviews/${id}`);
            setReviews((prev) => prev.filter((r) => r.id !== id));
        } catch (err) {
            setSaveError(err.response?.data?.message || err.message || "Reviewni o'chirishda xatolik");
        } finally {
            setDeletingId(null);
        }
    };

    const switchMode = (m) => {
        setMode(m);
        setSaved(false);
        setSaveError(null);
    };

    const anyError = loadError || saveError;
    const initialLoading = loading && reviews.length === 0;

    // Pastdagi ikkita tarix bloki uchun — kunlik va haftalik review'lar alohida,
    // eng so'nggisi tepada.
    const dailyReviews = useMemo(
        () => reviews.filter((r) => r.mode === "daily").sort((a, b) => (b.date || "").localeCompare(a.date || "")),
        [reviews]
    );
    const weeklyReviews = useMemo(
        () => reviews.filter((r) => r.mode === "weekly").sort((a, b) => (b.weekId || "").localeCompare(a.weekId || "")),
        [reviews]
    );

    const formatEntryDate = (dateStr) => {
        if (!dateStr) return "—";
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString("uz-UZ", { day: "numeric", month: "long" });
    };

    return (
        <Wrapper>
            <Inner>
                <HeaderRow>
                    <Eyebrow>
                        <NotebookPen size={12} /> Kundalik jurnal
                    </Eyebrow>
                    <Title>Review</Title>
                    <Subtitle>Refleksiya va tahlil — kunning yoki haftaning yakuni bilan yuzlashing.</Subtitle>
                </HeaderRow>

                {anyError && <ErrorBanner>Xatolik yuz berdi: {anyError}</ErrorBanner>}

                <ModeTabs>
                    <ModeTab type="button" $active={mode === "daily"} onClick={() => switchMode("daily")}>
                        Kunlik review
                    </ModeTab>
                    <ModeTab type="button" $active={mode === "weekly"} onClick={() => switchMode("weekly")}>
                        Haftalik review
                    </ModeTab>
                </ModeTabs>

                {initialLoading ? (
                    <StatusText>YUKLANMOQDA...</StatusText>
                ) : mode === "daily" ? (
                    <>
                        <InfoBanner>
                            <InfoBannerLabel>Bugungi review</InfoBannerLabel>
                            <InfoBannerDate>{todayLabel}</InfoBannerDate>
                        </InfoBanner>

                        <ScoreGrid>
                            <ScoreField
                                label="Bugungi intizom"
                                sublabel="Rejaga qanchalik amal qildingiz?"
                                value={daily.discipline}
                                onChange={(v) => setDaily((d) => ({ ...d, discipline: v }))}
                            />
                            <ScoreField
                                label="Bugungi ijro"
                                sublabel="Ishlarni qanchalik bajardingiz?"
                                value={daily.execution}
                                onChange={(v) => setDaily((d) => ({ ...d, execution: v }))}
                            />
                        </ScoreGrid>

                        <FieldStack>
                            <ReviewField
                                label="Bugungi eng katta yutuq"
                                placeholder="Bugun nimaga eng ko'p iftixor qildingiz?"
                                value={daily.achievement}
                                onChange={(v) => setDaily((d) => ({ ...d, achievement: v }))}
                                rows={2}
                            />
                            <ReviewField
                                label="Bugungi eng katta xato"
                                placeholder="Nimada yaxshilanishingiz kerak edi?"
                                value={daily.mistake}
                                onChange={(v) => setDaily((d) => ({ ...d, mistake: v }))}
                                rows={2}
                            />
                            <ReviewField
                                label="Bugungi xulosa"
                                placeholder="Bugun nima o'rgandingiz?"
                                value={daily.summary}
                                onChange={(v) => setDaily((d) => ({ ...d, summary: v }))}
                                rows={3}
                            />
                            <ReviewField
                                label="Ertangi asosiy fokus"
                                placeholder="Ertaga birinchi navbatda nima qilasiz?"
                                value={daily.nextFocus}
                                onChange={(v) => setDaily((d) => ({ ...d, nextFocus: v }))}
                                rows={2}
                            />
                        </FieldStack>
                    </>
                ) : (
                    <>
                        <InfoBanner>
                            <InfoBannerLabel>Haftalik review</InfoBannerLabel>
                            <InfoBannerDate>{weekStartLabel}dan boshlab</InfoBannerDate>
                        </InfoBanner>

                        <ScoreGrid>
                            <ScoreField
                                label="Haftalik intizom"
                                sublabel="Umumiy intizom darajasi"
                                value={weekly.discipline}
                                onChange={(v) => setWeekly((w) => ({ ...w, discipline: v }))}
                            />
                            <ScoreField
                                label="Haftalik ijro"
                                sublabel="Vazifalar ijrosi"
                                value={weekly.execution}
                                onChange={(v) => setWeekly((w) => ({ ...w, execution: v }))}
                            />
                            <ScoreField
                                label="Missiya bajarish"
                                sublabel="Missiyalar foizi"
                                value={weekly.missionRate}
                                onChange={(v) => setWeekly((w) => ({ ...w, missionRate: v }))}
                            />
                            <ScoreField
                                label="Odat izchilligi"
                                sublabel="Odatlar muntazamligi"
                                value={weekly.habitConsistency}
                                onChange={(v) => setWeekly((w) => ({ ...w, habitConsistency: v }))}
                            />
                        </ScoreGrid>

                        <AutoInsightBox>
                            <AutoInsightLabel>Avtomatik tahlil</AutoInsightLabel>
                            {autoInsights.length === 0 ? (
                                <InsightItem>Hali yetarli ma'lumot yo'q — Dashboard'da odatlaringizni belgilang.</InsightItem>
                            ) : (
                                <InsightList>
                                    {autoInsights.map((text, i) => (
                                        <InsightItem key={i}>
                                            <InsightMarker>{String(i + 1).padStart(2, "0")}</InsightMarker>
                                            <div>{text}</div>
                                        </InsightItem>
                                    ))}
                                </InsightList>
                            )}
                        </AutoInsightBox>

                        <AiConclusionBox>
                            <AiConclusionHead>
                                <AiConclusionLabel>
                                    <Sparkles size={13} /> AI haftalik xulosa
                                </AiConclusionLabel>
                                <AiRefreshButton type="button" onClick={handleGenerateAiConclusion} disabled={aiLoading}>
                                    {aiLoading ? (
                                        "Tahlil qilinmoqda..."
                                    ) : currentWeek?.conclusion ? (
                                        <>
                                            <RotateCcw size={11} /> Qayta yaratish
                                        </>
                                    ) : (
                                        <>
                                            <Sparkles size={11} /> Yaratish
                                        </>
                                    )}
                                </AiRefreshButton>
                            </AiConclusionHead>
                            {aiError && <AiConclusionError>{aiError}</AiConclusionError>}
                            {currentWeek?.conclusion ? (
                                <AiConclusionText>{currentWeek.conclusion}</AiConclusionText>
                            ) : (
                                <AiConclusionEmpty>
                                    Hali AI xulosa yo'q. "Yaratish" tugmasini bosing yoki hafta oxirigacha kuting —
                                    har Dushanba boshida AI shu haftaning statistikasini o'zi tahlil qilib, avtomatik
                                    xulosa yozadi.
                                </AiConclusionEmpty>
                            )}
                        </AiConclusionBox>

                        <FieldStack>
                            <ReviewField
                                label="Erkin haftalik mulohaza"
                                placeholder="Bu hafta haqida xohlaganingizni yozing..."
                                value={weekly.reflection}
                                onChange={(v) => setWeekly((w) => ({ ...w, reflection: v }))}
                                rows={5}
                            />
                        </FieldStack>
                    </>
                )}

                <ActionsRow>
                    <SaveButton type="button" $saved={saved} $disabled={submitting} onClick={saveReview} disabled={submitting}>
                        {saved ? (
                            <>
                                <CheckCircle2 size={16} /> Saqlandi!
                            </>
                        ) : submitting ? (
                            "Saqlanmoqda..."
                        ) : (
                            "Reviewni saqlash"
                        )}
                    </SaveButton>
                    <ClearButton type="button" onClick={clearCurrent}>
                        <RotateCcw size={14} /> Tozalash
                    </ClearButton>
                </ActionsRow>

                <HistorySection>
                    <HistorySectionTitle>Review tarixi</HistorySectionTitle>
                    <HistoryGrid>
                        <HistoryCard>
                            <HistoryCardHead>
                                <HistoryCardTitle>
                                    <CalendarRange size={14} /> Haftalik
                                </HistoryCardTitle>
                                <HistoryCardCount>{weeklyReviews.length}</HistoryCardCount>
                            </HistoryCardHead>
                            <HistoryList>
                                {weeklyReviews.length === 0 ? (
                                    <HistoryEmpty>Hali haftalik review saqlanmagan</HistoryEmpty>
                                ) : (
                                    weeklyReviews.map((r) => (
                                        <HistoryEntry key={r.id}>
                                            <HistoryEntryHead>
                                                <HistoryEntryDate>{r.weekId || "—"}</HistoryEntryDate>
                                                <HistoryEntryScores>
                                                    {r.discipline > 0 && (
                                                        <HistoryScorePill $bg={colors.amberSoft} $color={colors.amber}>
                                                            I {r.discipline}
                                                        </HistoryScorePill>
                                                    )}
                                                    {r.execution > 0 && (
                                                        <HistoryScorePill $bg={colors.successSoft} $color={colors.success}>
                                                            B {r.execution}
                                                        </HistoryScorePill>
                                                    )}
                                                    <HistoryDeleteBtn
                                                        type="button"
                                                        title="O'chirish"
                                                        disabled={deletingId === r.id}
                                                        onClick={() => deleteReviewEntry(r.id)}
                                                    >
                                                        <Trash2 size={13} />
                                                    </HistoryDeleteBtn>
                                                </HistoryEntryScores>
                                            </HistoryEntryHead>
                                            {r.reflection ? (
                                                <HistoryEntryText>{r.reflection}</HistoryEntryText>
                                            ) : (
                                                <HistoryEntryLabel>Matn yo'q</HistoryEntryLabel>
                                            )}
                                        </HistoryEntry>
                                    ))
                                )}
                            </HistoryList>
                        </HistoryCard>

                        <HistoryCard>
                            <HistoryCardHead>
                                <HistoryCardTitle>
                                    <CalendarDays size={14} /> Kunlik
                                </HistoryCardTitle>
                                <HistoryCardCount>{dailyReviews.length}</HistoryCardCount>
                            </HistoryCardHead>
                            <HistoryList>
                                {dailyReviews.length === 0 ? (
                                    <HistoryEmpty>Hali kunlik review saqlanmagan</HistoryEmpty>
                                ) : (
                                    dailyReviews.map((r) => (
                                        <HistoryEntry key={r.id}>
                                            <HistoryEntryHead>
                                                <HistoryEntryDate>{formatEntryDate(r.date)}</HistoryEntryDate>
                                                <HistoryEntryScores>
                                                    {r.discipline > 0 && (
                                                        <HistoryScorePill $bg={colors.amberSoft} $color={colors.amber}>
                                                            I {r.discipline}
                                                        </HistoryScorePill>
                                                    )}
                                                    {r.execution > 0 && (
                                                        <HistoryScorePill $bg={colors.successSoft} $color={colors.success}>
                                                            B {r.execution}
                                                        </HistoryScorePill>
                                                    )}
                                                    <HistoryDeleteBtn
                                                        type="button"
                                                        title="O'chirish"
                                                        disabled={deletingId === r.id}
                                                        onClick={() => deleteReviewEntry(r.id)}
                                                    >
                                                        <Trash2 size={13} />
                                                    </HistoryDeleteBtn>
                                                </HistoryEntryScores>
                                            </HistoryEntryHead>
                                            {r.achievement || r.summary ? (
                                                <HistoryEntryText>{r.achievement || r.summary}</HistoryEntryText>
                                            ) : (
                                                <HistoryEntryLabel>Matn yo'q</HistoryEntryLabel>
                                            )}
                                        </HistoryEntry>
                                    ))
                                )}
                            </HistoryList>
                        </HistoryCard>
                    </HistoryGrid>
                </HistorySection>
            </Inner>
        </Wrapper>
    );
};

export default Review;