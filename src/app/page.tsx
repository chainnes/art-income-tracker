"use client";

import { useEffect, useState } from "react";
import { formatPhp } from "@/lib/earnings";
import { CATEGORY_LABELS, type Earning, type Opportunity } from "@/lib/types";
import { manilaMonth, manilaToday } from "@/lib/text";

export default function HomePage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [message, setMessage] = useState("Loading your tracker…");

  useEffect(() => {
    async function load() {
      const [oppRes, earnRes] = await Promise.all([fetch("/api/opportunities"), fetch("/api/earnings")]);
      const opp = await oppRes.json();
      const earn = await earnRes.json();
      setOpportunities(opp.items ?? []);
      setEarnings(earn.items ?? []);
      setMessage("");
    }
    load().catch(() => setMessage("Could not load the tracker."));
  }, []);

  const today = manilaToday();
  const month = manilaMonth();
  const open = opportunities.filter((item) => item.status === "not_started" || item.status === "applied");
  const dueSoon = opportunities.filter((item) => item.deadline && item.deadline >= today && item.deadline <= addWeek(today));
  const monthPhp = earnings.filter((item) => item.earnedOn.startsWith(month)).reduce((sum, item) => sum + item.amountPhp, 0);

  return (
    <main>
      {message ? <p className="banner">{message}</p> : null}
      <section className="cards">
        <article className="card"><p className="muted">Open opportunities</p><p className="stat">{open.length}</p></article>
        <article className="card"><p className="muted">Deadlines this week</p><p className="stat">{dueSoon.length}</p></article>
        <article className="card"><p className="muted">Earnings this month</p><p className="stat">{formatPhp(monthPhp)}</p></article>
      </section>
      <section className="panel" style={{ marginTop: 16 }}>
        <h2>Coming up</h2>
        {dueSoon.length === 0 ? <p className="muted">No deadlines in the next seven days. Refresh opportunities to look for new calls.</p> : null}
        {dueSoon.slice(0, 6).map((item) => (
          <div className="item" key={item.id}>
            <h3><a href={item.link} target="_blank" rel="noreferrer">{item.title}</a></h3>
            <p className="muted">{item.deadline} · {CATEGORY_LABELS[item.category]}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

function addWeek(today: string): string {
  const date = new Date(`${today}T00:00:00+08:00`);
  date.setUTCDate(date.getUTCDate() + 7);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(date);
}
