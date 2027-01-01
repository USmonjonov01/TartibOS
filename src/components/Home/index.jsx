import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    Bot,
    CalendarDays,
    Check,
    ChevronDown,
    Menu,
    MessageCircle,
    Sparkles,
    Timer,
    X,
} from "lucide-react";
import "./home.css";
import InstallApp from "../InstallApp";
import TartibOSLogo from "../../assets/icons/TartibOS1.png";

/* ---------- Hero kartasi uchun namuna kun ---------- */

const HABITS = [
    { id: "wake", name: "Uyg'onish", time: "06:00", from: 6, to: 6.25 },
    { id: "wash", name: "Yuvinish", time: "06:15", from: 6.25, to: 6.5 },
    { id: "food", name: "Nonushta", time: "06:30", from: 6.5, to: 7 },
    { id: "sport", name: "Sport", time: "18:00", from: 18, to: 20, now: true },
    { id: "book", name: "Kitob o'qish", time: "20:00", from: 20, to: 20.7 },
    { id: "guitar", name: "Gitara", time: "21:00", from: 21, to: 21.5 },
    { id: "sleep", name: "Uyqu", time: "22:30", from: 22.5, to: 24 },
];

// Kunning o'rtasidagi bandlik (kollej) — chiziqda ko'rinadi, ro'yxatda emas
const BUSY = { from: 8.5, to: 14 };
const SABOT_PER_HABIT = 4;
const pct = (h) => `${(h / 24) * 100}%`;

