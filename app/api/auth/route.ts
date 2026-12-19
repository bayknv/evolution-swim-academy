import { cookies } from "next/headers";
import { z } from "zod";
import { sessionName, supabase, sameSite } from "@/lib/auth";
export async function POST(req: Request) {
  const fail = (status: number, error: string) =>
    Response.json({ error }, { status });
  if (!sameSite(req)) return fail(403, "Недопустимый запрос.");
  try {
    const body = await req.json(),
      jar = await cookies();
    if (body.op === "logout") {
      const jwt = jar.get(sessionName)?.value;
      jar.delete(sessionName);
      if (jwt)
        await supabase(true)
          .auth.admin.signOut(jwt, "local")
          .catch(() => {});
      return Response.json({ ok: true });
    }
    const email = z.string().trim().email().max(254).safeParse(body.email);
    if (!email.success) return fail(400, "Проверьте адрес электронной почты.");
    const auth = supabase().auth;
    if (body.op === "send") {
      const { error } = await auth.signInWithOtp({ email: email.data });
      if (error)
        return fail(
          400,
          "Не удалось отправить код. Проверьте адрес и повторите попытку позже.",
        );
      return Response.json({ ok: true });
    }
    if (
      body.op !== "verify" ||
      typeof body.code !== "string" ||
      !/^\d{6,10}$/.test(body.code)
    )
      return fail(400, "Введите код из письма.");
    const { data, error } = await auth.verifyOtp({
      type: "email",
      email: email.data,
      token: body.code,
    });
    if (error || !data.session || !data.user?.email_confirmed_at)
      return fail(401, "Код неверный или истёк.");
    jar.set(sessionName, data.session.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: data.session.expires_in,
    });
    return Response.json({ ok: true });
  } catch {
    return fail(503, "Вход временно недоступен. Проверьте настройки Supabase.");
  }
}
