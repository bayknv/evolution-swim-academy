import { z } from "zod";
export const instagram = "https://www.instagram.com/evolutionswimacademy/";
export const programs = [
  "Обучение плаванию",
  "Совершенствование техники",
  "Спортивное плавание",
  "Групповые тренировки",
  "Индивидуальные тренировки",
];
export const contentLabels = {
  about: "О команде",
  bio: "Биография",
  approach: "Подход к тренировкам",
  philosophy: "Философия тренера",
  experience: "Опыт",
  qualifications: "Квалификация",
  awards: "Достижения",
  address: "Адрес бассейна",
  whatsapp: "WhatsApp в международном формате",
  beginners: "Можно ли заниматься без опыта?",
  bring: "Что необходимо взять с собой?",
  prices: "Сколько стоят занятия?",
  privacy: "Дополнение к политике обработки данных",
};
export const levels = ["Без опыта", "Начальный", "Средний", "Продвинутый"];
export const ages = ["До 18 лет", "18 лет и старше"];
const phone = z
  .string()
  .trim()
  .max(26)
  .regex(/^\+?[\d ()-]+$/)
  .transform((s) => s.replace(/\D/g, "").replace(/^8(?=\d{10}$)/, "7"))
  .refine((s) => /^[1-9]\d{9,14}$/.test(s));
const name = z.string().trim().min(2).max(100);
const id = z.string().uuid();
const imagePath = z
  .string()
  .regex(/^\/api\/media\/[\da-f-]{36}$/)
  .or(z.literal(""));
export const content = z.object({
  ...(Object.fromEntries(
    Object.keys(contentLabels).map((k) => [k, z.string().trim().max(2500)]),
  ) as Record<keyof typeof contentLabels, z.ZodString>),
  whatsapp: phone.or(z.literal("")),
  portrait: imagePath,
  logo: imagePath,
  gallery: z
    .array(z.object({ url: imagePath, title: name, video: z.boolean() }))
    .max(45),
});
export type Content = z.infer<typeof content>;
export const defaults = content.parse({
  ...Object.fromEntries(Object.keys(contentLabels).map((k) => [k, ""])),
  about:
    "В Evolution Swim Academy мы работаем над тем, из чего складывается уверенное плавание. Учимся чувствовать опору в воде, держать ритм дыхания и сохранять технику до последнего метра. У каждого своя цель, а тренируемся мы вместе.",
  portrait: "",
  logo: "",
  gallery: [],
});
export const group = z.object({
  id,
  program: name,
  title: name,
  description: z.string().trim().max(550),
  requirements: z.string().trim().max(250),
  price: z.string().trim().max(60),
  active: z.boolean(),
});
export const session = z.object({
  id,
  groupId: id,
  at: z
    .string()
    .regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/)
    .refine(
      (s) =>
        !isNaN(Date.parse(s + "Z")) &&
        new Date(s + "Z").toISOString().startsWith(s),
    ),
  location: name,
  duration: z.number().int().min(5).max(480),
  capacity: z.number().int().min(1).max(100),
  state: z.enum(["Открыта", "Закрыта", "Отменена"]),
});
export const person = z
  .object({
    name: name.regex(/^[\p{L}’'\-]+(?:\s+[\p{L}’'\-]+)+$/u),
    age: z.enum(["До 18 лет", "18 лет и старше"]),
    level: z.enum(["Без опыта", "Начальный", "Средний", "Продвинутый"]),
    phone,
    parent: phone.or(z.literal("")),
    comment: z.string().trim().max(300),
    consent: z.literal(true),
  })
  .refine((p) => p.age !== ages[0] || !!p.parent);
export type Person = z.infer<typeof person>;
export type Group = z.infer<typeof group>;
export type Session = z.infer<typeof session>;
export type Booking = Person & {
  id: string;
  user: string;
  created: string;
  attended: boolean;
};
export type Full = Session & { list: Booking[] };
export type Slot = Session & {
  free: number;
  group: Group;
  mine?: { id: string; waiting: boolean }[];
  closed: boolean;
  rev: number;
};
export type Data = {
  groups: Group[];
  slots: Slot[];
  content: Content;
  signed: boolean;
  role: string;
  rev: number;
};
export type AdminData = Data & {
  users: string[];
  sessions: (Full & { rev: number })[];
};
export const initial: Data = {
  groups: [],
  slots: [],
  content: defaults,
  signed: false,
  role: "",
  rev: 0,
};
export const day = (n = 0) =>
  new Date(Date.now() + 18000000 + n * 86400000).toISOString().slice(0, 10);
export const fmt = (
  s: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" },
) =>
  new Date(s.slice(0, 10) + "T12:00Z").toLocaleDateString("ru-RU", {
    ...options,
    timeZone: "UTC",
  });
export const time = (s: Session) =>
  fmt(s.at) + " · " + s.at.slice(11) + " · " + s.duration + " мин";
export const label = (s: Slot) =>
  s.closed
    ? "Запись закрыта"
    : s.free === 0
      ? "Мест нет"
      : s.free <= 3
        ? "Осталось мало мест"
        : "Есть места";
export async function call(body?: unknown, admin = false) {
  const r = await fetch("/api/esa" + (admin ? "?admin=1" : ""), {
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  }).catch(() => {
    throw Error("Нет связи с сервером. Проверьте подключение.");
  });
  const result: any = await r.json().catch(() => null);
  if (!r.ok || !result)
    throw Error(
      result?.error || "Сервис временно недоступен. Попробуйте ещё раз.",
    );
  return result;
}