const INTRO = ["wake", "wash", "food"];
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function DayCard() {
    // Harakat kamaytirilgan bo'lsa, darhol tayyor holat ko'rsatiladi
    const [done, setDone] = useState(() => new Set(reducedMotion() ? INTRO : []));

    // Sahifa ochilganda uchta odat birin-ketin belgilanadi — yagona "sahna"
    useEffect(() => {
        if (reducedMotion()) return undefined;
        const timers = INTRO.map((id, i) =>
            setTimeout(() => setDone((prev) => new Set(prev).add(id)), 700 + i * 420)
        );
        return () => timers.forEach(clearTimeout);
    }, []);

    const toggle = (id) =>
        setDone((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const percent = Math.round((done.size / HABITS.length) * 100);

    return (
        <div className="day" role="group" aria-label="TartibOS bosh sahifasi namunasi">
            <div className="day__top">
                <div>
                    <div className="day__date mono">Chorshanba, 17-dekabr</div>
                    <div className="day__title">Bugungi intizom</div>
                    <div className="day__sabot mono" aria-live="polite">
                        Sabot +{done.size * SABOT_PER_HABIT}
                    </div>
                </div>
                <div className="ring mono" style={{ "--p": percent }} aria-label={`${percent} foiz bajarildi`}>
                    <span>{percent}%</span>
                </div>
            </div>

            <div className="lane" aria-hidden="true">
                <i style={{ left: pct(BUSY.from), width: pct(BUSY.to - BUSY.from) }} />
                {HABITS.map((h) => (
                    <i
                        key={h.id}
                        className={done.has(h.id) ? "" : h.now ? "is-now" : "is-wait"}
                        style={{ left: pct(h.from), width: pct(h.to - h.from) }}
                    />
                ))}
            </div>
            <div className="lane__ticks mono" aria-hidden="true">
                <span>00</span>
                <span>06</span>
                <span>12</span>
                <span>18</span>
                <span>24</span>
            </div>

            <ul className="habits">
                {HABITS.map((h) => (
                    <li key={h.id}>
                        <button
                            type="button"
                            className={`habit${done.has(h.id) ? " is-done" : ""}`}
                            onClick={() => toggle(h.id)}
                            aria-pressed={done.has(h.id)}
                        >
                            <span className="habit__box">
                                <Check size={14} strokeWidth={3} />
                            </span>
                            <span className="habit__name">{h.name}</span>
                            <span className="habit__time mono">{h.time}</span>
                        </button>
                    </li>
                ))}
            </ul>

            <div className="day__next">
                <div>
                    <small>Navbatdagi ish</small>
                    <b>Sport · 18:00–20:00</b>
                </div>
                <span className="chip">
                    <Timer size={14} /> Fokus boshlash
                </span>
            </div>
        </div>
    );
}

/* ---------- Kontent ---------- */

const STEPS = [
    {
        title: "Maqsadni yozing",
        text: "Nomi va qisqa tavsif yetarli. Muddat bo'lsa, uni ham kiriting.",
    },
    {
        title: "Bo'sh vaqtingizni belgilang",
        text: "Kunning qaysi qismida ishlay olasiz va kuniga necha soat ajratasiz — AI shunga qarab rejalaydi.",
    },
    {
        title: "AI strategiya va bosqichlar tuzadi",
        text: "Maqsad bosqichlarga bo'linadi, har bir bosqichga haftalik ritm va ish hajmi beriladi.",
    },
    {
        title: "Odatlarni o'zingiz tasdiqlaysiz",
        text: "AI faqat taklif qiladi. Vaqtini tahrirlaysiz, mavjud jadvalingiz bilan to'qnashuvni tizim ko'rsatadi, tasdiqlamaguncha hech narsa saqlanmaydi.",
    },
];

const INCLUDED = [
    "Fundamental odatlar va haftalik jadval",
    "Missiyalar: kunlik, haftalik, keyingi",
    "Maqsad, yo'l xaritasi va AI strategiya",
    "AI odat takliflari",
    "Kunlik AI chellenj",
    "Sabot: intizom darajasi",
    "Fokus taymeri (Pomodoro)",
    "Namoz vaqtlari va Ramazon hisobi",
    "Haftalik statistika va AI xulosa",
    "Telegram bot: eslatma va xulosa",
];

const FAQS = [
    {
        q: "TartibOS bepulmi?",
        a: "Ha. Odatlar, missiyalar, maqsadlar, AI strategiya, chellenj, fokus taymeri, statistika va Telegram bot uchun to'lov olinmaydi. Alohida pullik bo'lim yo'q.",
    },
    {
        q: "AI mening jadvalimni o'zgartirib yubormaydimi?",
        a: "Yo'q. AI odat va missiya taklif qiladi, siz vaqtini tahrirlab tasdiqlaysiz. Mavjud odatlaringiz bilan to'qnashsa, taklif ostida ogohlantirish chiqadi. Tasdiqlamaguncha hech narsa saqlanmaydi.",
    },
    {
        q: "Sabot nima?",
        a: "Intizom darajangiz. Odat, missiya, bosqich va fokus seansini bajarsangiz sabot oshadi, kunni o'tkazib yuborsangiz kamayadi. Bosh sahifa va Taraqqiyot bo'limida ko'rasiz.",
    },
    {
        q: "Namoz va ro'zani hisoblash majburiymi?",
        a: "Yo'q. Bu Profil bo'limida o'zingiz yoqadigan sozlama. Yoqsangiz, namoz va Ramazon ro'zasi sabotga qo'shiladi.",
    },
    {
        q: "Telegramsiz ishlaydimi?",
        a: "Ha. Bot ixtiyoriy: u eslatma, kunlik chellenj va haftalik xulosani Telegramga yetkazadi. Hammasi saytda ham bor.",
    },
    {
        q: "Ma'lumotlarim kimga ko'rinadi?",
        a: "Faqat sizga. Har bir odat, missiya va yozuv sizning hisobingizga bog'langan, reklama yo'q, ma'lumotlar uchinchi tomonga berilmaydi.",
    },
];

/* ---------- Navbar ---------- */

const NAV = [
    { href: "#yol", label: "Qanday ishlaydi" },
    { href: "#imkoniyat", label: "Imkoniyatlar" },
    { href: "#telegram", label: "Telegram" },
    { href: "#savol", label: "Savollar" },
];

function Nav() {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => e.key === "Escape" && setOpen(false);
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    return (
        <header className="tos-nav">
            <div className="tos-wrap tos-nav__in">
                <Link to="/" className="tos-brand" aria-label="TartibOS bosh sahifa">
                    <img src={TartibOSLogo} width="32" height="32" alt="" />
                    TartibOS
                </Link>
                <nav className="tos-links" aria-label="Bo'limlar">
                    {NAV.map((n) => (
                        <a href={n.href} key={n.href}>
                            {n.label}
                        </a>
                    ))}
                </nav>
                <div className="tos-nav__act">
                    <Link to="/sign-in" className="tos-btn tos-btn--line tos-btn--sm tos-nav__login">
                        Kirish
                    </Link>
                    <Link to="/sign-up" className="tos-btn tos-btn--main tos-btn--sm">
                        Boshlash
                    </Link>
                    <button
                        type="button"
                        className="tos-btn tos-btn--line tos-btn--sm tos-burger"
                        onClick={() => setOpen((v) => !v)}
                        aria-expanded={open}
                        aria-controls="tos-menu"
                        aria-label={open ? "Menyuni yopish" : "Menyuni ochish"}
                    >
                        {open ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>

            {open && (
                <div className="tos-menu" id="tos-menu">
                    <div className="tos-wrap">
                        <nav aria-label="Bo'limlar">
                            {NAV.map((n) => (
                                <a href={n.href} key={n.href} onClick={close}>
                                    {n.label}
                                </a>
                            ))}
                            <Link to="/sign-in" className="tos-menu__login" onClick={close}>
                                Kirish
                            </Link>
                        </nav>
                        <InstallApp />
                    </div>
                </div>
            )}
        </header>
    );
}

/* ---------- Sahifa ---------- */

export default function Home() {
    return (
        <div className="tos">
            <Nav />

            <main>
                <section className="tos-hero">
                    <div className="tos-wrap tos-hero__grid">
                        <div>
                            <h1 className="tos-h1">Maqsadni yozing. Kunni TartibOS tartibga soladi.</h1>
                            <p className="tos-lead">
                                AI maqsadingizni bosqichlarga bo'lib, bosqichlarni kunning bo'sh vaqtiga
                                joylaydi. Sizga faqat har kuni belgilab borish qoladi.
                            </p>
                            <div className="tos-cta">
                                <Link to="/sign-up" className="tos-btn tos-btn--main">
                                    Bepul boshlash <ArrowRight size={18} />
                                </Link>
                                <Link to="/sign-in" className="tos-btn tos-btn--line">
                                    Hisobim bor
                                </Link>
                                <InstallApp className="tos-install" />
                            </div>
                            <ul className="tos-facts">
                                <li>
                                    <Check size={16} /> Bepul, obunasiz
                                </li>
                                <li>
                                    <Check size={16} /> Telegram bilan ishlaydi
                                </li>
                                <li>
                                    <Check size={16} /> Reklamasiz
                                </li>
                            </ul>
                        </div>
                        <DayCard />
                    </div>
                </section>

                <section className="tos-sec tos-sec--alt" id="yol">
                    <div className="tos-wrap">
                        <h2 className="tos-h2">Maqsaddan kunlik odatgacha to'rt qadamda</h2>
                        <p className="tos-sub">
                            "Yil oxirigacha 10 ta kitob o'qish" kabi maqsad aniq kundalik ishga aylanadi.
                            Mana shunday natija olasiz.
                        </p>

                        <div className="path">
                            <ol className="steps">
                                {STEPS.map((s) => (
                                    <li className="step" key={s.title}>
                                        <h3>{s.title}</h3>
                                        <p>{s.text}</p>
                                    </li>
                                ))}
                            </ol>

                            <div className="plan" aria-label="AI tuzgan reja namunasi">
                                <div className="plan__goal">Yil oxirigacha 10 ta kitob o'qish</div>
                                <ul className="plan__meta">
                                    <li>Kechqurun</li>
                                    <li>Kuniga 30 daqiqa</li>
                                    <li>Haftada 5 kun</li>
                                    <li>Muddat: 31-dekabr</li>
                                </ul>
                                <p className="plan__strategy">
                                    Avval o'qish odatini shakllantiramiz: kuniga 15 betdan. Keyin hajm
                                    oshadi, har oyda bitta kitob tugaydi.
                                </p>
                                <ul className="stages">
                                    <li className="stage is-done">
                                        <b>Kitoblar ro'yxatini tuzish</b>
                                        <span className="mono">1-hafta</span>
                                        <small>10 ta kitob, qisqadan uzunga</small>
                                    </li>
                                    <li className="stage">
                                        <b>Kuniga 15 bet odati</b>
                                        <span className="mono">2–4-hafta</span>
                                        <small>Faqat kechki soat 20:00 dan keyin</small>
                                    </li>
                                    <li className="stage">
                                        <b>Birinchi kitobni tugatish</b>
                                        <span className="mono">5–6-hafta</span>
                                        <small>Haftalik o'qilgan betlar hisobi</small>
                                    </li>
                                </ul>
                                <div className="plan__habits">
                                    <div className="plan__habit">
                                        <span>Kitob o'qish</span>
                                        <span className="mono">20:00–20:30 · Du Ch Ju Sh Ya</span>
                                    </div>
                                    <p className="plan__note">
                                        Taklif qilingan odat. Vaqtini o'zgartirib, keyin qo'shasiz.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="tos-sec" id="imkoniyat">
                    <div className="tos-wrap">
                        <h2 className="tos-h2">Har kuni yoningizda bo'ladigan qismlar</h2>
                        <p className="tos-sub">
                            Reja tuzish yarmi, qolgani uni har kuni ushlab turish. Buning uchun TartibOS'da
                            quyidagilar bor.
                        </p>

                        <div className="grid">
                            <article className="tile tile--3 tile--sabot">
                                <h3>Sabot: intizom darajangiz</h3>
                                <p>
                                    Odat, missiya, bosqich va fokus seansi sabot beradi. Kunni o'tkazib
                                    yuborsangiz sabot kamayadi, shuning uchun u haqiqiy holatni ko'rsatadi.
                                </p>
                                <div className="lvl">
                                    <b className="mono">5</b>
                                    <span>daraja</span>
                                </div>
                                <div className="bar" style={{ "--w": "68%" }}>
                                    <i />
                                </div>
                                <div className="bar-cap mono">
                                    <span>680 sabot</span>
                                    <span>keyingi daraja: 1000</span>
                                </div>
                            </article>

                            <article className="tile tile--3">
                                <h3>Kunlik AI chellenj</h3>
                                <p>
                                    Har kuni bitta qisqa topshiriq. Qabul qilsangiz, "Bugungi missiyalar"ga
                                    tushadi, bajarsangiz sabot qo'shiladi.
                                </p>
                                <div className="chal">
                                    <b>Telefonsiz 30 daqiqa kitob o'qing</b>
                                    <small className="mono">+35 sabot</small>
                                    <div className="chal__act">
                                        <span className="mini mini--on">Qabul qilaman</span>
                                        <span className="mini">Keyinroq</span>
                                    </div>
                                </div>
                            </article>

                            <article className="tile tile--2">
                                <h3>Fokus taymeri</h3>
                                <p>Bitta ishga e'tibor qarating. Tugagach seans hisobga olinadi.</p>
                                <div className="focus">
                                    <div className="ring mono">
                                        <span>15:20</span>
                                    </div>
                                    <small>
                                        Bugun
                                        <br />
                                        3 seans, 75 daqiqa
                                    </small>
                                </div>
                            </article>

                            <article className="tile tile--2">
                                <h3>Namoz va Ramazon</h3>
                                <p>Xohlasangiz, namoz va ro'za ham sabotga qo'shiladi.</p>
                                <ul className="times mono">
                                    <li>
                                        <span>Peshin</span>
                                        <span>12:20</span>
                                    </li>
                                    <li className="is-next">
                                        <span>Asr</span>
                                        <span>15:05</span>
                                    </li>
                                    <li>
                                        <span>Shom</span>
                                        <span>17:30</span>
                                    </li>
                                </ul>
                            </article>

                            <article className="tile tile--2">
                                <h3>Haftalik xulosa</h3>
                                <p>O'tgan haftaga solishtirma va AI fikri.</p>
                                <div className="week">
                                    <b className="mono">80%</b>
                                    <span className="mono">−4%</span>
                                </div>
                                <p className="quote">Ishchanlik izchil. Seshanba kunlari odatlar tushib ketyapti.</p>
                            </article>
                        </div>
                    </div>
                </section>

                <section className="tos-sec tos-sec--alt" id="telegram">
                    <div className="tos-wrap tg">
                        <div className="chat" role="img" aria-label="Telegram botdagi suhbat namunasi">
                            <div className="chat__head">
                                <img src={TartibOSLogo} width="34" height="34" alt="" />
                                <div>
                                    TartibOS bot
                                    <small>bot</small>
                                </div>
                            </div>
                            <div className="bubble">
                                <em>Bugungi chellenj</em>
                                <br />
                                Telefonsiz 30 daqiqa kitob o'qing. Bajarsangiz +35 sabot.
                                <small className="mono">18:00</small>
                            </div>
                            <div className="kbd">
                                <span>Qabul qilaman</span>
                                <span>Keyinroq</span>
                            </div>
                            <div className="bubble" style={{ marginTop: 14 }}>
                                Eslatma: 20:00 da "Kitob o'qish".
                                <small className="mono">19:55</small>
                            </div>
                        </div>

                        <div>
                            <h2 className="tos-h2">Brauzerni ochmasangiz ham, tizim yoningizda</h2>
                            <p className="tos-sub">
                                Botni profilingizdan bir marta ulaysiz. Keyin kerakli narsalar Telegramning
                                o'ziga keladi.
                            </p>
                            <ul className="tg__list">
                                <li>
                                    <MessageCircle size={22} />
                                    <div>
                                        <b>Odat eslatmalari</b>
                                        <span>Vaqti kelganda xabar keladi, javobni shu yerning o'zida berasiz.</span>
                                    </div>
                                </li>
                                <li>
                                    <Sparkles size={22} />
                                    <div>
                                        <b>Kunlik chellenj</b>
                                        <span>Qabul qilish yoki keyinga qoldirish bitta bosishda.</span>
                                    </div>
                                </li>
                                <li>
                                    <CalendarDays size={22} />
                                    <div>
                                        <b>Haftalik ko'rinish va statistika</b>
                                        <span>/haftalik va /statistika buyruqlari natijani darhol beradi.</span>
                                    </div>
                                </li>
                                <li>
                                    <Bot size={22} />
                                    <div>
                                        <b>AI xulosa va strategiya</b>
                                        <span>Haftalik tahlil va maqsad strategiyasi botda ham bor.</span>
                                    </div>
                                </li>
                            </ul>
                        </div>
                    </div>
                </section>

                <section className="tos-sec" id="narx">
                    <div className="tos-wrap free">
                        <div>
                            <h2 className="tos-h2">Hammasi bepul. Yopiq "Premium" bo'lim yo'q.</h2>
                            <p className="tos-sub">
                                Siz ko'rgan har bir imkoniyat hisob ochgan zahoti ishlaydi. Karta so'ralmaydi,
                                sinov muddati yo'q.
                            </p>
                            <div className="tos-cta">
                                <Link to="/sign-up" className="tos-btn tos-btn--main">
                                    Hisob yaratish <ArrowRight size={18} />
                                </Link>
                            </div>
                        </div>
                        <ul className="incl">
                            {INCLUDED.map((t) => (
                                <li key={t}>
                                    <Check size={18} strokeWidth={2.5} />
                                    {t}
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="tos-sec tos-sec--alt" id="savol">
                    <div className="tos-wrap">
                        <h2 className="tos-h2">Savollar</h2>
                        <div className="faq">
                            {FAQS.map((f, i) => (
                                <details key={f.q} open={i === 0}>
                                    <summary>
                                        {f.q}
                                        <ChevronDown size={20} />
                                    </summary>
                                    <p>{f.a}</p>
                                </details>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="final">
                    <div className="tos-wrap">
                        <div className="final__box">
                            <div>
                                <h2>Birinchi maqsadingizni bugun yozing</h2>
                                <p>Ro'yxatdan o'tish bir daqiqa oladi.</p>
                            </div>
                            <Link to="/sign-up" className="tos-btn tos-btn--main">
                                Bepul boshlash <ArrowRight size={18} />
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="tos-foot">
                <div className="tos-wrap tos-foot__in">
                    <span>© 2026 TartibOS. Shaxsiy intizom tizimi</span>
                    <nav aria-label="Pastki havolalar">
                        <Link to="/sign-in">Kirish</Link>
                        <Link to="/sign-up">Ro'yxatdan o'tish</Link>
                        <a href="#savol">Savollar</a>
                    </nav>
                </div>
            </footer>
        </div>
    );
}
