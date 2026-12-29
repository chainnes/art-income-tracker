import { FormEvent, useEffect, useMemo, useState } from "react";
import { CATEGORIES, CATEGORY_LABELS, STATUSES, STATUS_LABELS, type Category, type Opportunity, type OpportunityStatus } from "@/lib/types";

export function OpportunitiesPage() {
  const [items, setItems] = useState<Opportunity[]>([]);
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [showReview, setShowReview] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [visibleCount, setVisibleCount] = useState(30);

  async function load() {
    const response = await fetch("/api/opportunities");
    const data = await response.json();
    setItems(data.items ?? []);
  }

  useEffect(() => {
    load().catch(() => setMessage("Could not load opportunities."));
  }, []);

  const visible = useMemo(() => {
    return items.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (status !== "all" && item.status !== status) return false;
      if (!showReview && item.needsReview) return false;
      if (query && !`${item.title} ${item.notes} ${item.summary}`.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [items, category, status, query, showReview]);

  async function refresh() {
    setBusy(true);
    setMessage("Fetching public sources…");
    const sourcesResponse = await fetch("/api/sources");
    const sourcesData = await sourcesResponse.json();
    let added = 0;
    let archived = 0;
    let failed = 0;
    for (const source of sourcesData.sources ?? []) {
      const response = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "refresh", source: source.id }),
      });
      const data = await response.json();
      if (!response.ok || data.report?.ok === false) failed += 1;
      added += data.added ?? 0;
      archived += data.archived ?? 0;
    }
    await load();
    setBusy(false);
    setMessage(`Added ${added} new items. Archived ${archived} expired items.${failed ? ` ${failed} sources failed.` : ""}`);
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const response = await fetch("/api/opportunities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: form.get("title"),
        category: form.get("category"),
        link: form.get("link"),
        deadline: form.get("deadline") || null,
        payOrCost: form.get("payOrCost"),
        phPayoutMethod: form.get("phPayoutMethod"),
        notes: form.get("notes"),
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || "Could not add the item.");
      return;
    }
    formEl.reset();
    await load();
    setMessage("Saved the opportunity.");
  }

  async function patch(id: string, body: Record<string, unknown>) {
    await fetch(`/api/opportunities/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    await load();
  }

  return (
    <main>
      <section className="panel">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>Opportunity tracker</h2>
          <button className="btn" onClick={refresh} disabled={busy}>{busy ? "Refreshing…" : "Fetch new items"}</button>
        </div>
        <p className="muted">Standing filters keep Philippines-open, ₱0-to-start, part-time-friendly work, and hide AI-training or voice-cloning listings.</p>
        {message ? <p className="banner">{message}</p> : null}
        <div className="filters">
          <label>Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title or notes" /></label>
          <label>Category
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="all">All categories</option>
              {CATEGORIES.map((value) => <option key={value} value={value}>{CATEGORY_LABELS[value]}</option>)}
            </select>
          </label>
          <label>Status
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              {STATUSES.map((value) => <option key={value} value={value}>{STATUS_LABELS[value]}</option>)}
            </select>
          </label>
          <label>Review
            <select value={showReview ? "yes" : "no"} onChange={(event) => setShowReview(event.target.value === "yes")}>
              <option value="yes">Show needs review</option>
              <option value="no">Hide needs review</option>
            </select>
          </label>
        </div>
      </section>

      <section className="panel">
        <h2>Add an opportunity</h2>
        <form className="grid" onSubmit={onCreate}>
          <div className="filters">
            <label>Title<input name="title" required /></label>
            <label>Category
              <select name="category" defaultValue="art_design">
                {CATEGORIES.map((value) => <option key={value} value={value}>{CATEGORY_LABELS[value as Category]}</option>)}
              </select>
            </label>
            <label>Link<input name="link" type="url" required placeholder="https://" /></label>
            <label>Deadline<input name="deadline" type="date" /></label>
            <label>Pay or cost<input name="payOrCost" placeholder="₱0 to start, or prize amount" /></label>
            <label>PH payout method<input name="phPayoutMethod" placeholder="PayPal, GCash, Wise, bank" /></label>
          </div>
          <label>Notes<textarea name="notes" /></label>
          <button className="btn" type="submit">Save opportunity</button>
        </form>
      </section>

      <section className="panel">
        <h2>{visible.length === 1 ? "1 item" : `${visible.length} items`}</h2>
        {visible.length === 0 ? <p className="muted">No opportunities yet. Fetch public sources or add one by hand.</p> : null}
        {visible.slice(0, visibleCount).map((item) => (
          <article className="item" key={item.id}>
            <h3><a href={item.link} target="_blank" rel="noreferrer">{item.title}</a></h3>
            <p className="muted">{CATEGORY_LABELS[item.category]} · {item.source} · {item.deadline ? `Due ${item.deadline}` : "No deadline listed"}</p>
            <div className="pills">
              <span className="pill">{item.payOrCost || "Pay not listed"}</span>
              <span className="pill">{item.phPayoutMethod || "Confirm PH payout"}</span>
              {item.needsReview ? <span className="pill warn">Needs review</span> : null}
            </div>
            {item.summary ? <p>{item.summary}</p> : null}
            {item.reviewReasons ? <p className="muted">{item.reviewReasons}</p> : null}
            <div className="row">
              <select value={item.status} onChange={(event) => patch(item.id, { status: event.target.value as OpportunityStatus })}>
                {STATUSES.map((value) => <option key={value} value={value}>{STATUS_LABELS[value]}</option>)}
              </select>
              <button className="btn ghost" onClick={() => patch(item.id, { archived: true })}>Archive</button>
            </div>
            <label style={{ marginTop: 8 }}>Notes
              <textarea defaultValue={item.notes} onBlur={(event) => patch(item.id, { notes: event.target.value })} />
            </label>
          </article>
        ))}
        {visible.length > visibleCount ? (
          <button className="btn secondary" onClick={() => setVisibleCount((count) => count + 30)}>
            Show more
          </button>
        ) : null}
      </section>
    </main>
  );
}
