"use client";
import Link from "next/link";
import { signOut } from "@/lib/auth";

interface Props {
  role: "researcher" | "admin";
}

const RESEARCHER_LINKS = [
  { href: "/researcher",         label: "Submit data" },
];

const ADMIN_LINKS = [
  { href: "/admin",              label: "Dashboard" },
  { href: "/admin/patients",     label: "Patients"  },
  { href: "/admin/models",       label: "Models"    },
  { href: "/admin/analytics",    label: "Analytics" },
];

export default function Navbar({ role }: Props) {
  const links = role === "admin" ? ADMIN_LINKS : RESEARCHER_LINKS;

  return (
    <nav style={{
      display:        "flex",
      alignItems:     "center",
      gap:            "1.5rem",
      padding:        "0.75rem 1.5rem",
      borderBottom:   "1px solid var(--border)",
      background:     "var(--surface)",
    }}>
      <span style={{ fontWeight: 500, marginRight: "auto" }}>
        PD Detection
      </span>
      {links.map(({ href, label }) => (
        <Link key={href} href={href}
              style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          {label}
        </Link>
      ))}
      <button onClick={signOut}
              style={{ background: "transparent", color: "var(--muted)",
                       border: "1px solid var(--border)", padding: "0.3rem 0.75rem" }}>
        Sign out
      </button>
    </nav>
  );
}