const LINKS = [
  { href: "/", label: "Home" },
  { href: "/opportunities", label: "Opportunities" },
  { href: "/earnings", label: "Earnings" },
  { href: "/digest", label: "Digest" },
  { href: "/settings", label: "Settings" },
];

export function Nav({ path, onNavigate }: { path: string; onNavigate: (href: string) => void }) {
  return (
    <nav className="nav" aria-label="Main">
      {LINKS.map((link) => (
        <a
          key={link.href}
          href={link.href}
          className={path === link.href ? "active" : ""}
          onClick={(event) => {
            event.preventDefault();
            onNavigate(link.href);
          }}
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}
