"use client";
import { useState } from "react";
export default function Login() {
  const [email, setEmail] = useState(""),
    [code, setCode] = useState(""),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <main className="paper pad min-h-screen">
      <a className="textLink" href="/">
        Evolution Swim Academy
      </a>
      <h2>
        Вход<span>.</span>
      </h2>
      <form
        className="max-w-md"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const res = await fetch("/api/auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                op: sent ? "verify" : "send",
                email,
                code,
              }),
            });
            const data = await res.json();
            if (!res.ok) throw Error(data.error);
            if (!sent) {
              setSent(true);
              return;
            }
            const target =
              new URLSearchParams(location.search).get("return_to") || "/";
            location.assign(
              target === "/admin" ||
                /^\/\?session=[0-9a-f-]{36}#schedule$/.test(target)
                ? target
                : "/#schedule",
            );
          } catch (e) {
            setError((e as Error).message || "Ошибка входа.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Электронная почта
          <input
            autoComplete="email"
            type="email"
            readOnly={sent}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        {sent && (
          <>
            <label>
              Введите код из письма
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value.trim())}
              />
            </label>
            <button
              type="button"
              className="backBtn"
              onClick={() => {
                setSent(false);
                setCode("");
                setError("");
              }}
            >
              Изменить адрес
            </button>
          </>
        )}
        <button disabled={busy} className="red">
          {busy ? "Подождите…" : sent ? "Войти" : "Получить код"}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
  );
}
