"use client";

import { FormEvent, useEffect, useState } from "react";
import { formatPhp, type MonthTotal } from "@/lib/earnings";
import type { Earning } from "@/lib/types";
import { manilaToday } from "@/lib/text";

export default function EarningsPage() {
  const [items, setItems] = useState<Earning[]>([]);
  const [months, setMonths] = useState<MonthTotal[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/earnings");
    const data = await response.json();
    setItems(data.items ?? []);
    setMonths(data.months ?? []);
  }

  useEffect(() => {
    load().catch(() => setMessage("Could not load earnings."));
  }, []);

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const response = await fetch("/api/earnings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        earnedOn: form.get("earnedOn"),
        source: form.get("source"),
        amount: Number(form.get("amount")),
        currency: form.get("currency"),
        platform: form.get("platform"),
        notes: form.get("notes"),
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || "Could not save earnings.");
      return;
    }
    formEl.reset();
    await load();
    setMessage("Logged the earning.");
  }

  async function remove(id: string) {
    await fetch(`/api/earnings/${id}`, { method: "DELETE" });
    await load();
  }

  const max = Math.max(...months.map((month) => month.totalPhp), 1);

  return (
    <main>
      <section className="panel">
        <h2>Earnings log</h2>
        <p className="muted">Record money you actually received. Amounts convert to PHP with a public daily rate.</p>
        {message ? <p className="banner">{message}</p> : null}
        <form className="grid" onSubmit={onCreate}>
          <div className="filters">
            <label>Date<input name="earnedOn" type="date" defaultValue={manilaToday()} required /></label>
            <label>Source<input name="source" required placeholder="Commission, contest prize…" /></label>
            <label>Amount<input name="amount" type="number" min="0.01" step="0.01" required /></label>
            <label>Currency
              <select name="currency" defaultValue="PHP">
                {["PHP", "USD", "EUR", "GBP", "AUD", "CAD", "SGD", "JPY"].map((code) => <option key={code}>{code}</option>)}
              </select>
            </label>
            <label>Platform<input name="platform" placeholder="PayPal, GCash, Ko-fi…" /></label>
          </div>
          <label>Notes<textarea name="notes" /></label>
          <button className="btn" type="submit">Add earning</button>
        </form>
      </section>

      <section className="panel">
        <h2>Monthly totals</h2>
        {months.length === 0 ? <p className="muted">No earnings logged yet.</p> : null}
        <div className="chart">
          {months.map((month) => (
            <div className="bar" key={month.month}>
              <span>{month.month}</span>
              <span className="track"><span className="fill" style={{ width: `${(month.totalPhp / max) * 100}%` }} /></span>
              <span>{formatPhp(month.totalPhp)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>History</h2>
        {items.map((item) => (
          <div className="item" key={item.id}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <h3>{item.source}</h3>
                <p className="muted">{item.earnedOn} · {item.amount} {item.currency} · {formatPhp(item.amountPhp)} · {item.platform || "Platform not listed"}</p>
              </div>
              <button className="btn ghost" onClick={() => remove(item.id)}>Delete</button>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
