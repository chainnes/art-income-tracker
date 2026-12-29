"use client";

import { FormEvent, useEffect, useState } from "react";

type Source = { id: string; name: string; homepage: string; terms: string };
type Report = { id: string; name: string; ok: boolean; fetched: number; kept: number; error?: string };

export default function SettingsPage() {
  const [frequency, setFrequency] = useState<"weekly" | "daily">("weekly");
  const [email, setEmail] = useState("");
  const [simulated, setSimulated] = useState(false);
  const [sources, setSources] = useState<Source[]>([]);
  const [report, setReport] = useState<Report[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/settings").then((r) => r.json()), fetch("/api/sources").then((r) => r.json())])
      .then(([settingsData, sourceData]) => {
        setFrequency(settingsData.settings?.digestFrequency === "daily" ? "daily" : "weekly");
        setEmail(settingsData.settings?.digestEmail ?? "");
        setSimulated(Boolean(settingsData.viewer?.simulated));
        setSources(sourceData.sources ?? []);
        setReport(sourceData.last?.report ?? []);
      })
      .catch(() => setMessage("Could not load settings."));
  }, []);

  async function onSave(event: FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/settings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ digestFrequency: frequency, digestEmail: email }),
    });
    setMessage(response.ok ? "Saved digest settings." : "Could not save settings.");
  }

  return (
    <main>
      {simulated ? <p className="banner">Local preview is using a simulated viewer, not a real sign-in.</p> : null}
      <section className="panel">
        <h2>Digest settings</h2>
        <p className="muted">Default is weekly on Sunday around 8:00 PM Philippine Time. The GitHub Actions workflow reads DIGEST_FREQUENCY and skips sending until email secrets exist.</p>
        {message ? <p className="banner">{message}</p> : null}
        <form className="grid" onSubmit={onSave}>
          <label>Frequency
            <select value={frequency} onChange={(event) => setFrequency(event.target.value === "daily" ? "daily" : "weekly")}>
              <option value="weekly">Weekly, Sunday evening</option>
              <option value="daily">Daily</option>
            </select>
          </label>
          <label>Digest email<input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
          <button className="btn" type="submit">Save settings</button>
        </form>
      </section>
      <section className="panel">
        <h2>Standing filters</h2>
        <ul>
          <li>Open to people based in the Philippines</li>
          <li>Can pay out to the Philippines, such as PayPal, GCash, Wise, or bank</li>
          <li>₱0 to start, or flagged when a fee appears</li>
          <li>Part-time friendly</li>
          <li>Exclude AI-training and voice-cloning terms</li>
        </ul>
      </section>
      <section className="panel">
        <h2>Sources</h2>
        {sources.map((source) => {
          const last = report.find((entry) => entry.id === source.id);
          return (
            <div className="item" key={source.id}>
              <h3><a href={source.homepage} target="_blank" rel="noreferrer">{source.name}</a></h3>
              <p className="muted">{source.terms}</p>
              {last ? <p className="muted">{last.ok ? `Last fetch kept ${last.kept} of ${last.fetched}` : `Last fetch failed: ${last.error}`}</p> : <p className="muted">Not fetched yet.</p>}
            </div>
          );
        })}
      </section>
    </main>
  );
}
