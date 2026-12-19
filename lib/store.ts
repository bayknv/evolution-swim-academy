export type Row = { key: string; payload: string; rev: number };
export interface Store {
  rows: (key?: string) => Promise<Row[]>;
  save: (row: Row) => Promise<boolean>;
}
export function storage(): Store {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_KEY: token } = process.env;
  if (url || token) {
    if (!url || !token || !url.startsWith("https://")) throw Error();
    const endpoint = url.replace(/\/$/, "") + "/rest/v1/esa_data";
    const headers = {
      "Content-Type": "application/json",
      apikey: token,
      ...(token.startsWith("sb_secret_")
        ? {}
        : { Authorization: "Bearer " + token }),
    };
    return {
      async rows(key) {
        let all: Row[] = [];
        for (;;) {
          const r = await fetch(
            endpoint +
              "?select=*&order=key&offset=" +
              all.length +
              "&limit=500" +
              (key ? "&key=eq." + encodeURIComponent(key) : ""),
            { headers, cache: "no-store" },
          );
          if (!r.ok) throw Error();
          const rows = (await r.json()) as Row[];
          all.push(...rows);
          if (rows.length < 500) return all;
        }
      },
      async save({ key, payload, rev }) {
        const r = await fetch(
          endpoint +
            (rev
              ? "?key=eq." + encodeURIComponent(key) + "&rev=eq." + rev
              : ""),
          {
            method: rev ? "PATCH" : "POST",
            headers: { ...headers, Prefer: "return=representation" },
            body: JSON.stringify({ key, payload, rev: rev + 1 }),
          },
        );
        if (r.status === 409) return false;
        if (!r.ok) throw Error();
        return ((await r.json()) as Row[]).length === 1;
      },
    };
  }
  throw Error("Настройте Supabase");
}
