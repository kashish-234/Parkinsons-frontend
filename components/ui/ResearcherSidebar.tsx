"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, FileText, Brain, User, LogOut, Menu, X, Users } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

const navItems = [
  { label: "Dashboard", href: "/researcher", icon: BarChart3, description: "Overview & metrics" },
  { label: "Analysis", href: "/researcher/analysis", icon: Brain, description: "Run new analysis" },
  { label: "Reports", href: "/researcher/reports", icon: FileText, description: "Clinical reports" },
  { label: "Account", href: "/researcher/account", icon: User, description: "Profile settings" },
];

export function ResearcherSidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/auth/login";
  };

  const isActive = (href: string) =>
    href === "/researcher" ? pathname === href : pathname.startsWith(href);

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{ position: "fixed", top: 16, left: 16, zIndex: 50, padding: 8, borderRadius: 8, background: "white", border: "1px solid var(--border)", cursor: "pointer" }}
        className="lg:hidden"
      >
        {isOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      {/* Sidebar */}
      <aside
        style={{
          position: "fixed", left: 0, top: 0, height: "100vh", width: 240,
          background: "oklch(0.08 0 0)", color: "white",
          padding: "1.5rem 1rem",
          display: "flex", flexDirection: "column",
          zIndex: 40,
          transition: "transform 0.25s ease",
        }}
        className={`${isOpen ? "" : "-translate-x-full"} lg:translate-x-0`}
      >
        {/* Logo */}
        <Link
          href="/researcher"
          onClick={() => setIsOpen(false)}
          style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "2rem", textDecoration: "none" }}
        >
          <div style={{ width: 38, height: 38, borderRadius: 10, background: "var(--primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Brain size={20} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "white" }}>ParkinsonML</div>
            <div style={{ fontSize: "0.7rem", color: "oklch(0.6 0 0)" }}>Research Portal</div>
          </div>
        </Link>

        {/* Nav */}
        <nav style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
          {navItems.map(({ href, label, icon: Icon, description }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setIsOpen(false)}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "0.65rem 0.875rem", borderRadius: 8, textDecoration: "none",
                  background: active ? "var(--primary)" : "transparent",
                  color: active ? "white" : "oklch(0.65 0 0)",
                  transition: "all 0.15s",
                }}
              >
                <Icon size={17} />
                <div>
                  <div style={{ fontSize: "0.83rem", fontWeight: 600 }}>{label}</div>
                  <div style={{ fontSize: "0.68rem", opacity: 0.75 }}>{description}</div>
                </div>
              </Link>
            );
          })}
        </nav>

        <div style={{ height: 1, background: "oklch(0.2 0 0)", margin: "1rem 0" }} />

        <button
          onClick={handleLogout}
          style={{ display: "flex", alignItems: "center", gap: 10, padding: "0.65rem 0.875rem", borderRadius: 8, background: "transparent", border: "none", cursor: "pointer", color: "oklch(0.65 0 0)", width: "100%" }}
        >
          <LogOut size={17} />
          <span style={{ fontSize: "0.83rem", fontWeight: 600 }}>Logout</span>
        </button>
      </aside>

      {/* Overlay */}
      {isOpen && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 30 }}
          className="lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}