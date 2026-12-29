import { FormEvent, useEffect, useState } from "react";
import { Nav } from "./components/Nav";
import { DigestPage } from "./pages/DigestPage";
import { EarningsPage } from "./pages/EarningsPage";
import { HomePage } from "./pages/HomePage";
import { OpportunitiesPage } from "./pages/OpportunitiesPage";
import { SettingsPage } from "./pages/SettingsPage";

function currentPath(): string {
  return window.location.pathname.replace(/\/$/, "") || "/";
}

export function App() {
  const [path, setPath] = useState(currentPath());
  const [ready, setReady] = useState(false);
  const [authEnabled, setAuthEnabled] = useState(false);
  const [signedIn, setSignedIn] = useState(true);
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener("popstate", onPop);
    fetch("/api/session")
      .then((response) => response.json())
      .then((data) => {
        setAuthEnabled(Boolean(data.authEnabled));
        setSignedIn(Boolean(data.signedIn));
        setConfigured(data.configured !== false);
        setReady(true);
      })
      .catch(() => setReady(true));
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function go(next: string) {
    window.history.pushState({}, "", next);
    setPath(next === "/" ? "/" : next.replace(/\/$/, ""));
  }

  async function onLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: form.get("password") }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      alert(data.error || "Could not sign in");
      return;
    }
    setSignedIn(true);
    go("/");
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    setSignedIn(false);
    go("/");
  }

  if (!ready) return <p className="banner" style={{ margin: 24 }}>Loading…</p>;

  if (authEnabled && !signedIn) {
    return (
      <main className="shell">
        <h1 className="brand">Art Income Tracker</h1>
        <section className="panel">
          <h2>Owner sign-in</h2>
          <p className="muted">Sign-in is turned on. Enter the owner password stored as a Cloudflare Pages secret.</p>
          {!configured ? <p className="banner">Sign-in is enabled, but OWNER_PASSWORD and SESSION_SECRET are not set.</p> : null}
          <form className="grid" onSubmit={onLogin}>
            <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
            <button className="btn" type="submit">Sign in</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <h1 className="brand">Art Income Tracker</h1>
          <p className="lede">Opportunities, deadlines, and earnings for a Philippines-based art practice.</p>
        </div>
        {authEnabled ? <button className="btn ghost" onClick={logout}>Sign out</button> : null}
      </header>
      <Nav path={path} onNavigate={go} />
      {path === "/opportunities" ? <OpportunitiesPage /> : null}
      {path === "/earnings" ? <EarningsPage /> : null}
      {path === "/digest" ? <DigestPage /> : null}
      {path === "/settings" ? <SettingsPage /> : null}
      {path === "/" ? <HomePage /> : null}
    </div>
  );
}
