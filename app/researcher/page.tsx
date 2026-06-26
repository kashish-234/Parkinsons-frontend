"use client";

import { useRouter } from "next/navigation";
import {
  Users, FileText, Brain, TrendingUp, AlertCircle,
  BarChart3, Activity, Plus,
} from "lucide-react";
import { useDashboard } from "@/lib/hooks/useDashboardData";
import { useAuth } from "@/lib/hooks/useAuth";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";

const RISK_COLORS: Record<string, string> = {
  Positive: "#ef4444",
  Negative: "#22c55e",
  High: "#ef4444",
  Medium: "#f97316",
  Low: "#22c55e",
};

const MODALITY_COLORS = [
  "var(--primary)", "#22c55e", "#f97316", "#3b82f6", "#a855f7", "#ec4899",
];

function KPICard({ label, value, icon: Icon, color, sub }: {
  label: string; value: string | number; icon: React.ElementType; color: string; sub?: string;
}) {
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.25rem", display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</span>
        <div style={{ width: 34, height: 34, borderRadius: 8, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Icon size={16} color={color} />
        </div>
      </div>
      <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--foreground)" }}>{value}</div>
      {sub && <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>{sub}</div>}
    </div>
  );
}

export default function ResearcherDashboard() {
  const { user, loading: authLoading } = useAuth();
  const { data, loading, error, refetch } = useDashboard();

  if (authLoading || loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "oklch(from var(--primary) l c h / 0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
            <Brain size={24} color="var(--primary)" style={{ animation: "spin 2s linear infinite" }} />
          </div>
          <p style={{ fontSize: "0.875rem", color: "var(--muted-foreground)" }}>Loading dashboard…</p>
        </div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ maxWidth: 480, margin: "3rem auto", padding: "1.5rem", background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 12 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <AlertCircle size={20} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div style={{ fontWeight: 600, color: "#991b1b", marginBottom: 4 }}>Failed to load dashboard</div>
            <div style={{ fontSize: "0.85rem", color: "#b91c1c" }}>{error}</div>
            <button onClick={refetch} style={{ marginTop: 12, padding: "0.5rem 1rem", background: "#dc2626", color: "white", border: "none", borderRadius: 6, cursor: "pointer", fontSize: "0.85rem" }}>Retry</button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { metrics, activities, recentReports, riskDistribution, modalityUsage } = data;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: 4 }}>Dashboard</h1>
          <p style={{ fontSize: "0.875rem", color: "var(--muted-foreground)" }}>
            Welcome back{user?.email ? `, ${user.email.split("@")[0]}` : ""}
          </p>
        </div>
        <Link
          href="/researcher/analysis"
          style={{ display: "flex", alignItems: "center", gap: 8, padding: "0.65rem 1.25rem", background: "var(--primary)", color: "white", borderRadius: 10, textDecoration: "none", fontSize: "0.875rem", fontWeight: 600 }}
        >
          <Plus size={16} /> New Analysis
        </Link>
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.875rem" }}>
        <KPICard label="Total Patients" value={metrics.totalPatients} icon={Users} color="#818cf8" />
        <KPICard label="Total Analyses" value={metrics.totalAnalyses} icon={Brain} color="var(--primary)" />
        <KPICard label="Reports Generated" value={metrics.totalReports} icon={FileText} color="#fb923c" />
        <KPICard
          label="Positive Rate"
          value={`${(metrics.positiveRate * 100).toFixed(1)}%`}
          icon={TrendingUp}
          color="#ef4444"
          sub={`Avg. confidence: ${(metrics.avgConfidence * 100).toFixed(1)}%`}
        />
      </div>

      {/* Charts row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        {/* Risk distribution */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.25rem" }}>
          <div style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "1rem" }}>Risk Distribution</div>
          {riskDistribution.length === 0 ? (
            <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--muted-foreground)", fontSize: "0.85rem" }}>No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={riskDistribution} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={65} label={({ label, percent }) => `${label} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                  {riskDistribution.map((entry, i) => (
                    <Cell key={i} fill={RISK_COLORS[entry.label] ?? "#94a3b8"} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [v, "Analyses"]} contentStyle={{ fontSize: "0.8rem", borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Modality usage */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.25rem" }}>
          <div style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "1rem" }}>Modality Usage</div>
          {modalityUsage.length === 0 ? (
            <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--muted-foreground)", fontSize: "0.85rem" }}>No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={modalityUsage} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="modality" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
                <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: "0.8rem", borderRadius: 8 }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {modalityUsage.map((_, i) => <Cell key={i} fill={MODALITY_COLORS[i % MODALITY_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent activity + reports */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "1rem" }}>
        {/* Recent Analyses */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem", borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Activity size={15} color="var(--primary)" />
              <span style={{ fontSize: "0.875rem", fontWeight: 600 }}>Recent Analyses</span>
            </div>
            <Link href="/researcher/reports" style={{ fontSize: "0.78rem", color: "var(--primary)", textDecoration: "none" }}>View all →</Link>
          </div>
          {activities.length === 0 ? (
            <div style={{ padding: "2rem", textAlign: "center", color: "var(--muted-foreground)", fontSize: "0.85rem" }}>
              No analyses yet. <Link href="/researcher/analysis" style={{ color: "var(--primary)" }}>Run your first →</Link>
            </div>
          ) : (
            <div>
              {activities.map((a, i) => {
                const isPositive = a.risk_label === "Positive";
                return (
                  <div key={a.job_id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "0.75rem 1.25rem", borderBottom: i < activities.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: isPositive ? "#ef4444" : "#22c55e", flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "0.82rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.patient_id ?? "Unknown"}</div>
                      <div style={{ fontSize: "0.73rem", color: "var(--muted-foreground)" }}>{new Date(a.created_at).toLocaleDateString()}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 700, color: isPositive ? "#ef4444" : "#22c55e" }}>{(a.probability * 100).toFixed(1)}%</div>
                      <div style={{ fontSize: "0.7rem", color: "var(--muted-foreground)" }}>{a.risk_label}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Reports */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem", borderBottom: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <FileText size={15} color="var(--primary)" />
              <span style={{ fontSize: "0.875rem", fontWeight: 600 }}>Recent Reports</span>
            </div>
          </div>
          {recentReports.length === 0 ? (
            <div style={{ padding: "2rem", textAlign: "center", color: "var(--muted-foreground)", fontSize: "0.85rem" }}>No reports yet.</div>
          ) : (
            <div>
              {recentReports.map((r, i) => {
                const isPositive = r.risk_label === "Positive";
                return (
                  <div key={r.id} style={{ padding: "0.75rem 1.25rem", borderBottom: i < recentReports.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 2 }}>
                      <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>{r.patient_id ?? "—"}</span>
                      <span style={{ fontSize: "0.75rem", color: isPositive ? "#ef4444" : "#22c55e", fontWeight: 600 }}>{r.risk_label}</span>
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "var(--muted-foreground)" }}>
                      {new Date(r.generated_at).toLocaleDateString()} · {r.llm_model}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.25rem" }}>
        <div style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "1rem" }}>Quick Actions</div>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          {[
            { label: "New Analysis", href: "/researcher/analysis", icon: Brain, color: "var(--primary)" },
            { label: "View Patients", href: "/researcher/patients", icon: Users, color: "#818cf8" },
            { label: "Clinical Reports", href: "/researcher/reports", icon: FileText, color: "#fb923c" },
          ].map(({ label, href, icon: Icon, color }) => (
            <Link
              key={href}
              href={href}
              style={{
                display: "flex", alignItems: "center", gap: 8, padding: "0.65rem 1.1rem",
                border: "1px solid var(--border)", borderRadius: 10, textDecoration: "none",
                color: "var(--foreground)", fontSize: "0.85rem", fontWeight: 500,
                background: "var(--background)", transition: "border-color 0.15s",
              }}
            >
              <Icon size={15} color={color} />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}