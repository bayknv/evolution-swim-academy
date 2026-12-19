"use client";
import { logout } from "./paths";
import {
  Component,
  ReactNode,
  useEffect,
  useRef,
  useState,
  lazy,
  Suspense,
} from "react";
import {
  MapPin,
  ChevronRight,
  ChevronLeft,
  Menu,
  X,
  Plus,
  Volume2,
  VolumeX,
  Mouse,
  Pause,
  Play,
  CalendarDays,
  Maximize2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  call,
  initial,
  instagram,
  Data,
  Content,
  Slot,
  Group,
  contentLabels,
  time,
} from "@/lib/model";
import { Schedule, BookingDialog, Modal, Privacy } from "./register";

const Three = lazy(() => import("./scene"));
const nav = [
  "О команде",
  "Тренер",
  "Тренировки",
  "Расписание",
  "Галерея",
  "Контакты",
];
const ids = ["team", "coach", "training", "schedule", "gallery", "contacts"];
const slides = ["sprint", "dive", "pool"];
const names = ["Кроль на поверхности", "Под водой", "Вид сверху"];
const equipment = [
  [
    "Очки",
    "Подберите оправу, которая плотно прилегает без сильного давления. Перед стартом проверьте посадку ремешка.",
  ],
  [
    "Шапочка",
    "Убирает волосы с лица и помогает держать очки на месте. Сначала наденьте шапочку, затем поправьте очки.",
  ],
  [
    "Ласты",
    "Короткие ласты помогают почувствовать работу ног и положение корпуса при плавании кролем.",
  ],
  [
    "Доска",
    "Позволяет сосредоточиться на движении ног. Держите её легко и не напрягайте плечи.",
  ],
  [
    "Стартовая тумба",
    "Для отработки старта и входа в воду. Используйте тумбу только по команде тренера.",
  ],
];
function use3D() {
  const [active, set] = useState(false);
  useEffect(() => {
    let m = matchMedia(
      "(prefers-reduced-motion: no-preference) and (min-width: 800px)",
    );
    const check = () =>
      set(m.matches && !!document.createElement("canvas").getContext("webgl2"));
    check();
    m.addEventListener("change", check);
    return () => m.removeEventListener("change", check);
  }, []);
  return active;
}
class CanvasGuard extends Component<{
  children: ReactNode;
  fallback: ReactNode;
}> {
  state = { failure: false };
  static getDerivedStateFromError() {
    return { failure: true };
  }
  render() {
    return this.state.failure ? this.props.fallback : this.props.children;
  }
}
function Mist() {
  return (
    <div className="mist" aria-hidden="true">
      {Array.from({ length: 44 }, (_, i) => (
        <i
          key={i}
          style={{
            left: 40 + ((i * 7) % 61) + "%",
            top: 22 + ((i * 13) % 61) + "%",
            animationDelay: -((i * 137) % 3100) + "ms",
            animationDuration: 1.6 + (i % 7) * 0.36 + "s",
            width: 1 + (i % 3),
            height: 1 + (i % 3),
          }}
        />
      ))}
    </div>
  );
}
function Stage({ item = -1 }: { item?: number }) {
  const el = useRef<HTMLDivElement>(null),
    [visible, set] = useState(false),
    [paused, pause] = useState(false);
  const enabled = use3D();
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => set(e.isIntersecting), {
      rootMargin: "220px",
    });
    io.observe(el.current!);
    return () => io.disconnect();
  }, []);
  const fallback =
    item >= 0 ? (
      <div className="gearFallback">
        <div
          key={item}
          role="img"
          aria-label={equipment[item][0]}
          style={{
            backgroundPosition:
              (item % 3) * 50 + "% " + (item > 2 ? "50%" : "0%"),
          }}
        />
      </div>
    ) : null;
  return (
    <div ref={el} className={"stage " + (item < 0 ? "deep" : "studio")}>
      {enabled && visible ? (
        <CanvasGuard fallback={fallback}>
          <Suspense fallback={fallback}>
            <Three paused={paused} item={item} />
          </Suspense>
        </CanvasGuard>
      ) : (
        fallback
      )}
      {enabled && visible && (
        <button
          className="pause circle"
          aria-label={paused ? "Включить анимацию" : "Приостановить анимацию"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={17} /> : <Pause size={17} />}
        </button>
      )}
    </div>
  );
}
function Sound() {
  const ctx = useRef<AudioContext | null>(null);
  const [on, set] = useState(false);
  useEffect(
    () => () => {
      ctx.current?.close();
    },
    [],
  );
  function toggle() {
    if (!ctx.current) {
      const a = (ctx.current = new AudioContext()),
        buffer = a.createBuffer(1, a.sampleRate * 6, a.sampleRate),
        channel = buffer.getChannelData(0);
      for (let i = 0; i < channel.length; i++)
        channel[i] = Math.random() * 2 - 1;
      const noise = a.createBufferSource(),
        f = a.createBiquadFilter(),
        osc = a.createOscillator(),
        gain = a.createGain();
      f.type = "lowpass";
      f.frequency.value = 360;
      osc.frequency.value = 0.17;
      gain.gain.value = 220;
      osc.connect(gain).connect(f.frequency);
      osc.start();
      noise.buffer = buffer;
      noise.loop = true;
      const vol = a.createGain();
      vol.gain.value = 0.24;
      noise.connect(f).connect(vol).connect(a.destination);
      noise.start();
    }
    on ? ctx.current.suspend() : ctx.current.resume();
    set(!on);
  }
  return (
    <button
      className="sound"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Выключить звук" : "Включить звук"}
    >
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
      <span>Звук {on ? "вкл" : "выкл"}</span>
    </button>
  );
}
function Hero({ book, logo }: { book: () => void; logo: string }) {
  const [solid, set] = useState(false),
    [open, menu] = useState(false),
    [current, show] = useState(0);
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    const check = () => set(window.scrollY > 32);
    check();
    window.addEventListener("scroll", check, { passive: true });
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") menu(false);
    };
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  return (
    <>
      <header className={solid || open ? "solid" : ""}>
        <a className="logo" href="#start" onClick={() => menu(false)}>
          <img src={logo || "/esa.svg"} alt="Evolution Swim Academy" />
        </a>
        <nav className={open ? "opened" : ""}>
          {nav.map((x, i) => (
            <a key={x} href={"#" + ids[i]} onClick={() => menu(false)}>
              {x}
            </a>
          ))}
        </nav>
        <button
          className="red headCta"
          onClick={() => {
            menu(false);
            book();
          }}
        >
          Записаться
        </button>
        <button
          className="mobile"
          aria-expanded={open}
          aria-label="Меню"
          onClick={() => menu(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <section
        id="start"
        ref={hero}
        className="hero"
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") {
            hero.current?.style.setProperty(
              "--x",
              (e.clientX / innerWidth - 0.5) * 13 + "px",
            );
            hero.current?.style.setProperty(
              "--y",
              (e.clientY / innerHeight - 0.5) * 9 + "px",
            );
          }
        }}
      >
        <div className="back">
          <AnimatePresence initial={false}>
            <motion.img
              key={current}
              src={"/" + slides[current] + ".webp"}
              alt={names[current]}
              fetchPriority="high"
              initial={{ opacity: 0, scale: 1.045 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
            />
          </AnimatePresence>
        </div>
        {current === 1 && (
          <div className="heroDive">
            <Stage />
          </div>
        )}
        <div className="shade" />
        <Mist />
        <svg
          className="trails"
          viewBox="0 0 1000 550"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ opacity: current === 0 ? 1 : 0 }}
        >
          <path d="M1080 178 Q1060 303 754 365 T302 637" />
          <path d="M1080 193 Q1060 318 754 369 T292 640" />
        </svg>
        <div className="heroText">
          <div className="eyebrow city">
            <MapPin size={17} />
            Астана, Казахстан
          </div>
          <h1>
            <span>Эволюция</span>
            <span>начинается</span>
            <span>в воде.</span>
          </h1>
          <p>
            Evolution Swim Academy — команда по плаванию
            <br className="wide" /> в Астане под руководством Ильи Ельцова.
          </p>
          <div className="actions">
            <button className="red mainCta" onClick={book}>
              Записаться на тренировку
            </button>
            <a className="outline" href="#team">
              Познакомиться с командой
            </a>
          </div>
        </div>
        <div className="heroFoot">
          <a href="#movement" className="scroll">
            <Mouse size={21} strokeWidth={1.5} />
            Листайте вниз
          </a>
          <div className="slides">
            <b>0{current + 1}</b>
            <div className="track">
              {slides.map((s, i) => (
                <button
                  key={s}
                  aria-label={names[i]}
                  aria-pressed={current === i}
                  onClick={() => show(i)}
                />
              ))}
            </div>
            <span>03</span>
          </div>
          <div className="control">
            <Sound />
            <button
              className="circle"
              aria-label="Предыдущий кадр"
              onClick={() => show((current + 2) % 3)}
            >
              <ChevronLeft />
            </button>
            <button
              className="circle"
              aria-label="Следующий кадр"
              onClick={() => show((current + 1) % 3)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
function Gallery({ content: c }: { content: Content }) {
  const [i, change] = useState(-1),
    rail = useRef<HTMLDivElement>(null),
    items = c.gallery,
    selected = items[i];
  function move(n: number) {
    change((i + items.length + n) % items.length);
  }
  return (
    <section id="gallery" className="pad">
      <div className="eyebrow">Галерея</div>
      <h2>
        Команда
        <br />в движении<span>.</span>
      </h2>
      {items.length ? (
        <>
          <div
            className="photos"
            ref={rail}
            onScroll={(e) => {
              const r = e.currentTarget;
              Array.from(r.children).forEach((x) => {
                const el = x as HTMLElement;
                el.style.setProperty(
                  "--angle",
                  Math.max(
                    -20,
                    Math.min(
                      20,
                      (r.scrollLeft +
                        r.clientWidth / 2 -
                        el.offsetLeft -
                        el.clientWidth / 2) *
                        0.04,
                    ),
                  ) + "deg",
                );
              });
            }}
          >
            {items.map((m, j) => (
              <button key={m.url} onClick={() => change(j)}>
                {m.video ? (
                  <video
                    src={m.url}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    onMouseEnter={(e) => e.currentTarget.play()}
                    onMouseLeave={(e) => e.currentTarget.pause()}
                  />
                ) : (
                  <img loading="lazy" src={m.url} alt={m.title} />
                )}
                <span>
                  {m.title} <Maximize2 size={17} />
                </span>
              </button>
            ))}
          </div>
          <div className="control">
            {[-1, 1].map((d) => (
              <button
                className="circle"
                aria-label={d < 0 ? "Назад" : "Вперёд"}
                key={d}
                onClick={() =>
                  rail.current?.scrollBy({
                    left: d * rail.current.clientWidth * 0.65,
                    behavior: "smooth",
                  })
                }
              >
                {d < 0 ? <ChevronLeft /> : <ChevronRight />}
              </button>
            ))}
          </div>
          {selected && (
            <Modal wide close={() => change(-1)} title={selected.title}>
              {selected.video ? (
                <video controls autoPlay playsInline src={selected.url} />
              ) : (
                <img alt={selected.title} src={selected.url} />
              )}
              <div className="control">
                <button onClick={() => move(-1)}>Назад</button>
                {i + 1} / {items.length}
                <button onClick={() => move(1)}>Вперёд</button>
              </div>
            </Modal>
          )}
        </>
      ) : (
        <a href={instagram} className="outline">
          Фото и видео в Instagram
        </a>
      )}
    </section>
  );
}
export default function Home() {
  const [data, set] = useState<Data>(initial),
    [loading, load] = useState(true),
    [error, err] = useState(""),
    [gear, select] = useState(0),
    [popup, show] = useState<{ slot?: Slot; group?: Group } | null>(null),
    [policy, see] = useState(false);
  const c = data.content;
  async function refresh() {
    try {
      set(await call());
      err("");
    } catch (e) {
      err((e as Error).message);
    } finally {
      load(false);
    }
  }
  useEffect(() => {
    refresh();
    const id = setInterval(() => {
      if (!document.hidden) refresh();
    }, 60000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    let clear = () => {},
      ended = false;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
      import("lenis"),
    ]).then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
      if (ended) return;
      gsap.registerPlugin(ScrollTrigger);
      const magnets = Array.from(
        document.querySelectorAll<HTMLElement>(
          ".mainCta,.headCta,.heroFoot .circle",
        ),
      );
      const move = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const el = e.currentTarget as HTMLElement,
          b = el.getBoundingClientRect();
        gsap.to(el, {
          x: (e.clientX - b.x - b.width / 2) * 0.085,
          y: (e.clientY - b.y - b.height / 2) * 0.14,
          duration: 0.2,
          overwrite: true,
        });
      };
      const reset = (e: PointerEvent) => {
        gsap.to(e.currentTarget, {
          x: 0,
          y: 0,
          duration: 0.35,
          overwrite: true,
        });
      };
      magnets.forEach((m) => {
        m.addEventListener("pointermove", move);
        m.addEventListener("pointerleave", reset);
      });
      const lenis = new Lenis({
        smoothWheel: false,
        autoRaf: true,
        anchors: true,
        prevent: (n) => n.tagName === "DIALOG",
      });
      const context = gsap.context(() => {
        gsap.fromTo(
          ".deep",
          { clipPath: "ellipse(100% 70% at 50% 100%)" },
          {
            clipPath: "ellipse(125% 140% at 50% 100%)",
            ease: "none",
            scrollTrigger: {
              trigger: "#movement",
              start: "top bottom",
              end: "top 30%",
              scrub: 0.4,
            },
          },
        );
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: "#movement",
            start: "top top",
            end: "+=120%",
            pin: true,
            scrub: 0.6,
          },
        });
        tl.fromTo(
          ".deep",
          { scale: 1.15, opacity: 0.45 },
          { opacity: 1, scale: 1, duration: 1 },
          0,
        );
        tl.to(".wordTrack", { yPercent: -75, ease: "none", duration: 3 }, 0);
        gsap.to(".back", {
          yPercent: 15,
          opacity: 0.38,
          scrollTrigger: {
            trigger: ".hero",
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        gsap.utils.toArray<HTMLElement>(".pad h2,.reveal").forEach((el) =>
          gsap.from(el, {
            y: 32,
            opacity: 0.15,
            duration: 0.68,
            scrollTrigger: { trigger: el, start: "top 96%" },
          }),
        );
        gsap.from(".masked", {
          clipPath: "inset(0 75% 0 0)",
          duration: 1.15,
          scrollTrigger: { trigger: ".masked", start: "top 90%" },
        });
      });
      clear = () => {
        context.revert();
        lenis.destroy();
        magnets.forEach((m) => {
          m.removeEventListener("pointermove", move);
          m.removeEventListener("pointerleave", reset);
        });
      };
    });
    return () => {
      ended = true;
      clear();
    };
  }, []);
  useEffect(() => {
    if (!loading)
      import("gsap/ScrollTrigger").then((m) => m.ScrollTrigger.refresh());
  }, [loading, gear, c.gallery.length]);
  useEffect(() => {
    if (loading || !data.signed) return;
    const key = new URLSearchParams(location.search).get("session");
    if (key) {
      const slot = data.slots.find(
        (t) => t.id === key && !t.closed && !t.mine?.length,
      );
      history.replaceState(null, "", "/#schedule");
      if (slot) show({ slot });
    }
  }, [loading, data]);
  const questions = [
    [
      "Как записаться на тренировку?",
      "Выберите направление и свободное время. Войдите в аккаунт, заполните данные участника и дождитесь подтверждения. Если мест нет, можно вступить в лист ожидания.",
    ],
    ["Можно ли заниматься без опыта?", c.beginners],
    ["Что необходимо взять с собой?", c.bring],
    [
      "Где проходят тренировки?",
      c.address ||
        "Адрес бассейна указан у каждой опубликованной тренировки в расписании.",
    ],
    ["Сколько стоят занятия?", c.prices],
    [
      "Как отменить запись?",
      "Войдите с того же аккаунта. В разделе «Расписание» откройте «Мои записи» и выберите «Отменить запись» до начала занятия.",
    ],
  ];
  return (
    <main>
      <Hero logo={c.logo} book={() => show({})} />
      <section id="movement">
        <Stage />
        <Mist />
        <div className="word">
          <div className="wordTrack">
            {["Техника", "Дисциплина", "Скорость", "Характер"].map((x) => (
              <h2 key={x}>
                {x}
                <span>.</span>
              </h2>
            ))}
          </div>
        </div>
      </section>
      <section id="team" className="pad paper split">
        <div>
          <div className="eyebrow">О команде</div>
          <h2>
            Больше, чем
            <br />
            плавание<span>.</span>
          </h2>
          <p>{c.about}</p>
          <p>
            Совершенствуй технику, развивай выносливость и открывай новые
            возможности в воде.
          </p>
        </div>
        <figure className="masked">
          <img
            loading="lazy"
            src={c.gallery.find((m) => !m.video)?.url || "/pool.webp"}
            alt="Плавание по дорожке"
          />
        </figure>
      </section>
      <section id="coach" className="pad split">
        <div>
          <div className="eyebrow">Илья Ельцов</div>
          <h2>
            Твой тренер.
            <br />
            <span>Твоё развитие.</span>
          </h2>
          {c.portrait && (
            <img
              className="portrait"
              src={c.portrait}
              loading="lazy"
              alt="Илья Ельцов"
            />
          )}
        </div>
        <div className="reveal">
          <h3>Илья Ельцов</h3>
          <p>
            {c.bio ||
              "Тренер и руководитель команды Evolution Swim Academy в Астане."}
          </p>
          {(
            [
              "philosophy",
              "approach",
              "experience",
              "qualifications",
              "awards",
            ] as const
          ).map(
            (k) =>
              c[k] && (
                <p key={k}>
                  <b>{contentLabels[k]}</b>
                  <br />
                  {c[k]}
                </p>
              ),
          )}
          <a href={instagram} className="textLink">
            Связаться с командой
          </a>
        </div>
      </section>
      <section id="equipment" className="pad split equipment">
        <Stage item={gear} />
        <div>
          <div className="eyebrow">Экипировка</div>
          <h2>
            Готов к<br />
            погружению<span>?</span>
          </h2>
          <div className="tabs">
            {equipment.map(([t], j) => (
              <button
                key={t}
                aria-pressed={gear === j}
                onClick={() => select(j)}
              >
                {t}
              </button>
            ))}
          </div>
          <p aria-live="polite">{equipment[gear][1]}</p>
        </div>
      </section>
      <section className="pad paper" id="training">
        <div className="eyebrow">Тренировки</div>
        <h2>
          Найди свой ритм<span>.</span>
        </h2>
        {data.groups.length ? (
          data.groups.map((g) => {
            const s = data.slots.find((s) => s.groupId === g.id && !s.closed);
            return (
              <details key={g.id}>
                <summary>
                  {g.program} · {g.title}
                  <Plus />
                </summary>
                <p>{g.description}</p>
                {g.requirements && <p>Подготовка — {g.requirements}</p>}
                {g.price && <p>{g.price}</p>}
                <p>
                  {s
                    ? "Ближайшее занятие — " + time(s)
                    : "Расписание уточняется."}
                </p>
                <button className="red" onClick={() => show({ group: g })}>
                  Записаться
                </button>
              </details>
            );
          })
        ) : (
          <div className="reveal">
            <p>
              Хочешь научиться плавать, улучшить технику или подготовиться к
              старту? Расскажи тренеру о своей цели и опыте, чтобы подобрать
              направление.
            </p>
            <a className="textLink" href={instagram}>
              Обсудить с тренером
            </a>
          </div>
        )}
      </section>
      <section className="pad paper" id="schedule">
        <div className="eyebrow">
          <CalendarDays size={18} />
          Расписание
        </div>
        <h2>
          Твоё время.
          <br />
          Твоя тренировка<span>.</span>
        </h2>
        <Schedule
          {...{ data, loading, error, refresh }}
          book={(slot) => show({ slot })}
        />
      </section>
      <Gallery content={c} />
      <section id="faq" className="pad paper split">
        <h2>
          Вопросы
          <br />и ответы<span>.</span>
        </h2>
        <div>
          {questions
            .filter((q) => q[1])
            .map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus />
                </summary>
                <p>{a}</p>
              </details>
            ))}
        </div>
      </section>
      <footer id="contacts" className="pad">
        <div className="eyebrow">Контакты</div>
        <h2>
          Астана, Казахстан<span>.</span>
        </h2>
        <p>Тренер Илья Ельцов</p>
        <div className="actions">
          <a className="textLink" href={instagram}>
            @evolutionswimacademy
          </a>
          {c.whatsapp && (
            <a className="textLink" href={"https://wa.me/" + c.whatsapp}>
              WhatsApp
            </a>
          )}
        </div>
        {c.address && (
          <>
            <p>{c.address}</p>
            <iframe
              loading="lazy"
              title="Карта бассейна"
              src={
                "https://maps.google.com/maps?output=embed&q=" +
                encodeURIComponent("Астана " + c.address)
              }
            />
          </>
        )}
        <div className="legal">
          <span>ESA — Эволюция начинается в воде.</span>
          <button onClick={() => see(true)}>Политика конфиденциальности</button>
          <a href="/admin">Вход для тренера</a>
          {data.signed ? (
            <button onClick={logout}>Выйти</button>
          ) : (
            <a href="/login">Мои записи</a>
          )}
        </div>
      </footer>
      {popup && (
        <BookingDialog
          {...{ data, loading, error, refresh, ...popup }}
          close={() => show(null)}
        />
      )}
      {policy && (
        <Modal title="Политика конфиденциальности" close={() => see(false)}>
          <Privacy content={c} />
        </Modal>
      )}
    </main>
  );
}
