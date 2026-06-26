"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search, Plus, Users, Brain, TrendingUp, TrendingDown,
  ChevronRight, AlertCircle, Loader2, X, UserPlus,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface Patient {
  id: string;
  patient_code: string;
  age: number | null;
  sex: string | null;
  notes: string | null;
  created_at: string;
  analysis_count?: number;
  latest_risk?: string | null;
  latest_probability?: number | null;
}

function RiskBadge({ label }: { label: string | null | undefined }) {
  if (!label) return <span style={{ color: "var(--muted-foreground)", fontSize: "0.75rem" }}>—</span>;
  const isPositive = label === "Positive";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      padding: "0.2rem 0.55rem", borderRadius: 20, fontSize: "0.72rem", fontWeight: 600,
      background: isPositive ? "#fef2f2" : "#f0fdf4",
      color: isPositive ? "#dc2626" : "#16a34a",
    }}>
      {isPositive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
      {label}
    </span>
  );
}

export default function PatientsPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [form, setForm] = useState({ patient_code: "", age: "", sex: "M", notes: "" });

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Load patients
      const { data: pts, error: pErr } = await supabase
        .from("patients")
        .select("id, patient_code, age, sex, notes, created_at")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false });

      if (pErr) throw pErr;
      const pList = pts ?? [];

      if (pList.length === 0) {
        setPatients([]);
        setLoading(false);
        return;
      }

      // Enrich with latest analysis data
      const ids = pList.map((p) => p.id);
      const { data: fused } = await supabase
        .from("fused_results")
        .select("patient_uuid, risk_label, probability, created_at")
        .in("patient_uuid", ids)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      const fusedByPatient: Record<string, { risk_label: string; probability: number; count: number }> = {};
      (fused ?? []).forEach((f) => {
        if (!f.patient_uuid) return;
        if (!fusedByPatient[f.patient_uuid]) {
          fusedByPatient[f.patient_uuid] = {
            risk_label: f.risk_label,
            probability: f.probability,
            count: 1,
          };
        } else {
          fusedByPatient[f.patient_uuid].count++;
        }
      });

      setPatients(
        pList.map((p) => ({
          ...p,
          analysis_count: fusedByPatient[p.id]?.count ?? 0,
          latest_risk: fusedByPatient[p.id]?.risk_label ?? null,
          latest_probability: fusedByPatient[p.id]?.probability ?? null,
        }))
      );
    } catch (e: any) {
      setError(e.message ?? "Failed to load patients");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    if (!form.patient_code.trim()) {
      setCreateError("Patient code is required");
      return;
    }
    setCreating(true);
    setCreateError("");
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase.from("patients").insert({
        patient_code: form.patient_code.trim().toUpperCase(),
        age: form.age ? parseInt(form.age) : null,
        sex: form.sex || null,
        notes: form.notes.trim() || null,
        created_by: user.id,
      });

      if (error) throw new Error(error.message);
      setShowCreate(false);
      setForm({ patient_code: "", age: "", sex: "M", notes: "" });
      load();
    } catch (e: any) {
      setCreateError(e.message ?? "Failed to create patient");
    } finally {
      setCreating(false);
    }
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return patients;
    const q = search.toLowerCase();
    return patients.filter((p) =>
      p.patient_code.toLowerCase().includes(q) ||
      (p.notes ?? "").toLowerCase().includes(q)
    );
  }, [patients, search]);

  const stats = useMemo(() => ({
    total: patients.length,
    positive: patients.filter((p) => p.latest_risk === "Positive").length,
    withAnalyses: patients.filter((p) => (p.analysis_count ?? 0) > 0).length,
  }), [patients]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h1 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: 4 }}>Patients</h1>
          <p style={{ fontSize: "0.85rem", color: "var(--muted-foreground)" }}>
            Manage patient records and view their analysis history.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "0.6rem 1.2rem", background: "var(--primary)", color: "white",
            border: "none", borderRadius: 10, cursor: "pointer", fontSize: "0.875rem", fontWeight: 600,
          }}
        >
          <UserPlus size={16} /> New Patient
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem" }}>
        {[
          { label: "Total Patients", value: stats.total, color: "#818cf8" },
          { label: "Analysed", value: stats.withAnalyses, color: "var(--primary)" },
          { label: "Positive Findings", value: stats.positive, color: "#ef4444" },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, padding: "1rem" }}>
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, padding: "0.5rem 0.875rem" }}>
        <Search size={15} color="var(--muted-foreground)" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by patient code or notes…"
          style={{ background: "transparent", border: "none", outline: "none", fontSize: "0.875rem", color: "var(--foreground)", width: "100%" }}
        />
        {search && (
          <button onClick={() => setSearch("")} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--muted-foreground)" }}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* Error */}
      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "0.75rem 1rem" }}>
          <AlertCircle size={15} color="#dc2626" />
          <span style={{ fontSize: "0.85rem", color: "#991b1b" }}>{error}</span>
        </div>
      )}

      {/* Patient list */}
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "3rem", gap: 10, color: "var(--muted-foreground)" }}>
            <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} />
            <span style={{ fontSize: "0.875rem" }}>Loading patients…</span>
            <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center" }}>
            <Users size={32} color="var(--muted-foreground)" style={{ margin: "0 auto 1rem" }} />
            <div style={{ fontWeight: 600, marginBottom: 8 }}>
              {patients.length === 0 ? "No patients yet" : "No patients match your search"}
            </div>
            <p style={{ fontSize: "0.875rem", color: "var(--muted-foreground)", marginBottom: "1.25rem" }}>
              {patients.length === 0
                ? "Create your first patient to start running analyses."
                : "Try a different search term."}
            </p>
            {patients.length === 0 && (
              <button
                onClick={() => setShowCreate(true)}
                style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "0.6rem 1.25rem", background: "var(--primary)", color: "white", border: "none", borderRadius: 8, cursor: "pointer", fontSize: "0.875rem", fontWeight: 600 }}
              >
                <Plus size={14} /> Create Patient
              </button>
            )}
          </div>
        ) : (
          <>
            <div style={{ background: "var(--muted)", padding: "0.5rem 1rem", display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1.5fr 40px", gap: "1rem", alignItems: "center" }}>
              {["Patient Code", "Age", "Sex", "Analyses", "Latest Result", ""].map((h) => (
                <div key={h} style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</div>
              ))}
            </div>
            {filtered.map((p, i) => (
              <Link
                key={p.id}
                href={`/researcher/patients/${p.id}`}
                style={{
                  display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr 1.5fr 40px", gap: "1rem",
                  padding: "0.875rem 1rem", alignItems: "center", textDecoration: "none", color: "var(--foreground)",
                  borderTop: i === 0 ? "none" : "1px solid var(--border)",
                  background: i % 2 === 0 ? "transparent" : "oklch(0 0 0 / 0.01)",
                  transition: "background 0.1s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "oklch(from var(--primary) l c h / 0.05)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = i % 2 === 0 ? "transparent" : "oklch(0 0 0 / 0.01)")}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{p.patient_code}</div>
                  <div style={{ fontSize: "0.72rem", color: "var(--muted-foreground)", marginTop: 2 }}>
                    {new Date(p.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div style={{ fontSize: "0.875rem", color: "var(--muted-foreground)" }}>{p.age ?? "—"}</div>
                <div style={{ fontSize: "0.875rem", color: "var(--muted-foreground)" }}>{p.sex ?? "—"}</div>
                <div>
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    padding: "0.15rem 0.5rem", borderRadius: 6, fontSize: "0.78rem", fontWeight: 600,
                    background: (p.analysis_count ?? 0) > 0 ? "oklch(from var(--primary) l c h / 0.1)" : "var(--muted)",
                    color: (p.analysis_count ?? 0) > 0 ? "var(--primary)" : "var(--muted-foreground)",
                  }}>
                    <Brain size={11} />
                    {p.analysis_count ?? 0}
                  </span>
                </div>
                <div>
                  {p.latest_risk ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <RiskBadge label={p.latest_risk} />
                      {p.latest_probability != null && (
                        <span style={{ fontSize: "0.78rem", color: "var(--muted-foreground)" }}>
                          {(p.latest_probability * 100).toFixed(1)}%
                        </span>
                      )}
                    </div>
                  ) : (
                    <span style={{ fontSize: "0.78rem", color: "var(--muted-foreground)" }}>No analysis</span>
                  )}
                </div>
                <ChevronRight size={16} color="var(--muted-foreground)" />
              </Link>
            ))}
          </>
        )}
      </div>

      {/* Create patient modal */}
      {showCreate && (
        <>
          <div
            style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 40 }}
            onClick={() => setShowCreate(false)}
          />
          <div style={{
            position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
            background: "var(--card)", border: "1px solid var(--border)", borderRadius: 14,
            padding: "1.75rem", width: "min(460px, 95vw)", zIndex: 50,
            boxShadow: "0 20px 60px rgba(0,0,0,0.15)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.25rem" }}>
              <div style={{ fontSize: "1rem", fontWeight: 700 }}>New Patient</div>
              <button onClick={() => setShowCreate(false)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--muted-foreground)", fontSize: "1.25rem" }}>×</button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
                  Patient Code *
                </label>
                <input
                  type="text"
                  value={form.patient_code}
                  onChange={(e) => setForm({ ...form, patient_code: e.target.value })}
                  placeholder="e.g. PAT-001"
                  style={{ width: "100%", padding: "0.6rem 0.75rem", border: "1px solid var(--border)", borderRadius: 8, background: "var(--background)", color: "var(--foreground)", fontSize: "0.875rem", outline: "none", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>Age</label>
                  <input
                    type="number"
                    min={0} max={150}
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    placeholder="e.g. 65"
                    style={{ width: "100%", padding: "0.6rem 0.75rem", border: "1px solid var(--border)", borderRadius: 8, background: "var(--background)", color: "var(--foreground)", fontSize: "0.875rem", outline: "none", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>Sex</label>
                  <select
                    value={form.sex}
                    onChange={(e) => setForm({ ...form, sex: e.target.value })}
                    style={{ width: "100%", padding: "0.6rem 0.75rem", border: "1px solid var(--border)", borderRadius: 8, background: "var(--background)", color: "var(--foreground)", fontSize: "0.875rem", outline: "none", boxSizing: "border-box" }}
                  >
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional clinical notes…"
                  rows={3}
                  style={{ width: "100%", padding: "0.6rem 0.75rem", border: "1px solid var(--border)", borderRadius: 8, background: "var(--background)", color: "var(--foreground)", fontSize: "0.875rem", outline: "none", resize: "vertical", boxSizing: "border-box" }}
                />
              </div>

              {createError && (
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 8, padding: "0.6rem 0.875rem" }}>
                  <AlertCircle size={14} color="#dc2626" />
                  <span style={{ fontSize: "0.82rem", color: "#991b1b" }}>{createError}</span>
                </div>
              )}

              <div style={{ display: "flex", gap: "0.75rem", marginTop: 4 }}>
                <button
                  onClick={() => setShowCreate(false)}
                  style={{ flex: 1, padding: "0.65rem", border: "1px solid var(--border)", borderRadius: 8, background: "transparent", cursor: "pointer", fontSize: "0.875rem", fontWeight: 500 }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={creating}
                  style={{ flex: 2, padding: "0.65rem", background: "var(--primary)", color: "white", border: "none", borderRadius: 8, cursor: creating ? "default" : "pointer", fontSize: "0.875rem", fontWeight: 600, opacity: creating ? 0.7 : 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
                >
                  {creating ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Creating…</> : "Create Patient"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
