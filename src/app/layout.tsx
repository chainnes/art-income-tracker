import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/Nav";

export const metadata: Metadata = {
  title: "Art Income Tracker",
  description: "Private tracker for art income opportunities and earnings.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="shell">
          <header className="topbar">
            <div>
              <h1 className="brand">Art Income Tracker</h1>
              <p className="lede">Opportunities, deadlines, and earnings for a Philippines-based art practice.</p>
            </div>
          </header>
          <Nav />
          {children}
        </div>
      </body>
    </html>
  );
}
