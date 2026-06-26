"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {Search, Filter, Download, Eye, Trash2,FileText, AlertCircle, ChevronDown, ChevronUp,TrendingUp, TrendingDown, Minus,} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface ReportRow {
  id: number;
  job_id: string;
  generated_at: string;
  // from joined fused_results
  patient_id: string | null;
  probability: number;
  risk_label: string;
  llm_model: string;
  prompt_used: string | null;
}

type SortKey = "generated_at" | "patient_id" | "risk_label" | "probability";
type SortDir = "asc" | "desc";

function RiskBadge({ label }: { label: string }) {
  const isPositive = label === "Positive";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "0.2rem 0.6rem", borderRadius: 20, fontSize: "0.75rem", fontWeight: 600,
      background: isPositive ? "#fef2f2" : "#f0fdf4",
      color: isPositive ? "#dc2626" : "#16a34a",
    }}>
      {isPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      {label}
    </span>
  );
}

export default function ReportsPage() {
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [filterResult, setFilterResult] = useState<"all" | "Positive" | "Negative">("all");
  const [sortKey, setSortKey] = useState<SortKey>("generated_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // Modal
  const [viewReport, setViewReport] = useState<ReportRow | null>(null);
  const [reportSections, setReportSections] = useState<Record<string, string> | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get user's fused_results
      const { data: fused, error: fErr } = await supabase
        .from("fused_results")
        .select("job_id, patient_id, probability, risk_label")
        .eq("user_id", user.id);

      if (fErr) throw fErr;
      const fusedMap = Object.fromEntries((fused ?? []).map(f => [f.job_id, f]));
      const userJobIds = Object.keys(fusedMap);

      if (userJobIds.length === 0) {
        setReports([]);
        setLoading(false);
        return;
      }

      // Get clinical reports for these jobs
      const { data: clinicalReports, error: cErr } = await supabase
        .from("clinical_reports")
        .select("id, job_id, generated_at, llm_model, prompt_used")
        .in("job_id", userJobIds)
        .order("generated_at", { ascending: false });

      if (cErr) throw cErr;

      const rows: ReportRow[] = (clinicalReports ?? []).map(r => ({
        ...r,
        patient_id: fusedMap[r.job_id]?.patient_id ?? null,
        probability: fusedMap[r.job_id]?.probability ?? 0,
        risk_label: fusedMap[r.job_id]?.risk_label ?? "—",
      }));

      setReports(rows);
    } catch (e: any) {
      setError(e.message ?? "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }

  async function openReport(row: ReportRow) {
    setViewReport(row);
    setReportSections(null);
    setLoadingReport(true);
    try {
      const { data } = await supabase
        .from("clinical_reports")
        .select("report_sections")
        .eq("id", row.id)
        .single();
      setReportSections(data?.report_sections ?? null);
    } catch {
      setReportSections(null);
    } finally {
      setLoadingReport(false);
    }
  }

  // Sort toggle
  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  }

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <Minus size={12} color="var(--muted-foreground)" />;
    return sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  };

  // Filtered + sorted
  const filtered = useMemo(() => {
    let rows = [...reports];
    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter(r =>
        (r.patient_id ?? "").toLowerCase().includes(q) ||
        r.job_id.toLowerCase().includes(q)
      );
    }
    if (filterResult !== "all") rows = rows.filter(r => r.risk_label === filterResult);
    rows.sort((a, b) => {
      let va: string | number = a[sortKey] ?? "";
      let vb: string | number = b[sortKey] ?? "";
      if (sortKey === "probability") { va = a.probability; vb = b.probability; }
      const cmp = va < vb ? -1 : va > vb ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [reports, search, filterResult, sortKey, sortDir]);

  // Stats
  const stats = useMemo(() => {
    const total = reports.length;
    const positive = reports.filter(r => r.risk_label === "Positive").length;
    const negative = reports.filter(r => r.risk_label === "Negative").length;
    const avgConf = total > 0 ? reports.reduce((s, r) => s + r.probability, 0) / total : 0;
    return { total, positive, negative, avgConf };
  }, [reports]);

  const THStyle: React.CSSProperties = {
    textAlign: "left", padding: "0.6rem 0.75rem",
    fontSize: "0.73rem", fontWeight: 700, color: "var(--muted-foreground)",
    textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap",
    userSelect: "none", cursor: "pointer",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <div>
        <h1 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: 4 }}>Reports</h1>
        <p style={{ fontSize: "0.85rem", color: "var(--muted-foreground)" }}>Clinical reports generated from completed analyses.</p>
      </div>

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem" }}>
        {[
          { label: "Total Reports", value: stats.total, color: "#818cf8" },
          { label: "Positive", value: stats.positive, color: "#ef4444" },
          { label: "Negative", value: stats.negative, color: "#22c55e" },
          { label: "Avg. Confidence", value: `${(stats.avgConf * 100).toFixed(1)}%`, color: "#fb923c" },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, padding: "1rem" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: "1.6rem", fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Search + Filters */}
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, padding: "0.5rem 0.75rem", flex: 1, minWidth: 220 }}>
          <Search size={14} color="var(--muted-foreground)" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by patient ID or job ID…"
            style={{ background: "transparent", border: "none", outline: "none", fontSize: "0.85rem", color: "var(--foreground)", width: "100%" }}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Filter size={14} color="var(--muted-foreground)" />
          {(["all", "Positive", "Negative"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilterResult(f)}
              style={{
                padding: "0.4rem 0.75rem", borderRadius: 6, border: "1px solid var(--border)",
                background: filterResult === f ? "var(--primary)" : "transparent",
                color: filterResult === f ? "white" : "var(--foreground)",
                fontSize: "0.8rem", fontWeight: 500, cursor: "pointer",
              }}
            >
              {f === "all" ? "All" : f}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "0.75rem 1rem" }}>
          <AlertCircle size={15} color="#dc2626" />
          <span style={{ fontSize: "0.85rem", color: "#991b1b" }}>{error}</span>
        </div>
      )}

      {/* Table */}
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--muted-foreground)", fontSize: "0.85rem" }}>
            Loading reports…
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <FileText size={32} color="var(--muted-foreground)" style={{ margin: "0 auto 1rem" }} />
            <div style={{ color: "var(--muted-foreground)", fontSize: "0.875rem" }}>
              {reports.length === 0 ? "No reports yet. Run an analysis and generate a clinical report." : "No reports match your filters."}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
              <thead style={{ background: "var(--muted)" }}>
                <tr>
                  <th style={THStyle} onClick={() => toggleSort("generated_at")}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>Date <SortIcon k="generated_at" /></div>
                  </th>
                  <th style={THStyle} onClick={() => toggleSort("patient_id")}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>Patient <SortIcon k="patient_id" /></div>
                  </th>
                  <th style={THStyle}>Job ID</th>
                  <th style={THStyle} onClick={() => toggleSort("risk_label")}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>Result <SortIcon k="risk_label" /></div>
                  </th>
                  <th style={THStyle} onClick={() => toggleSort("probability")}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>Confidence <SortIcon k="probability" /></div>
                  </th>
                  <th style={THStyle}>Model</th>
                  <th style={{ ...THStyle, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, i) => (
                  <tr key={row.id} style={{ borderTop: "1px solid var(--border)", background: i % 2 === 0 ? "transparent" : "var(--muted)/20" }}>
                    <td style={{ padding: "0.75rem", color: "var(--muted-foreground)", whiteSpace: "nowrap" }}>
                      {new Date(row.generated_at).toLocaleDateString()}
                      <div style={{ fontSize: "0.72rem" }}>{new Date(row.generated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                    </td>
                    <td style={{ padding: "0.75rem", fontWeight: 500 }}>{row.patient_id ?? "—"}</td>
                    <td style={{ padding: "0.75rem", fontFamily: "var(--font-mono)", fontSize: "0.76rem", color: "var(--muted-foreground)", maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {row.job_id}
                    </td>
                    <td style={{ padding: "0.75rem" }}><RiskBadge label={row.risk_label} /></td>
                    <td style={{ padding: "0.75rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 60, height: 5, background: "var(--muted)", borderRadius: 3 }}>
                          <div style={{ width: `${row.probability * 100}%`, height: "100%", background: row.risk_label === "Positive" ? "#ef4444" : "#22c55e", borderRadius: 3 }} />
                        </div>
                        <span style={{ color: "var(--muted-foreground)" }}>{(row.probability * 100).toFixed(1)}%</span>
                      </div>
                    </td>
                    <td style={{ padding: "0.75rem", color: "var(--muted-foreground)", fontSize: "0.76rem" }}>{row.llm_model}</td>
                    <td style={{ padding: "0.75rem" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                        <button
                          onClick={() => openReport(row)}
                          title="View report"
                          style={{ display: "flex", alignItems: "center", gap: 4, padding: "0.35rem 0.7rem", border: "1px solid var(--border)", borderRadius: 6, background: "transparent", cursor: "pointer", fontSize: "0.78rem", color: "var(--foreground)" }}
                        >
                          <Eye size={13} /> View
                        </button>
                        <Link
                          href={`/researcher/results/${row.job_id}`}
                          title="Full result page"
                          style={{ display: "flex", alignItems: "center", gap: 4, padding: "0.35rem 0.7rem", border: "1px solid var(--border)", borderRadius: 6, background: "transparent", textDecoration: "none", fontSize: "0.78rem", color: "var(--primary)" }}
                        >
                          <Download size={13} /> Full
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Report viewer modal */}
      {viewReport && (
        <>
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 40 }}
            onClick={() => setViewReport(null)}
          />
          <div style={{
            position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
            background: "var(--card)", border: "1px solid var(--border)", borderRadius: 14,
            padding: "1.75rem", width: "min(680px, 95vw)", maxHeight: "85vh", overflowY: "auto",
            zIndex: 50, boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
          }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "1.25rem" }}>
              <div>
                <div style={{ fontSize: "1rem", fontWeight: 700 }}>Clinical Report</div>
                <div style={{ fontSize: "0.8rem", color: "var(--muted-foreground)", marginTop: 2 }}>
                  Patient: <strong>{viewReport.patient_id ?? "—"}</strong> · {new Date(viewReport.generated_at).toLocaleDateString()}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <RiskBadge label={viewReport.risk_label} />
                <button
                  onClick={() => setViewReport(null)}
                  style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--muted-foreground)", fontSize: "1.25rem", lineHeight: 1, padding: 4 }}
                >×</button>
              </div>
            </div>

            {loadingReport ? (
              <div style={{ padding: "2rem", textAlign: "center", color: "var(--muted-foreground)", fontSize: "0.85rem" }}>Loading…</div>
            ) : !reportSections ? (
              <div style={{ color: "var(--muted-foreground)", fontSize: "0.85rem" }}>Report content not available.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                {Object.entries(reportSections).map(([key, text]) => (
                  <div key={key} style={{ borderBottom: "1px solid var(--border)", paddingBottom: "1rem" }}>
                    <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--primary)", marginBottom: 6 }}>
                      {key.replace(/_/g, " ")}
                    </div>
                    <p style={{ fontSize: "0.875rem", lineHeight: 1.65, margin: 0, color: "var(--foreground)" }}>{String(text)}</p>
                  </div>
                ))}
                <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
                  Generated by {viewReport.llm_model}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}