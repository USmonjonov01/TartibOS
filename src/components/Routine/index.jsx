import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Edit2, Trash2, X, Clock, History, Snowflake, RotateCcw } from "lucide-react";
import { useRoutine } from "../../context/routine";
import { useFreezes } from "../../context/freezes";
import Loader from "../Loader";
import { dedupeRoutines, habitKey } from "../../utils/routine";
import { DAY_ORDER, DAY_LABELS_UZ, getDateStr } from "../../utils/date";
import {
    MAX_NOTIFY_DAYS,
    daysUntilEnd,
    formatFreezeDate,
    formatFreezeRange,
    getCurrentFreezeFor,
    getFreezeStatus,
} from "../../utils/freeze";
import {
    Wrapper,
    HeaderRow,
    Eyebrow,
    Title,
    Subtitle,
    AddButton,
    FilterRow,
    FilterChip,
    SummaryGrid,
    SummaryCard,
    SummaryLabel,
    SummaryValue,
    List,
    RoutineRow,
    RoutineIcon,
    RoutineBody,
    RoutineTitleRow,
    RoutineName,
    PriorityBadge,
    RoutineMetaRow,
    TimeTag,
    DaysRow,
    DayChip,
    VersionTag,
    RoutineActions,
    IconButton,
    EmptyState,
    EmptyIcon,
    EmptyTitle,
    EmptySub,
    ErrorBanner,
    ModalOverlay,
    ModalBox,
    ModalHeader,
    ModalTitle,
    CloseButton,
    ModalPad,
    FieldGrid,
    Field,
    FieldLabel,
    Input,
    Select,
    FieldError,
    DaysPickerRow,
    DayToggle,
    ModalActions,
    PrimaryButton,
    SecondaryButton,
    colors,
    MainList,
    FreezeButton,
    FreezeBadge,
    FreezeNote,
    CheckRow,
    HintText,
} from "./style";

// Kategoriyalar va ularga mos emoji — Figma dizayni bilan bir xil (design reference)
const CATEGORIES = ["Salomatlik", "Jismoniy", "Bilim", "Kasb", "Refleksiya", "Ijtimoiy", "Boshqa"];
const CATEGORY_ICONS = {
    Salomatlik: "💚",
    Jismoniy: "💪",
    Bilim: "📚",
    Kasb: "💼",
    Refleksiya: "🪞",
    Ijtimoiy: "👥",
    Boshqa: "✦",
};

// Missions va Dashboard bilan bir xil muhimlik shkalasi ("yuqori/o'rtacha/past")
const PRIORITY_LABELS = { yuqori: "Yuqori", ortacha: "O'rtacha", past: "Past" };
const PRIORITY_COLORS = {
    yuqori: { color: colors.danger, bg: colors.dangerLight },
    ortacha: { color: colors.warning, bg: colors.warningLight },
    past: { color: colors.success, bg: colors.successLight },
};

// "Muzlagan" filtri uchun maxsus qiymat (kategoriya nomi bilan to'qnashmasligi uchun)
const FROZEN_FILTER = "__frozen__";

const emptyForm = () => ({
    title: "",
    category: CATEGORIES[0],
    priority: "ortacha",
    start: "08:00",
    end: "09:00",
    days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
    dayPlans: { mon: "", tue: "", wed: "", thu: "", fri: "", sat: "", sun: "" },
});

const getDuration = (start, end) => {
    if (!start || !end) return "";
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    const mins = eh * 60 + em - (sh * 60 + sm);
    return mins > 0 ? `${mins} daq` : "";
};

