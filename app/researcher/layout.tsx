"use client";

import { ResearcherSidebar } from "@/components/ui/ResearcherSidebar";
import { useEffect, useState } from "react";

export default function ResearcherLayout({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--background)" }}>
      <ResearcherSidebar />
      <main style={{ flex: 1, marginLeft: 240, padding: "2rem 2.5rem", minWidth: 0 }}>
        {children}
      </main>
    </div>
  );
}