"use client";
import { useState, useEffect } from "react";
import {
  AdminData,
  Group,
  Session,
  Content,
  time,
  contentLabels,
  programs,
  call,
} from "@/lib/model";
import { signInPath, logout } from "../paths";
import { Modal } from "../register";
import { Plus, Download, RefreshCw } from "lucide-react";
import "./admin.css";
type Edit = Session & { rev: number };
function download(lines: string[][]) {
  const file = lines
    .map((line) =>
      line
        .map(
          (s) =>
            '"' +
            (/^[\s]*[=+@-]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + file], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "ESA-участники.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
export default function Admin() {
  const [d, set] = useState<AdminData>(),
    [busy, wait] = useState(false),
    [issue, msg] = useState(""),
    [success, say] = useState(""),
    [tab, select] = useState(0),
    [edit, open] = useState<Edit>(),
    [query, q] = useState(""),
    [filter, f] = useState(""),
    [which, choose] = useState(""),
    [guests, users] = useState(""),
    [dirty, mark] = useState(false);
  async function sync(body?: unknown) {
    wait(true);
    msg("");
    say("");
    try {
      if (body) {
        await call(body, true);
        open(undefined);
        say("Сохранено.");
      }
      const data = (await call(undefined, true)) as AdminData;
      set(data);
      users(data.users.join("\n"));
      mark(false);
    } catch (e) {
      msg((e as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    sync();
  }, []);
  useEffect(() => {
    function before(e: BeforeUnloadEvent) {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty]);
  async function upload(
    file: File | undefined,
    key: "portrait" | "gallery" | "logo",
  ) {
    if (!file || !d) return;
    if (file.size > 22000000) return msg("Максимальный размер файла — 22 МБ.");
    wait(true);
    msg("");
    try {
      const r = await fetch("/api/media/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ size: file.size, mime: file.type }),
      });
      if (!r.ok) throw Error();
      const { url, signedUrl } = await r.json();
      const form = new FormData();
      form.append("cacheControl", "3600");
      form.append("", file);
      const result = await fetch(signedUrl, {
        method: "PUT",
        body: form,
        headers: { "x-upsert": "false" },
      });
      if (!result.ok) throw Error();
      update(
        key === "gallery"
          ? {
              gallery: [
                ...d.content.gallery,
                {
                  url,
                  title: "Тренировка ESA",
                  video: file.type.startsWith("video"),
                },
              ],
            }
          : { [key]: url },
      );
      say("Файл загружен. Сохраните изменения для публикации.");
    } catch {
      msg("Не удалось загрузить файл. Проверьте формат и подключение.");
    } finally {
      wait(false);
    }
  }
  function update(value: Partial<Content>) {
    if (d) {
      set({ ...d, content: { ...d.content, ...value } });
      mark(true);
    }
  }
  function groups(values: Group[]) {
    if (d) {
      set({ ...d, groups: values });
      mark(true);
    }
  }
  const changed = () => !dirty || confirm("Отменить несохранённые изменения?");
  const note = (
    <>
      {issue && <p role="alert">{issue}</p>}
      <span role="status">{busy ? "Загрузка…" : success}</span>
    </>
  );
  if (!d)
    return (
      <main className="admin paper">
        <a href="/">На сайт ESA</a>
        <h2>Панель тренера</h2>
        {note}
        {issue && (
          <div className="actions">
            <a className="red" href={signInPath("/admin")} target="_top">
              Войти по почте
            </a>
            <button onClick={() => sync()}>Повторить</button>
          </div>
        )}
      </main>
    );
  const tabs = [
    "Расписание",
    "Группы",
    "Участники",
    "Контент",
    ...(d.role === "Владелец" ? ["Доступ"] : []),
  ];
  const groupName = (g: string) =>
    d.groups.find((v) => v.id === g)?.title || "";
  const list = d.sessions
    .flatMap((s) =>
      s.list.map((b, i) => ({
        b,
        s,
        status:
          s.state === "Отменена"
            ? "Отменена"
            : i >= s.capacity
              ? "Ожидание"
              : b.attended
                ? "Посетил"
                : "Записан",
      })),
    )
    .filter(
      ({ b, s, status }) =>
        (!which || s.id === which) &&
        (!filter || status === filter) &&
        (b.name + " " + b.phone + " " + groupName(s.groupId))
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  const field = (key: keyof Edit, title: string, type = "text") => (
    <label>
      {title}
      <input
        type={type}
        value={edit?.[key] ?? ""}
        onChange={(e) =>
          open({
            ...edit!,
            [key]: type === "number" ? +e.target.value : e.target.value,
          })
        }
      />
    </label>
  );
  const fileField = (field: "portrait" | "gallery" | "logo", title: string) => (
    <label>
      {title}
      <input
        type="file"
        accept={
          "image/png,image/jpeg,image/webp" +
          (field === "gallery" ? ",video/mp4,video/webm" : "")
        }
        onChange={(e) => upload(e.target.files?.[0], field)}
      />
      {field !== "gallery" && d.content[field] && (
        <button
          type="button"
          className="textLink"
          onClick={() => update({ [field]: "" })}
        >
          Убрать изображение
        </button>
      )}
    </label>
  );
  return (
    <main className="admin paper">
      <div className="row">
        <a href="/">Evolution Swim Academy</a>
        <button onClick={logout}>Выйти</button>
        <div className="control">
          {d.role}
          <button
            className="circle"
            title="Обновить данные"
            onClick={() => changed() && sync()}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>
      <h2>
        Панель тренера<span>.</span>
      </h2>
      <div className="adminNav">
        {tabs.map((v, i) => (
          <button
            key={i}
            aria-pressed={tab === i}
            disabled={busy}
            onClick={() => {
              if (tab !== i && changed()) {
                if (dirty) sync();
                select(i);
                msg("");
                say("");
              }
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="feedback">{note}</div>
      <fieldset disabled={busy}>
        {tab === 0 && (
          <>
            <div className="row">
              <h3>Тренировки</h3>
              <button
                className="red"
                onClick={() =>
                  d.groups.length
                    ? open({
                        id: crypto.randomUUID(),
                        groupId: d.groups[0].id,
                        at: "",
                        location: d.content.address,
                        duration: 60,
                        capacity: 1,
                        state: "Закрыта",
                        rev: 0,
                      })
                    : select(1)
                }
              >
                <Plus size={19} />
                {d.groups.length ? "Добавить тренировку" : "Создать группу"}
              </button>
            </div>
            <p>Все даты и время указаны по Астане.</p>
            {d.sessions.map((s) => (
              <div className="event" key={s.id}>
                <div>
                  <b>
                    {time(s)} · {groupName(s.groupId)}
                  </b>
                  <br />
                  {s.location} · {s.state}
                  <br />
                  Участники {Math.min(s.list.length, s.capacity)} / {s.capacity}{" "}
                  · Ожидают {Math.max(0, s.list.length - s.capacity)}
                </div>
                <button
                  className="textLink"
                  onClick={() => {
                    choose(s.id);
                    select(2);
                    q("");
                    f("");
                  }}
                >
                  Список
                </button>
                <button className="textLink" onClick={() => open(s)}>
                  Изменить
                </button>
                {s.state !== "Отменена" && (
                  <button
                    onClick={() =>
                      confirm(
                        "Отменить тренировку? Участникам нужно сообщить об отмене самостоятельно.",
                      ) &&
                      sync({
                        op: "save",
                        data: { ...s, state: "Отменена" },
                        rev: s.rev,
                      })
                    }
                  >
                    Отменить
                  </button>
                )}
              </div>
            ))}
            {edit && (
              <Modal
                title={edit.rev ? "Изменение тренировки" : "Новая тренировка"}
                close={() => {
                  open(undefined);
                  msg("");
                }}
              >
                <label>
                  Группа
                  <select
                    value={edit.groupId}
                    onChange={(e) => open({ ...edit, groupId: e.target.value })}
                  >
                    {d.groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title} · {g.program}
                      </option>
                    ))}
                  </select>
                </label>
                {field("at", "Дата и время по Астане", "datetime-local")}
                {field("location", "Бассейн и адрес")}
                {field("duration", "Продолжительность в минутах", "number")}
                {field("capacity", "Лимит участников", "number")}
                <label>
                  Запись
                  <select
                    value={edit.state}
                    onChange={(e) =>
                      open({
                        ...edit,
                        state: e.target.value as Session["state"],
                      })
                    }
                  >
                    {["Открыта", "Закрыта", "Отменена"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                {note}
                <button
                  className="red"
                  disabled={busy}
                  onClick={() =>
                    sync({ op: "save", data: edit, rev: edit.rev })
                  }
                >
                  Сохранить
                </button>
              </Modal>
            )}
          </>
        )}
        {tab === 1 && (
          <>
            <datalist id="programs">
              {programs.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </datalist>
            {d.groups.map((g, i) => (
              <details key={g.id} open={true}>
                <summary>
                  {g.title || "Новая группа"} ·{" "}
                  {g.active ? "На сайте" : "Скрыта"}
                </summary>
                {(
                  [
                    "title",
                    "program",
                    "description",
                    "requirements",
                    "price",
                  ] as const
                ).map((k, j) => (
                  <label key={k}>
                    {
                      [
                        "Название группы",
                        "Направление",
                        "Описание",
                        "Требования к подготовке",
                        "Стоимость",
                      ][j]
                    }
                    <input
                      list={k === "program" ? "programs" : undefined}
                      value={g[k]}
                      onChange={(e) =>
                        groups(
                          d.groups.map((v) =>
                            v.id === g.id ? { ...v, [k]: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
                <label className="check">
                  <input
                    type="checkbox"
                    checked={g.active}
                    onChange={(e) =>
                      groups(
                        d.groups.map((v) =>
                          v.id === g.id
                            ? { ...v, active: e.target.checked }
                            : v,
                        ),
                      )
                    }
                  />
                  Опубликовать группу и её расписание
                </label>
              </details>
            ))}
            <button
              className="textLink"
              onClick={() =>
                groups([
                  ...d.groups,
                  {
                    id: crypto.randomUUID(),
                    title: "",
                    program: "",
                    description: "",
                    requirements: "",
                    price: "",
                    active: false,
                  },
                ])
              }
            >
              Добавить группу
            </button>
          </>
        )}
        {tab === 2 && (
          <>
            <div className="filters">
              <input
                placeholder="Имя, телефон или группа"
                aria-label="Поиск"
                value={query}
                onChange={(e) => q(e.target.value)}
              />
              <select
                aria-label="Тренировка"
                value={which}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Все тренировки</option>
                {d.sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {time(s)} · {groupName(s.groupId)}
                  </option>
                ))}
              </select>
              <select
                aria-label="Статус"
                value={filter}
                onChange={(e) => f(e.target.value)}
              >
                <option value="">Все статусы</option>
                {["Записан", "Посетил", "Ожидание", "Отменена"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </div>
            <div className="row">
              <p>
                В выборке {list.length} · Посетили{" "}
                {
                  list.filter((r) => r.b.attended && r.status === "Посетил")
                    .length
                }{" "}
                · В очереди {list.filter((r) => r.status === "Ожидание").length}
              </p>
              <button
                className="red"
                onClick={() =>
                  download([
                    [
                      "Занятие",
                      "Группа",
                      "Имя",
                      "Телефон",
                      "Представитель",
                      "Возраст",
                      "Уровень",
                      "Комментарий",
                      "Статус",
                    ],
                    ...list.map(({ s, b, status }) => [
                      s.at,
                      groupName(s.groupId),
                      b.name,
                      b.phone,
                      b.parent,
                      b.age,
                      b.level,
                      b.comment,
                      status,
                    ]),
                  ])
                }
              >
                <Download size={18} />
                Скачать CSV
              </button>
            </div>
            {list.map(({ b, s, status }) => (
              <div className="event" key={b.id}>
                <div>
                  <b>
                    {b.name} · {status}
                  </b>
                  <br />
                  {time(s)} · {groupName(s.groupId)}
                  <br />+{b.phone} {b.parent && " · Представитель +" + b.parent}
                  <br />
                  {b.age} · {b.level}
                  <br />
                  {b.comment}
                </div>
                {["Записан", "Посетил"].includes(status) && (
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={b.attended}
                      onChange={(e) =>
                        sync({
                          op: "present",
                          id: s.id,
                          booking: b.id,
                          attended: e.target.checked,
                        })
                      }
                    />
                    Посетил
                  </label>
                )}
                <button
                  className="textLink"
                  onClick={() =>
                    confirm("Удалить запись участника?") &&
                    sync({ op: "cancel", id: s.id, booking: b.id })
                  }
                >
                  Удалить запись
                </button>
              </div>
            ))}
          </>
        )}
        {tab === 3 && (
          <>
            <p>
              Заполните подтверждённые сведения. Пустые поля будут скрыты. Для
              публикации фотографий и видео убедитесь, что у команды есть
              разрешение.
            </p>
            {fileField("logo", "Логотип для тёмного фона")}
            {fileField("portrait", "Портрет тренера")}
            {fileField(
              "gallery",
              "Добавить фото или видео в галерею (до 22 МБ)",
            )}
            {d.content.gallery.map((m, i) => (
              <div key={m.url} className="control">
                <label>
                  Подпись {i + 1}
                  <input
                    value={m.title}
                    onChange={(e) =>
                      update({
                        gallery: d.content.gallery.map((t) =>
                          t.url === m.url ? { ...m, title: e.target.value } : t,
                        ),
                      })
                    }
                  />
                </label>
                <button
                  onClick={() =>
                    update({
                      gallery: d.content.gallery.filter((t) => t.url !== m.url),
                    })
                  }
                >
                  Убрать
                </button>
              </div>
            ))}
            {(Object.keys(contentLabels) as (keyof typeof contentLabels)[]).map(
              (k) => (
                <label key={k}>
                  {contentLabels[k]}
                  <textarea
                    value={d.content[k]}
                    onChange={(e) => update({ [k]: e.target.value })}
                  />
                </label>
              ),
            )}
          </>
        )}
        {(tab === 1 || tab === 3) && (
          <div className="savebar">
            <button
              className="red"
              onClick={() =>
                sync({
                  op: "settings",
                  rev: d.rev,
                  content: d.content,
                  groups: d.groups,
                })
              }
            >
              Сохранить изменения
            </button>
            {dirty && "Есть несохранённые изменения"}
          </div>
        )}
        {tab === 4 && (
          <>
            <p>
              Добавляйте только уполномоченных сотрудников. Тренеры смогут
              видеть контакты участников, управлять занятиями, выгрузкой и
              материалами сайта. Доступ к закрытому сайту настраивается
              отдельно.
            </p>
            <label>
              Электронная почта сотрудников, по одному адресу на строке
              <textarea
                rows={6}
                value={guests}
                onChange={(e) => {
                  users(e.target.value);
                  mark(true);
                }}
              />
            </label>
            <button
              className="red"
              onClick={() =>
                sync({
                  op: "users",
                  rev: d.rev,
                  users: guests
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            >
              Сохранить доступ
            </button>
          </>
        )}
      </fieldset>
    </main>
  );
}
