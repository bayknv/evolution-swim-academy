import { z } from "zod";
import { type Store } from "./store";
import {
  person,
  group,
  session,
  content,
  type Group,
  type Full,
  type Booking,
  defaults,
} from "./model";
export class Issue extends Error {
  constructor(
    message: string,
    public code = 400,
  ) {
    super(message);
  }
}
export type Identity = { userId: string; email: string } | null;
const id = z.string().uuid(),
  rev = z.number().int().nonnegative();
const action = z.discriminatedUnion("op", [
  z.object({ op: z.literal("save"), data: session, rev }),
  z.object({
    op: z.literal("settings"),
    groups: z.array(group).max(80),
    content,
    rev,
  }),
  z.object({
    op: z.literal("users"),
    users: z.array(z.string().trim().email().toLowerCase()).max(25),
    rev,
  }),
  z.object({
    op: z.literal("book"),
    id,
    person,
    waiting: z.boolean(),
    at: z.string(),
    location: z.string(),
    groupId: id,
    duration: z.number(),
  }),
  z.object({ op: z.literal("cancel"), id, booking: id }),
  z.object({
    op: z.literal("present"),
    id,
    booking: id,
    attended: z.boolean(),
  }),
]);
const started = (s: Full) => Date.parse(s.at + "+05:00") <= Date.now();
const changed = "Данные изменились. Обновите страницу и проверьте выбор.";
const forbidden = () => new Issue("Нет доступа к этому разделу.", 403);
export async function roleFor(store: Store, user: Identity, owner?: string) {
  if (!user) return "";
  if (owner && user.email.toLowerCase() === owner.trim().toLowerCase())
    return "Владелец";
  const [row] = await store.rows("settings");
  return row && JSON.parse(row.payload).users.includes(user.email.toLowerCase())
    ? "Тренер"
    : "Участник";
}
export async function run(
  store: Store,
  user: Identity,
  owner?: string,
  body?: unknown,
  admin = false,
) {
  const role = await roleFor(store, user, owner),
    staff = ["Владелец", "Тренер"].includes(role);
  if (admin && !staff) throw forbidden();
  let op = body === undefined ? undefined : action.parse(body);
  if (op && !user) throw new Issue("Войдите для записи.", 401);
  if (op && !staff && op.op !== "book" && op.op !== "cancel") throw forbidden();
  for (let n = 0; n < 6; n++) {
    const rows = await store.rows(op ? "settings" : undefined);
    const cfg = rows.find((r) => r.key === "settings");
    const settings = cfg
      ? (JSON.parse(cfg.payload) as {
          groups: Group[];
          users: string[];
          content: typeof defaults;
        })
      : { groups: [] as Group[], users: [], content: defaults };
    const { groups, users, content: info } = settings,
      version = cfg?.rev || 0;
    if (!op) {
      const sessions = rows
        .filter((r) => r.key !== "settings")
        .map((r) => ({ ...(JSON.parse(r.payload) as Full), rev: r.rev }))
        .sort((a, b) => a.at.localeCompare(b.at));
      const slots = sessions
        .filter((s) => !started(s))
        .map(({ list, ...s }) => {
          const group = groups.find((g) => g.id === s.groupId)!;
          const mine = list.flatMap((b, i) =>
            b.user === user?.userId
              ? [{ id: b.id, waiting: i >= s.capacity }]
              : [],
          );
          return {
            ...s,
            group,
            free: Math.max(0, s.capacity - list.length),
            closed: s.state !== "Открыта" || !group.active,
            mine,
          };
        })
        .filter(
          (s) => s.mine.length || (s.group.active && s.state !== "Отменена"),
        );
      return {
        content: info,
        groups: admin ? groups : groups.filter((g) => g.active),
        slots,
        role,
        signed: !!user,
        rev: version,
        ...(admin ? { sessions, users: role === "Владелец" ? users : [] } : {}),
      };
    }
    if (op.op === "settings" || op.op === "users") {
      if (op.op === "users" && role !== "Владелец") throw forbidden();
      if (op.op === "settings") {
        const next = op.groups;
        if (
          new Set(next.map((g) => g.id)).size !== next.length ||
          groups.some((g) => !next.some((x) => x.id === g.id))
        )
          throw new Issue("Уберите группу из публикации вместо удаления.");
      }
      if (
        version !== op.rev ||
        !(await store.save({
          key: "settings",
          rev: version,
          payload: JSON.stringify(
            op.op === "users"
              ? { ...settings, users: op.users }
              : { ...settings, groups: op.groups, content: op.content },
          ),
        }))
      )
        throw new Issue(changed, 409);
      return { ok: true };
    }
    const key = op.op === "save" ? op.data.id : op.id;
    const [row] = await store.rows(key),
      v = row?.rev || 0;
    const old: Full | undefined = row ? JSON.parse(row.payload) : undefined;
    let s: Full,
      reply: Record<string, unknown> = { ok: true };
    if (op.op === "save") {
      if (op.rev !== v) throw new Issue(changed, 409);
      s = { ...op.data, list: old?.list || [] };
      if (!groups.some((g) => g.id === s.groupId))
        throw new Issue("Сначала сохраните группу.");
      if (!old && started(s))
        throw new Issue("Выберите будущее время по Астане.");
      if (old && s.capacity < Math.min(old.capacity, old.list.length))
        throw new Issue("Лимит меньше числа записавшихся.");
    } else {
      if (!old) throw new Issue(changed, 409);
      s = old;
      if (op.op === "book") {
        if (
          started(s) ||
          s.state !== "Открыта" ||
          !groups.find((g) => g.id === s.groupId)?.active
        )
          throw new Issue("Запись закрыта.", 409);
        const p = op.person;
        if (s.list.some((b) => b.user === user!.userId || b.phone === p.phone))
          throw new Issue("Вы уже записаны на эту тренировку.", 409);
        const waiting = s.list.length >= s.capacity;
        if (
          op.waiting !== waiting ||
          s.at !== op.at ||
          s.groupId !== op.groupId ||
          op.duration !== s.duration ||
          op.location !== s.location
        )
          throw new Issue(changed, 409);
        if (s.list.length >= s.capacity + 60)
          throw new Issue("Лист ожидания заполнен.");
        const b: Booking = {
          ...p,
          parent: p.age === "До 18 лет" ? p.parent : "",
          user: user!.userId,
          id: crypto.randomUUID(),
          created: new Date().toISOString(),
          attended: false,
        };
        s.list.push(b);
        reply = { ok: true, waiting, id: b.id, session: session.parse(s) };
      } else {
        const b = s.list.find((b) => b.id === op.booking);
        if (!b || (!staff && b.user !== user!.userId)) throw forbidden();
        if (op.op === "cancel") {
          if (started(s) && !staff) throw new Issue("Занятие уже началось.");
          s.list = s.list.filter((r) => r !== b);
        } else {
          if (s.list.indexOf(b) >= s.capacity || s.state === "Отменена")
            throw new Issue("Посещаемость доступна только для участников.");
          b.attended = op.attended;
        }
      }
    }
    if (await store.save({ key, rev: v, payload: JSON.stringify(s) }))
      return reply;
  }
  throw new Issue(changed, 409);
}