const Routine = () => {
    const { routines, loading, error, fetchRoutines, createRoutine, updateRoutine, removeRoutine } =
        useRoutine();
    const { freezes, createFreeze, updateFreeze, endFreeze } = useFreezes();

    const [actionError, setActionError] = useState(null);
    const [filter, setFilter] = useState("Hammasi");

    const [showModal, setShowModal] = useState(false);
    const [editingRoutine, setEditingRoutine] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [removingId, setRemovingId] = useState(null);

    // Muzlatish modali: { routine, freeze } — freeze bor bo'lsa mavjud muzlatishni o'zgartirish
    const [freezeModal, setFreezeModal] = useState(null);
    const [freezeForm, setFreezeForm] = useState(null);
    const [freezeError, setFreezeError] = useState(null);
    const [freezeBusy, setFreezeBusy] = useState(false);
    const todayStr = useMemo(() => getDateStr(), []);

    useEffect(() => {
        fetchRoutines();
    }, [fetchRoutines]);

    // Faol (retired bo'lmagan, har bir sarlavha uchun eng so'nggi versiya) odatlar ro'yxati
    const activeRoutines = useMemo(() => dedupeRoutines(routines), [routines]);

    const sortedRoutines = useMemo(
        () => [...activeRoutines].sort((a, b) => (a.start || "").localeCompare(b.start || "")),
        [activeRoutines]
    );

    // Har bir odat uchun hozir faol yoki kelajakda boshlanadigan muzlatish (habitKey bo'yicha)
    const freezeByKey = useMemo(() => {
        const map = new Map();
        activeRoutines.forEach((r) => {
            const freeze = getCurrentFreezeFor(freezes, habitKey(r), todayStr);
            if (freeze) map.set(habitKey(r), freeze);
        });
        return map;
    }, [activeRoutines, freezes, todayStr]);

    const isFrozenNow = useCallback(
        (routine) => {
            const freeze = freezeByKey.get(habitKey(routine));
            return !!freeze && getFreezeStatus(freeze, todayStr) === "active";
        },
        [freezeByKey, todayStr]
    );

    // Muzlagan odatlar asosiy ro'yxatdan chiqadi (alohida "Muzlagan" filtrida ko'rinadi)
    const liveRoutines = useMemo(() => sortedRoutines.filter((r) => !isFrozenNow(r)), [sortedRoutines, isFrozenNow]);
    const frozenRoutines = useMemo(() => sortedRoutines.filter((r) => isFrozenNow(r)), [sortedRoutines, isFrozenNow]);

    const categories = useMemo(
        () => ["Hammasi", ...Array.from(new Set(liveRoutines.map((r) => r.category).filter(Boolean)))],
        [liveRoutines]
    );

    // Muzlagan odat qolmasa, "Muzlagan" filtri yo'qoladi — ro'yxat bo'sh qolmasligi uchun "Hammasi"ga qaytamiz
    const activeFilter = filter === FROZEN_FILTER && frozenRoutines.length === 0 ? "Hammasi" : filter;

    const filtered = useMemo(() => {
        if (activeFilter === FROZEN_FILTER) return frozenRoutines;
        return activeFilter === "Hammasi" ? liveRoutines : liveRoutines.filter((r) => r.category === activeFilter);
    }, [liveRoutines, frozenRoutines, activeFilter]);

    const openAdd = () => {
        setForm(emptyForm());
        setEditingRoutine(null);
        setFormError(null);
        setShowModal(true);
    };

    const openEdit = (routine) => {
        setForm({
            title: routine.title || "",
            category: routine.category || CATEGORIES[0],
            priority: routine.priority || "ortacha",
            start: routine.start || "08:00",
            end: routine.end || "09:00",
            days: routine.days && routine.days.length ? routine.days : ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
            dayPlans: routine.dayPlans || { mon: "", tue: "", wed: "", thu: "", fri: "", sat: "", sun: "" },
        });
        setEditingRoutine(routine);
        setFormError(null);
        setShowModal(true);
    };

    const closeModal = () => {
        if (submitting) return;
        setShowModal(false);
    };

    const toggleDay = (day) => {
        setForm((f) => ({
            ...f,
            days: f.days.includes(day) ? f.days.filter((d) => d !== day) : [...f.days, day],
        }));
    };

    const submitRoutine = async (e) => {
        e.preventDefault();
        if (!form.title.trim()) {
            setFormError("Odat nomini kiriting");
            return;
        }

        const payload = {
            title: form.title.trim(),
            category: form.category,
            icon: CATEGORY_ICONS[form.category] || "✦",
            priority: form.priority,
            start: form.start,
            end: form.end,
            days: form.days,
            dayPlans: form.dayPlans,
        };

        setSubmitting(true);
        setFormError(null);
        try {
            if (editingRoutine) {
                await updateRoutine(editingRoutine, payload);
            } else {
                await createRoutine(payload);
            }
            setShowModal(false);
        } catch (err) {
            setFormError(
                err.response?.data?.message || err.message || "Odatni saqlashda xatolik"
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleRemove = useCallback(
        async (routine) => {
            setActionError(null);
            setRemovingId(routine.id);
            try {
                await removeRoutine(routine);
            } catch (err) {
                setActionError(
                    err.response?.data?.message || err.message || "Odatni o'chirishda xatolik"
                );
            } finally {
                setRemovingId(null);
            }
        },
        [removeRoutine]
    );

    const openFreeze = (routine) => {
        const freeze = freezeByKey.get(habitKey(routine)) || null;
        setFreezeForm(
            freeze
                ? {
                      reason: freeze.reason || "",
                      startDate: freeze.startDate,
                      endDate: freeze.endDate || "",
                      indefinite: freeze.endDate == null,
                      notifyDaysBefore: freeze.notifyDaysBefore,
                  }
                : { reason: "", startDate: todayStr, endDate: "", indefinite: false, notifyDaysBefore: 3 }
        );
        setFreezeModal({ routine, freeze });
        setFreezeError(null);
    };

    const closeFreezeModal = () => {
        if (freezeBusy) return;
        setFreezeModal(null);
    };

    const submitFreeze = async (e) => {
        e.preventDefault();
        const { routine, freeze } = freezeModal;
        const f = freezeForm;

        if (!f.startDate) return setFreezeError("Boshlanish sanasini kiriting");
        if (!freeze && f.startDate < todayStr) return setFreezeError("Boshlanish sanasi bugundan oldin bo'lishi mumkin emas");
        if (!f.indefinite) {
            if (!f.endDate) return setFreezeError("Tugash sanasini kiriting yoki «Muddatsiz» ni belgilang");
            if (f.endDate < f.startDate) return setFreezeError("Tugash sanasi boshlanishdan oldin bo'lishi mumkin emas");
            if (f.endDate < todayStr) return setFreezeError("Tugash sanasi bugundan oldin bo'lishi mumkin emas");
        }

        const endDate = f.indefinite ? null : f.endDate;
        const reason = f.reason.trim() || null;
        const notifyDaysBefore = Math.min(MAX_NOTIFY_DAYS, Math.max(1, Number(f.notifyDaysBefore) || 3));

        setFreezeBusy(true);
        setFreezeError(null);
        try {
            if (freeze) {
                await updateFreeze(freeze.id, { endDate, reason, notifyDaysBefore });
            } else {
                await createFreeze({ routineId: routine.id, reason, startDate: f.startDate, endDate, notifyDaysBefore });
            }
            setFreezeModal(null);
        } catch (err) {
            setFreezeError(err.response?.data?.message || err.message || "Muzlatishni saqlashda xatolik");
        } finally {
            setFreezeBusy(false);
        }
    };

    // Odatni darhol qaytarish: o'tgan kunlar o'zgarmaydi. Hali boshlanmagan muzlatish bekor qilinadi.
    const handleEndFreeze = async (freeze, closeAfter = false) => {
        setActionError(null);
        setFreezeBusy(true);
        try {
            await endFreeze(freeze.id);
            if (closeAfter) setFreezeModal(null);
        } catch (err) {
            const message = err.response?.data?.message || err.message || "Muzlatishni tugatishda xatolik";
            if (closeAfter) setFreezeError(message);
            else setActionError(message);
        } finally {
            setFreezeBusy(false);
        }
    };

    const anyError = error || actionError;

    return (
        <Wrapper>
            <HeaderRow>
                <div>
                    <Eyebrow>Odatlar</Eyebrow>
                    <Title>Routine</Title>
                    <Subtitle>Fundamental odatlar tizimi</Subtitle>
                </div>
                <AddButton onClick={openAdd}>
                    <Plus size={16} />
                    Yangi odat
                </AddButton>
            </HeaderRow>

            {anyError && <ErrorBanner>Xatolik yuz berdi: {anyError}</ErrorBanner>}

            {loading && activeRoutines.length === 0 ? (
                <Loader />
            ) : (
                <>
                    <FilterRow>
                        {categories.map((cat) => (
                            <FilterChip key={cat} $active={activeFilter === cat} onClick={() => setFilter(cat)}>
                                {cat !== "Hammasi" && CATEGORY_ICONS[cat] ? `${CATEGORY_ICONS[cat]} ` : ""}
                                {cat}
                            </FilterChip>
                        ))}
                        {frozenRoutines.length > 0 && (
                            <FilterChip $active={activeFilter === FROZEN_FILTER} onClick={() => setFilter(FROZEN_FILTER)}>
                                ❄️ Muzlagan ({frozenRoutines.length})
                            </FilterChip>
                        )}
                    </FilterRow>

                    <SummaryGrid>
                        <SummaryCard>
                            <SummaryLabel>Jami odatlar</SummaryLabel>
                            <SummaryValue>{liveRoutines.length}</SummaryValue>
                        </SummaryCard>
                        <SummaryCard>
                            <SummaryLabel>Har kuni</SummaryLabel>
                            <SummaryValue>
                                {liveRoutines.filter((r) => (r.days || []).length === 7).length}
                            </SummaryValue>
                        </SummaryCard>
                        <SummaryCard>
                            <SummaryLabel>Hafta kunlari</SummaryLabel>
                            <SummaryValue>
                                {liveRoutines.filter((r) => (r.days || []).length < 7).length}
                            </SummaryValue>
                        </SummaryCard>
                    </SummaryGrid>

                    {filtered.length === 0 ? (
                        <EmptyState>
                            <EmptyIcon>🌱</EmptyIcon>
                            <EmptyTitle>Hali fundamental odatlar qo'shilmagan</EmptyTitle>
                            <EmptySub>Kundalik tizimingizni boshlash uchun birinchi odatni qo'shing</EmptySub>
                            <PrimaryButton onClick={openAdd}>
                                <Plus size={15} /> Odat qo'shish
                            </PrimaryButton>
                        </EmptyState>
                    ) : (
                        <MainList>
                            <List>
                                {filtered.map((routine) => {
                                    const priorityStyle = PRIORITY_COLORS[routine.priority] || PRIORITY_COLORS.ortacha;
                                    const duration = getDuration(routine.start, routine.end);
                                    const freeze = freezeByKey.get(habitKey(routine)) || null;
                                    const frozenNow = !!freeze && getFreezeStatus(freeze, todayStr) === "active";
                                    const daysLeft = freeze ? daysUntilEnd(freeze, todayStr) : null;
                                    return (
                                        <RoutineRow key={routine.id} $pending={removingId === routine.id} $frozen={frozenNow}>
                                            <RoutineIcon>
                                                {routine.icon || CATEGORY_ICONS[routine.category] || "✦"}
                                            </RoutineIcon>
                                            <RoutineBody>
                                                <RoutineTitleRow>
                                                    <RoutineName>{routine.title}</RoutineName>
                                                    {routine.priority && (
                                                        <PriorityBadge $color={priorityStyle.color} $bg={priorityStyle.bg}>
                                                            {PRIORITY_LABELS[routine.priority] || routine.priority}
                                                        </PriorityBadge>
                                                    )}
                                                    {freeze && (
                                                        <FreezeBadge>
                                                            <Snowflake size={11} />
                                                            {frozenNow
                                                                ? `Muzlagan · ${formatFreezeRange(freeze, todayStr)}`
                                                                : `${formatFreezeDate(freeze.startDate, todayStr)} dan muzlaydi`}
                                                            {frozenNow && daysLeft !== null && daysLeft <= MAX_NOTIFY_DAYS
                                                                ? ` · ${daysLeft === 0 ? "bugun oxirgi kun" : `${daysLeft} kun qoldi`}`
                                                                : ""}
                                                        </FreezeBadge>
                                                    )}
                                                </RoutineTitleRow>
                                                <RoutineMetaRow>
                                                    {routine.start && (
                                                        <TimeTag>
                                                            <Clock size={12} />
                                                            {routine.start} – {routine.end}
                                                            {duration && <span>({duration})</span>}
                                                        </TimeTag>
                                                    )}
                                                    <DaysRow>
                                                        {DAY_ORDER.map((day, i) => (
                                                            <DayChip key={day} $active={(routine.days || []).includes(day)}>
                                                                {DAY_LABELS_UZ[i]}
                                                            </DayChip>
                                                        ))}
                                                    </DaysRow>
                                                    {routine.versions > 1 && (
                                                        <VersionTag>
                                                            <History size={11} />
                                                            {routine.versions} marta o'zgartirildi
                                                        </VersionTag>
                                                    )}
                                                </RoutineMetaRow>
                                                {frozenNow && freeze.reason && <FreezeNote>Sabab: {freeze.reason}</FreezeNote>}
                                            </RoutineBody>
                                            <RoutineActions>
                                                {frozenNow && (
                                                    <FreezeButton
                                                        type="button"
                                                        onClick={() => handleEndFreeze(freeze)}
                                                        disabled={freezeBusy || removingId === routine.id}
                                                        title="Odatni hoziroq qaytarish"
                                                    >
                                                        <RotateCcw size={14} />
                                                        Qaytarish
                                                    </FreezeButton>
                                                )}
                                                <FreezeButton
                                                    type="button"
                                                    onClick={() => openFreeze(routine)}
                                                    disabled={removingId === routine.id}
                                                >
                                                    <Snowflake size={14} />
                                                    {freeze ? "Muddat" : "Muzlatish"}
                                                </FreezeButton>
                                                <IconButton onClick={() => openEdit(routine)} disabled={removingId === routine.id}>
                                                    <Edit2 size={15} />
                                                </IconButton>
                                                <IconButton
                                                    $danger
                                                    onClick={() => handleRemove(routine)}
                                                    disabled={removingId === routine.id}
                                                >
                                                    <Trash2 size={15} />
                                                </IconButton>
                                            </RoutineActions>
                                        </RoutineRow>
                                    );
                                })}
                            </List>
                        </MainList>
                    )}

                </>
            )}

            {showModal && (
                <ModalOverlay onClick={closeModal}>
                    <ModalBox onClick={(e) => e.stopPropagation()}>
                        <ModalHeader>
                            <ModalTitle>{editingRoutine ? "Odatni tahrirlash" : "Yangi odat"}</ModalTitle>
                            <CloseButton onClick={closeModal}>
                                <X size={20} color={colors.textMuted} />
                            </CloseButton>
                        </ModalHeader>

                        <ModalPad as="form" onSubmit={submitRoutine}>
                            <Field>
                                <FieldLabel>Odat nomi *</FieldLabel>
                                <Input
                                    placeholder="Masalan: Ertalabki yugurish"
                                    value={form.title}
                                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                                    autoFocus
                                />
                            </Field>

                            <FieldGrid>
                                <Field>
                                    <FieldLabel>Kategoriya</FieldLabel>
                                    <Select
                                        value={form.category}
                                        onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                                    >
                                        {CATEGORIES.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </Select>
                                </Field>
                                <Field>
                                    <FieldLabel>Muhimlik</FieldLabel>
                                    <Select
                                        value={form.priority}
                                        onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                                    >
                                        <option value="yuqori">Yuqori</option>
                                        <option value="ortacha">O'rtacha</option>
                                        <option value="past">Past</option>
                                    </Select>
                                </Field>
                            </FieldGrid>

                            <FieldGrid>
                                <Field>
                                    <FieldLabel>Boshlanish vaqti</FieldLabel>
                                    <Input
                                        type="time"
                                        value={form.start}
                                        onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))}
                                    />
                                </Field>
                                <Field>
                                    <FieldLabel>Tugash vaqti</FieldLabel>
                                    <Input
                                        type="time"
                                        value={form.end}
                                        onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))}
                                    />
                                </Field>
                            </FieldGrid>

                            <Field>
                                <FieldLabel>Faol kunlar</FieldLabel>
                                <DaysPickerRow>
                                    {DAY_ORDER.map((day, i) => (
                                        <DayToggle
                                            key={day}
                                            type="button"
                                            $active={form.days.includes(day)}
                                            onClick={() => toggleDay(day)}
                                        >
                                            {DAY_LABELS_UZ[i]}
                                        </DayToggle>
                                    ))}
                                </DaysPickerRow>
                            </Field>

                            <Field>
                                <FieldLabel>Haftalik Kunma-Kun Rejalar (Har bir kun uchun maxsus vazifa)</FieldLabel>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "6px" }}>
                                    {DAY_ORDER.map((dayKey, i) => (
                                        <div key={dayKey} style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                                            <span style={{ fontSize: "11px", color: colors.amber, fontWeight: 600 }}>
                                                {DAY_LABELS_UZ[i]}
                                            </span>
                                            <Input
                                                placeholder={dayKey === 'mon' ? 'Masalan: TartibOS' : dayKey === 'tue' ? 'UI/UX style' : 'Reja kiritish...'}
                                                value={form.dayPlans?.[dayKey] || ""}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setForm((f) => ({
                                                        ...f,
                                                        dayPlans: { ...(f.dayPlans || {}), [dayKey]: val },
                                                    }));
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </Field>

                            {formError && <FieldError>{formError}</FieldError>}

                            <ModalActions>
                                <SecondaryButton type="button" onClick={closeModal}>
                                    Bekor qilish
                                </SecondaryButton>
                                <PrimaryButton type="submit" $flex $disabled={submitting} disabled={submitting}>
                                    {submitting ? "Saqlanmoqda..." : editingRoutine ? "Saqlash" : "Qo'shish"}
                                </PrimaryButton>
                            </ModalActions>
                        </ModalPad>
                    </ModalBox>
                </ModalOverlay>
            )}

            {freezeModal && freezeForm && (
                <ModalOverlay onClick={closeFreezeModal}>
                    <ModalBox onClick={(e) => e.stopPropagation()}>
                        <ModalHeader>
                            <ModalTitle>{freezeModal.freeze ? "Muzlatishni o'zgartirish" : "Odatni muzlatish"}</ModalTitle>
                            <CloseButton onClick={closeFreezeModal}>
                                <X size={20} color={colors.textMuted} />
                            </CloseButton>
                        </ModalHeader>

                        <ModalPad as="form" onSubmit={submitFreeze}>
                            <Field>
                                <FieldLabel>
                                    {freezeModal.routine.icon || "✦"} {freezeModal.routine.title}
                                </FieldLabel>
                                <HintText>
                                    Muzlagan davrda odat statistika, sabot va eslatmalarga ta'sir qilmaydi, tarix o'zgarmaydi.
                                    Muddat tugagach odat o'zi qaytadi.
                                </HintText>
                            </Field>

                            <Field>
                                <FieldLabel>Muzlatish sababi</FieldLabel>
                                <Input
                                    placeholder="Masalan: Qishki ta'til, safar, kasallik"
                                    maxLength={300}
                                    value={freezeForm.reason}
                                    onChange={(e) => setFreezeForm((f) => ({ ...f, reason: e.target.value }))}
                                    autoFocus
                                />
                            </Field>

                            <FieldGrid>
                                <Field>
                                    <FieldLabel>Boshlanish sanasi</FieldLabel>
                                    <Input
                                        type="date"
                                        min={todayStr}
                                        value={freezeForm.startDate}
                                        disabled={!!freezeModal.freeze}
                                        onChange={(e) => setFreezeForm((f) => ({ ...f, startDate: e.target.value }))}
                                    />
                                </Field>
                                <Field>
                                    <FieldLabel>Tugash sanasi</FieldLabel>
                                    <Input
                                        type="date"
                                        min={freezeForm.startDate > todayStr ? freezeForm.startDate : todayStr}
                                        value={freezeForm.indefinite ? "" : freezeForm.endDate}
                                        disabled={freezeForm.indefinite}
                                        onChange={(e) => setFreezeForm((f) => ({ ...f, endDate: e.target.value }))}
                                    />
                                </Field>
                            </FieldGrid>

                            <CheckRow>
                                <input
                                    type="checkbox"
                                    checked={freezeForm.indefinite}
                                    onChange={(e) => setFreezeForm((f) => ({ ...f, indefinite: e.target.checked }))}
                                />
                                Muddatsiz (o'zim qaytarmagunimcha muzlab tursin)
                            </CheckRow>

                            {!freezeForm.indefinite && (
                                <Field>
                                    <FieldLabel>Tugashidan necha kun oldin xabar berilsin</FieldLabel>
                                    <Select
                                        value={freezeForm.notifyDaysBefore}
                                        onChange={(e) => setFreezeForm((f) => ({ ...f, notifyDaysBefore: Number(e.target.value) }))}
                                    >
                                        {Array.from({ length: MAX_NOTIFY_DAYS }, (_, i) => i + 1).map((n) => (
                                            <option key={n} value={n}>
                                                {n} kun oldin
                                            </option>
                                        ))}
                                    </Select>
                                    <HintText>Eng ko'pi bilan {MAX_NOTIFY_DAYS} kun oldin xabar beriladi.</HintText>
                                </Field>
                            )}

                            {freezeError && <FieldError>{freezeError}</FieldError>}

                            <ModalActions>
                                <SecondaryButton type="button" onClick={closeFreezeModal}>
                                    Bekor qilish
                                </SecondaryButton>
                                {freezeModal.freeze && (
                                    <SecondaryButton
                                        type="button"
                                        disabled={freezeBusy}
                                        onClick={() => handleEndFreeze(freezeModal.freeze, true)}
                                    >
                                        {getFreezeStatus(freezeModal.freeze, todayStr) === "active" ? "Qaytarish" : "Bekor qilish"}
                                    </SecondaryButton>
                                )}
                                <PrimaryButton type="submit" $flex $disabled={freezeBusy} disabled={freezeBusy}>
                                    {freezeBusy ? "Saqlanmoqda..." : freezeModal.freeze ? "Saqlash" : "Muzlatish"}
                                </PrimaryButton>
                            </ModalActions>
                        </ModalPad>
                    </ModalBox>
                </ModalOverlay>
            )}
        </Wrapper>
    );
};

export default Routine;