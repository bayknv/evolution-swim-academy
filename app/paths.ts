export const signInPath = (path: string) =>
  "/login?return_to=" + encodeURIComponent(path);
export async function logout() {
  const r = await fetch("/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op: "logout" }),
  });
  if (r.ok) location.assign("/");
  else alert("Не удалось выйти. Повторите попытку.");
}
