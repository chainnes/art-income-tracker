"use client";

import { useEffect, useState } from "react";

export default function DigestPage() {
  const [html, setHtml] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("Building a sample of this week's digest…");

  useEffect(() => {
    fetch("/api/digest")
      .then((response) => response.json())
      .then((data) => {
        setHtml(data.digest?.html ?? "");
        setSubject(data.digest?.subject ?? "");
        setMessage("");
      })
      .catch(() => setMessage("Could not render the digest."));
  }, []);

  return (
    <main>
      <section className="panel">
        <h2>Email digest preview</h2>
        <p className="muted">This is the same layout the Sunday email uses. Sending stays off until Gmail secrets are added, and this preview never sends mail.</p>
        {message ? <p className="banner">{message}</p> : <p className="banner">{subject}</p>}
        {html ? <iframe className="digest-frame" title="Digest preview" srcDoc={html} /> : null}
      </section>
    </main>
  );
}
