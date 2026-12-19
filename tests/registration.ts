import { DatabaseSync } from "node:sqlite";

import assert from "node:assert/strict";
import { run } from "../lib/server";
import type { Store, Row } from "../lib/store";
import { day, defaults } from "../lib/model";
const db = new DatabaseSync(":memory:");
db.exec(
  "create table esa_data(key text primary key,rev integer not null,payload text not null)",
);
const DB = {
  prepare(sql: string) {
    let args: any[] = [];
    const s = db.prepare(sql);
    return {
      bind(...a: any[]) {
        args = a;
        return this;
      },
      async all() {
        return { results: s.all(...args) };
      },
      async run() {
        return { meta: { changes: s.run(...args).changes } };
      },
    };
  },
};
const store: Store = {
  async rows(key) {
    return (
      await (
        key
          ? DB.prepare("SELECT * FROM esa_data WHERE key=?").bind(key)
          : DB.prepare("SELECT * FROM esa_data")
      ).all()
    ).results as unknown as Row[];
  },
  async save({ key, payload, rev }) {
    const stmt = rev
      ? DB
          .prepare(
            "UPDATE esa_data SET payload=?,rev=rev+1 WHERE key=? AND rev=?",
          )
          .bind(payload, key, rev)
      : DB
          .prepare(
            "INSERT OR IGNORE INTO esa_data (key,rev,payload) VALUES (?,1,?)",
          )
          .bind(key, payload);
    return (await stmt.run()).meta.changes === 1;
  },
};
const account = (n: number) => ({
  userId: "user" + n,
  email: "test" + n + "@example.invalid",
});
const use = (n: number, op?: unknown, admin = false) =>
  run(
    store,
    n < 0 ? null : account(n),
    account(0).email,
    op,
    admin,
  ) as Promise<any>;
const group = {
  id: crypto.randomUUID(),
  program: "Тестовое направление",
  title: "Тестовая группа",
  active: true,
  description: "",
  price: "",
  requirements: "",
};
const s = {
  id: crypto.randomUUID(),
  groupId: group.id,
  location: "Тестовый бассейн",
  at: day(1) + "T15:00",
  capacity: 1,
  duration: 45,
  state: "Открыта",
};
const book = (n: number, waiting = false) => ({
  op: "book",
  ...s,
  waiting,
  person: {
    name: "Тестовый Участник",
    phone: "7000000000" + n,
    age: "18 лет и старше",
    level: "Средний",
    comment: "Проверка",
    parent: "",
    consent: true,
  },
});
await assert.rejects(use(-1, book(1)));
await assert.rejects(use(1, undefined, true));
await assert.rejects(use(1, { op: "users", users: [], rev: 0 }));
await use(0, { op: "settings", groups: [group], content: defaults, rev: 0 });
await use(0, { op: "users", users: [account(4).email], rev: 1 });
await assert.rejects(use(4, { op: "users", users: [], rev: 2 }));
await use(4, { op: "save", data: s, rev: 0 });
await assert.rejects(
  use(1, { ...book(1), person: { ...book(1).person, consent: false } }),
);
await assert.rejects(
  use(1, { ...book(1), person: { ...book(1).person, age: "До 18 лет" } }),
);
await assert.rejects(use(1, { ...book(1), at: "2020-01-01T10:00" }));
const race = await Promise.allSettled([use(1, book(1)), use(2, book(2))]);
assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
const first = race.findIndex((r) => r.status === "fulfilled") + 1,
  second = 3 - first;
const mine = (await use(first)).slots[0].mine[0];
await assert.rejects(use(first, book(first, true)));
await assert.rejects(use(second, book(first, true)));
assert.equal((await use(second, book(second, true))).waiting, true);
const pub = JSON.stringify(await use(-1));
assert.ok(
  !pub.includes("700000") &&
    !pub.includes("example.invalid") &&
    !pub.includes("Тестовый Участник") &&
    !pub.includes(mine.id),
);
const cancel = { op: "cancel", id: s.id, booking: mine.id };
await assert.rejects(use(second, cancel));
await use(first, cancel);
const promoted = (await use(second)).slots[0].mine[0];
assert.equal(promoted.waiting, false);
await use(4, { op: "present", id: s.id, booking: promoted.id, attended: true });
const session = (await use(0, undefined, true)).sessions[0];
assert.equal(session.list[0].attended, true);
await assert.rejects(use(0, { op: "save", data: s, rev: 1 }));
await use(0, {
  op: "save",
  data: { ...s, state: "Отменена" },
  rev: session.rev,
});
assert.equal((await use(-1)).slots.length, 0);
await assert.rejects(use(3, book(3)));
console.log(
  "OK: роли, вход, валидация, согласие, конкурентная запись, дубли, приватность, очередь, отмена, посещаемость, конфликты версий.",
);
db.close();
