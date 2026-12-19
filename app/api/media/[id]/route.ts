import { identity, supabase, sameSite } from "@/lib/auth";
import { roleFor } from "@/lib/server";
import { storage } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  if (!sameSite(req)) return new Response(null, { status: 403 });
  const role = await roleFor(
    storage(),
    await identity(),
    process.env.ESA_OWNER,
  );
  if (!["Владелец", "Тренер"].includes(role))
    return new Response(null, { status: 403 });
  const { mime, size } = await req.json();
  if (
    ![
      "image/png",
      "image/jpeg",
      "image/webp",
      "video/mp4",
      "video/webm",
    ].includes(mime) ||
    !(size > 0 && size <= 22000000)
  )
    return new Response(null, { status: 400 });
  const id = crypto.randomUUID();
  const { data, error } = await supabase(true)
    .storage.from("esa-media")
    .createSignedUploadUrl(id);
  if (error || !data) return new Response(null, { status: 503 });
  return Response.json(
    { url: "/api/media/" + id, signedUrl: data.signedUrl },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function GET(req: Request) {
  const id = new URL(req.url).pathname.split("/").pop()!;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const [row] = await storage().rows("settings");
  const c = row && JSON.parse(row.payload).content;
  const path = "/api/media/" + id;
  if (
    !c ||
    !(
      c.logo === path ||
      c.portrait === path ||
      c.gallery.some((m: { url: string }) => m.url === path)
    )
  )
    return new Response(null, { status: 404 });
  const { data, error } = await supabase(true)
    .storage.from("esa-media")
    .createSignedUrl(id, 900);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(null, {
    status: 307,
    headers: { Location: data.signedUrl, "Cache-Control": "no-store" },
  });
}
