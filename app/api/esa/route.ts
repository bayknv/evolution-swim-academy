import { identity } from "@/lib/auth";
import { run, Issue } from "@/lib/server";
import { storage } from "@/lib/store";
import { ZodError } from "zod";
export const dynamic = "force-dynamic";
async function request(req: Request) {
  const url = new URL(req.url);
  const send = (data: unknown, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
    });
  try {
    let body;
    if (req.method === "POST") {
      if (
        (req.headers.get("origin") &&
          req.headers.get("origin") !== url.origin) ||
        !req.headers.get("content-type")?.startsWith("application/json")
      )
        throw new Issue("Недопустимый запрос.", 403);
      const str = await req.text();
      if (str.length > 130000) throw new Issue("Слишком много данных.");
      body = JSON.parse(str);
    }
    return send(
      await run(
        storage(),
        await identity(),
        process.env.ESA_OWNER,
        body,
        url.searchParams.has("admin"),
      ),
    );
  } catch (e) {
    return send(
      {
        error:
          e instanceof Issue
            ? e.message
            : e instanceof ZodError
              ? "Проверьте заполнение полей, дату и формат телефона."
              : "Ошибка сервера. Повторите попытку.",
      },
      e instanceof Issue ? e.code : e instanceof ZodError ? 400 : 500,
    );
  }
}
export { request as GET, request as POST };
