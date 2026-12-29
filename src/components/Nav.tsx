"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/earnings", label: "Earnings" },
  { href: "/digest", label: "Digest" },
  { href: "/settings", label: "Settings" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} className={path === link.href ? "active" : ""}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
