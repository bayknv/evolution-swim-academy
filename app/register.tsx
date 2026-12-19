"use client";
import { useState, useEffect, useRef, ReactNode } from "react";
import { useForm } from "react-hook-form";
import {
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  CalendarDays,
} from "lucide-react";
import {
  Data,
  Slot,
  Group,
  day,
  fmt,
  call,
  person,
  label,
  ages,
  levels,
  Content,
  time,
  instagram,
  Person,
} from "@/lib/model";
import { signInPath } from "./paths";
type Props = {
  data: Data;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
};
export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [title]);
  return (
    <dialog
      data-lenis-prevent
      ref={ref}
      className={wide ? "viewer" : "paper"}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="dialogHead">
        <h3>{title}</h3>
        <button aria-label="Закрыть" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Privacy({ content }: { content: Content }) {
  return (
    <div className="privacy">
      <p>
        Evolution Swim Academy использует имя, возрастную категорию, уровень
        подготовки, телефон, комментарий и идентификатор аккаунта для
        организации занятий, связи и учёта посещаемости. Для участника младше 18
        лет нужен контакт законного представителя. Не указывайте медицинские
        сведения.
      </p>
      <p>
        Данные доступны только уполномоченным сотрудникам. При отмене
        индивидуальной записи данные этой заявки удаляются. Для исправления или
        удаления остальных сведений обратитесь в{" "}
        <a href={instagram}>аккаунт команды</a>.
      </p>
      <p>{content.privacy}</p>
    </div>
  );
}
function Empty() {
  return (
    <div className="empty">
      <b>Новые занятия пока не опубликованы</b>
      <p>Уточните ближайшие даты у тренера.</p>
      <a className="textLink" href={instagram}>
        Написать в Instagram
      </a>
    </div>
  );
}
function Entry({ s }: { s: Slot }) {
  return (
    <div>
      <b>{time(s)}</b>
      <div>
        {s.group.program} · {s.group.title}
      </div>
      <div>{s.location}</div>
      {s.group.price && <div>{s.group.price}</div>}
    </div>
  );
}
export function Schedule({
  data,
  loading,
  error,
  refresh,
  book,
}: Props & { book: (s: Slot) => void }) {
  const [offset, shift] = useState(0),
    [index, pick] = useState(0),
    [busy, wait] = useState(false),
    [message, msg] = useState("");
  const selected = day(offset + index),
    sessions = data.slots.filter((s) => s.at.startsWith(selected)),
    mine = data.slots.filter((s) => s.mine?.length);
  async function cancel(s: Slot) {
    if (!confirm("Отменить запись на " + time(s) + "?")) return;
    wait(true);
    try {
      await call({ op: "cancel", id: s.id, booking: s.mine![0].id });
      msg("Запись отменена.");
      await refresh();
    } catch (e) {
      msg((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="schedule">
      <div className="row">
        <h3>{fmt(selected, { month: "long", year: "numeric" })}</h3>
        <div className="control">
          <span>Время Астаны</span>
          <button
            aria-label="Предыдущая неделя"
            className="circle"
            disabled={!offset}
            onClick={() => shift(offset - 7)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Следующая неделя"
            className="circle"
            onClick={() => shift(offset + 7)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="days">
        {Array.from({ length: 7 }, (_, j) => {
          const d = day(offset + j);
          return (
            <button
              key={d}
              aria-label={fmt(d)}
              aria-pressed={j === index}
              onClick={() => pick(j)}
            >
              {fmt(d, { weekday: "short" })}
              <strong>{+d.slice(-2)}</strong>
              {data.slots.some((s) => s.at.startsWith(d)) && <i />}
            </button>
          );
        })}
      </div>
      {loading ? (
        <p>Загружаем расписание…</p>
      ) : error ? (
        <p role="alert">
          {error} <button onClick={refresh}>Повторить</button>
        </p>
      ) : sessions.length ? (
        sessions.map((s) => (
          <div className="event" key={s.id}>
            <Entry s={s} />
            <div>
              {label(s)}
              <br />
              {!s.closed && "Свободно мест — " + s.free}
            </div>
            <button
              className="red"
              disabled={s.closed || !!s.mine?.length}
              onClick={() => book(s)}
            >
              {s.mine?.length
                ? "В моих записях"
                : s.closed
                  ? "Запись закрыта"
                  : s.free
                    ? "Записаться"
                    : "В лист ожидания"}
            </button>
          </div>
        ))
      ) : data.slots.length ? (
        <p>
          На этот день занятий нет.{" "}
          <button
            className="textLink"
            onClick={() => {
              const n = Math.round(
                (Date.parse(data.slots[0].at.slice(0, 10)) -
                  Date.parse(day())) /
                  86400000,
              );
              pick(n % 7);
              shift(n - (n % 7));
            }}
          >
            К ближайшему занятию
          </button>
        </p>
      ) : (
        <Empty />
      )}
      {mine.length > 0 && (
        <details open>
          <summary>Мои записи</summary>
          {mine.map((s) => (
            <div className="event" key={s.id}>
              <Entry s={s} />
              <strong>
                {s.state === "Отменена"
                  ? "Тренировка отменена"
                  : s.mine![0].waiting
                    ? "В листе ожидания"
                    : "Запись подтверждена"}
              </strong>
              <button
                disabled={busy}
                className="textLink"
                onClick={() => cancel(s)}
              >
                Отменить запись
              </button>
            </div>
          ))}
        </details>
      )}
      <div role="status">{message}</div>
    </div>
  );
}
type Form = {
  name: string;
  age: string;
  level: string;
  phone: string;
  parent: string;
  comment: string;
  consent: boolean;
};
export function BookingDialog({
  data,
  loading,
  error,
  refresh,
  slot,
  group,
  close,
}: Props & { slot?: Slot; group?: Group; close: () => void }) {
  const [step, go] = useState(slot ? 3 : group ? 2 : 1),
    [g, choose] = useState(group || slot?.group),
    [s, select] = useState(slot),
    [issue, msg] = useState(""),
    [sent, save] = useState<Person>(),
    [busy, wait] = useState(false),
    [waiting, queue] = useState(false);
  const { register, watch, getValues } = useForm<Form>({
    defaultValues: {
      name: "",
      age: "",
      phone: "",
      parent: "",
      comment: "",
      level: "",
      consent: false,
    },
  });
  const minor = watch("age") === ages[0];
  const titles = [
    "Выберите направление",
    "Выберите дату и время",
    "Данные участника",
    "Проверьте данные",
    waiting ? "Вы в листе ожидания" : "Вы успешно записались на тренировку!",
  ];
  const slots = data.slots.filter((t) => t.groupId === g?.id && !t.closed);
  function next(n: number) {
    msg("");
    go(n);
  }
  async function submit() {
    if (!watch("consent"))
      return msg("Подтвердите согласие на обработку данных.");
    wait(true);
    msg("");
    try {
      const res = await call({
        op: "book",
        id: s!.id,
        person: sent,
        waiting: !s!.free,
        at: s!.at,
        location: s!.location,
        duration: s!.duration,
        groupId: s!.groupId,
      });
      queue(res.waiting);
      select({ ...s!, ...res.session });
      next(5);
      refresh();
    } catch (e) {
      msg((e as Error).message);
      refresh();
    } finally {
      wait(false);
    }
  }
  return (
    <Modal
      title={titles[step - 1]}
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="steps" aria-label={"Шаг " + step + " из 5"}>
        {[1, 2, 3, 4, 5].map((j) => (
          <i key={j} className={step >= j ? "active" : ""} />
        ))}
      </div>
      {step < 3 && (loading || error) ? (
        <p>
          {error || "Загрузка…"}{" "}
          {error && (
            <button className="textLink" onClick={refresh}>
              Повторить
            </button>
          )}
        </p>
      ) : step === 1 ? (
        data.groups.length ? (
          data.groups.map((v) => (
            <button
              className="option"
              key={v.id}
              onClick={() => {
                choose(v);
                next(2);
              }}
            >
              <span>
                <b>{v.program}</b>
                <br />
                {v.title} {v.requirements}
              </span>
              <ChevronRight />
            </button>
          ))
        ) : (
          <Empty />
        )
      ) : (
        step === 2 && (
          <>
            <b>{g?.program}</b>
            <p>Время Астаны</p>
            {slots.length ? (
              slots.map((t) => (
                <button
                  key={t.id}
                  disabled={!!t.mine?.length}
                  className="option"
                  onClick={() => {
                    select(t);
                    next(3);
                  }}
                >
                  <Entry s={t} />
                  <span>
                    {t.mine?.length
                      ? "Уже записаны"
                      : t.free
                        ? label(t) + " · " + t.free
                        : "В лист ожидания"}
                  </span>
                </button>
              ))
            ) : (
              <Empty />
            )}
          </>
        )
      )}
      {step > 2 && s && (
        <aside>
          <CalendarDays />
          <Entry s={s} />
        </aside>
      )}
      {step === 3 &&
        (!data.signed ? (
          <a
            className="red"
            target="_top"
            href={signInPath("/?session=" + s?.id + "#schedule")}
          >
            Войти по почте
          </a>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = person.safeParse({
                ...getValues(),
                parent: minor ? getValues("parent") : "",
                consent: true,
              });
              if (!parsed.success) {
                const field = parsed.error.issues[0].path[0];
                msg(
                  field === "name"
                    ? "Укажите имя и фамилию буквами."
                    : field === "age" || field === "level"
                      ? "Укажите возрастную категорию и уровень подготовки."
                      : field === "comment"
                        ? "Комментарий не должен превышать 300 символов."
                        : "Проверьте номера телефонов. Укажите от 10 до 15 цифр, включая код страны.",
                );
                return;
              }
              save(parsed.data);
              next(4);
            }}
          >
            <label>
              Имя и фамилия
              <input
                autoComplete="name"
                maxLength={100}
                {...register("name")}
              />
            </label>
            <label>
              Возрастная категория
              <select {...register("age")}>
                <option value="">Выберите категорию</option>
                {ages.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <label>
              Уровень подготовки
              <select {...register("level")}>
                <option value="">Выберите уровень</option>
                {levels.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <label>
              Номер телефона
              <input
                autoComplete="tel"
                placeholder="+7"
                type="tel"
                {...register("phone")}
              />
            </label>
            {minor && (
              <label>
                Телефон родителя или законного представителя
                <input type="tel" {...register("parent")} />
              </label>
            )}
            <label>
              Комментарий (необязательно)
              <textarea maxLength={300} {...register("comment")} />
            </label>
            <button className="red">Проверить данные</button>
          </form>
        ))}
      {step === 4 && sent && (
        <>
          <p>
            <b>{sent.name}</b>
            <br />
            {sent.age} · {sent.level}
            <br />+{sent.phone}
            {sent.parent && (
              <>
                <br />
                Представитель +{sent.parent}
              </>
            )}
            <br />
            {sent.comment}
          </p>
          <details>
            <summary>Политика конфиденциальности</summary>
            <Privacy content={data.content} />
          </details>
          <label className="check">
            <input type="checkbox" {...register("consent")} />
            {minor
              ? "Я родитель или законный представитель и даю согласие на обработку персональных данных"
              : "Даю согласие на обработку персональных данных"}
          </label>
          <button disabled={busy} className="red" onClick={submit}>
            {busy
              ? "Отправляем…"
              : s?.free
                ? "Подтвердить запись"
                : "Вступить в лист ожидания"}
          </button>
        </>
      )}
      {step === 5 && (
        <>
          <p>
            {waiting
              ? "Когда освободится место, статус обновится автоматически. "
              : ""}
            Проверить статус и отменить запись можно в разделе «Мои записи».
          </p>
          <a onClick={close} className="red" href="#schedule">
            <Check />К расписанию
          </a>
        </>
      )}
      {issue && <p role="alert">{issue}</p>}
      {step > 1 && step < 5 && (
        <button
          disabled={busy}
          className="backBtn"
          onClick={() => next(step - 1)}
        >
          Назад
        </button>
      )}
    </Modal>
  );
}
