"use client";

import { useState, useEffect } from "react";
import {
  User, Mail, Building2, Shield, Bell, Moon, Globe,
  Key, Activity, FileText, Users, LogOut,
  CheckCircle2, AlertCircle, Cpu, Code2, Brain,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { signOut } from "@/lib/auth";

const API = process.env.NEXT_PUBLIC_BACKEND_URL?.trim() ?? "";

interface ActivityStats {
  analyses: number;
  reports: number;
  patients: number;
}

interface VersionInfo {
  api_version: string;
  hf_repo: string;
}

function Section({ title, icon: Icon, children }: {
  title: string; icon: React.ElementType; children: React.ReactNode;
}) {
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "1rem 1.25rem", borderBottom: "1px solid var(--border)", background: "var(--muted)" }}>
        <Icon size={15} color="var(--primary)" />
        <span style={{ fontSize: "0.875rem", fontWeight: 600 }}>{title}</span>
      </div>
      <div style={{ padding: "1.25rem" }}>
        {children}
      </div>
    </div>
  );
}

function Field({ label, value, editable, onChange, type = "text" }: {
  label: string; value: string; editable?: boolean; onChange?: (v: string) => void; type?: string;
}) {
  return (
    <div style={{ marginBottom: "1rem" }}>
      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
        {label}
      </label>
      {editable ? (
        <input
          type={type}
          value={value}
          onChange={e => onChange?.(e.target.value)}
          style={{ width: "100%", padding: "0.6rem 0.75rem", border: "1px solid var(--border)", borderRadius: 8, background: "var(--background)", color: "var(--foreground)", fontSize: "0.875rem", outline: "none", boxSizing: "border-box" }}
        />
      ) : (
        <div style={{ padding: "0.6rem 0.75rem", background: "var(--muted)", borderRadius: 8, fontSize: "0.875rem", color: value ? "var(--foreground)" : "var(--muted-foreground)" }}>
          {value || "—"}
        </div>
      )}
    </div>
  );
}

function Toggle({ label, desc, value, onChange }: {
  label: string; desc?: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.75rem 0", borderBottom: "1px solid var(--border)" }}>
      <div>
        <div style={{ fontSize: "0.875rem", fontWeight: 500 }}>{label}</div>
        {desc && <div style={{ fontSize: "0.78rem", color: "var(--muted-foreground)", marginTop: 2 }}>{desc}</div>}
      </div>
      <button
        onClick={() => onChange(!value)}
        style={{
          width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer",
          background: value ? "var(--primary)" : "var(--muted)",
          position: "relative", transition: "background 0.2s", flexShrink: 0,
        }}
      >
        <div style={{
          width: 18, height: 18, borderRadius: "50%", background: "white",
          position: "absolute", top: 3, left: value ? 23 : 3,
          transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
        }} />
      </button>
    </div>
  );
}

export default function AccountPage() {
  // User state
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [hospital, setHospital] = useState("");
  const [role, setRole] = useState("researcher");
  const [initials, setInitials] = useState("?");

  // Preferences
  const [darkMode, setDarkMode] = useState(false);
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [autoReport, setAutoReport] = useState(false);

  // Status
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // Activity
  const [activity, setActivity] = useState<ActivityStats>({ analyses: 0, reports: 0, patients: 0 });

  // Version
  const [versionInfo, setVersionInfo] = useState<VersionInfo>({ api_version: "—", hf_repo: "Kashish-jain/Parkinsons-trained-models" });

  // Password change
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState("");

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      setEmail(user.email ?? "");
      const meta = user.user_metadata;
      const name = meta?.full_name ?? meta?.name ?? "";
      setFullName(name);
      setHospital(meta?.hospital ?? "");
      setInitials(name ? name.charAt(0).toUpperCase() : (user.email?.charAt(0).toUpperCase() ?? "?"));

      // Load profile role
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      if (profile?.role) setRole(profile.role);

      // Load activity stats
      const [analysesRes, patientsRes, reportsRes] = await Promise.all([
        supabase.from("fused_results").select("job_id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("patients").select("id", { count: "exact", head: true }).eq("created_by", user.id),
        // clinical_reports has no direct user_id; filter via job_id IN user's fused_results
        supabase.from("fused_results").select("job_id").eq("user_id", user.id).then(async ({ data: jobs }) => {
          const jobIds = (jobs ?? []).map((j: any) => j.job_id);
          if (!jobIds.length) return { count: 0 };
          const res = await supabase.from("clinical_reports").select("id", { count: "exact", head: true }).in("job_id", jobIds);
          return res;
        }),
      ]);
      setActivity({
        analyses: analysesRes.count ?? 0,
        patients: patientsRes.count ?? 0,
        reports: reportsRes.count ?? 0,
      });

      // Fetch backend version
      try {
        const res = await fetch(`${API}/`);
        if (res.ok) {
          const data = await res.json();
          setVersionInfo(v => ({ ...v, api_version: data.version ?? "1.0.0" }));
        }
      } catch { /* backend may be sleeping on free tier */ }
    }
    init();
  }, []);

  async function saveProfile() {
    setSaving(true);
    setSaveMsg("");
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: fullName, hospital },
      });
      if (error) throw error;
      setInitials(fullName.charAt(0).toUpperCase() || email.charAt(0).toUpperCase());
      setSaveMsg("Profile saved.");
    } catch (e: any) {
      setSaveMsg(e.message ?? "Save failed");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(""), 3000);
    }
  }

  async function changePassword() {
    setPwMsg("");
    if (!newPw || newPw.length < 6) { setPwMsg("Password must be at least 6 characters."); return; }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPw });
      if (error) throw error;
      setPwMsg("Password updated successfully.");
      setCurrentPw("");
      setNewPw("");
    } catch (e: any) {
      setPwMsg(e.message ?? "Failed to update password");
    }
    setTimeout(() => setPwMsg(""), 4000);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", maxWidth: 720 }}>
      <div>
        <h1 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: 4 }}>Account</h1>
        <p style={{ fontSize: "0.85rem", color: "var(--muted-foreground)" }}>Manage your profile, preferences, and account settings.</p>
      </div>

      {/* Avatar + name banner */}
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.5rem", display: "flex", alignItems: "center", gap: "1.25rem" }}>
        <div style={{
          width: 64, height: 64, borderRadius: "50%", background: "var(--primary)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "1.5rem", fontWeight: 700, color: "white", flexShrink: 0,
        }}>
          {initials}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{fullName || email}</div>
          <div style={{ fontSize: "0.82rem", color: "var(--muted-foreground)" }}>{email}</div>
          <div style={{ marginTop: 6 }}>
            <span style={{ display: "inline-block", padding: "0.18rem 0.6rem", background: "oklch(from var(--primary) l c h / 0.1)", color: "var(--primary)", borderRadius: 20, fontSize: "0.73rem", fontWeight: 600, textTransform: "capitalize" }}>
              {role}
            </span>
          </div>
        </div>
      </div>

      {/* Profile */}
      <Section title="Profile" icon={User}>
        <Field label="Full Name" value={fullName} editable onChange={setFullName} />
        <Field label="Email" value={email} />
        <Field label="Hospital / Institution" value={hospital} editable onChange={setHospital} />
        <Field label="Role" value={role} />

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={saveProfile}
            disabled={saving}
            style={{ padding: "0.6rem 1.25rem", background: "var(--primary)", color: "white", border: "none", borderRadius: 8, cursor: saving ? "not-allowed" : "pointer", fontSize: "0.875rem", fontWeight: 600, opacity: saving ? 0.7 : 1 }}
          >
            {saving ? "Saving…" : "Save Profile"}
          </button>
          {saveMsg && (
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.82rem", color: saveMsg.includes("saved") ? "#16a34a" : "#dc2626" }}>
              {saveMsg.includes("saved") ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              {saveMsg}
            </div>
          )}
        </div>
      </Section>

      {/* Security */}
      <Section title="Security" icon={Shield}>
        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
            New Password
          </label>
          <input
            type="password"
            value={newPw}
            onChange={e => setNewPw(e.target.value)}
            placeholder="Min. 6 characters"
            style={{ width: "100%", padding: "0.6rem 0.75rem", border: "1px solid var(--border)", borderRadius: 8, background: "var(--background)", color: "var(--foreground)", fontSize: "0.875rem", outline: "none", boxSizing: "border-box" }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={changePassword}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "0.6rem 1.25rem", background: "var(--secondary)", color: "var(--foreground)", border: "1px solid var(--border)", borderRadius: 8, cursor: "pointer", fontSize: "0.875rem", fontWeight: 600 }}
          >
            <Key size={14} /> Update Password
          </button>
          {pwMsg && (
            <div style={{ fontSize: "0.82rem", color: pwMsg.includes("success") ? "#16a34a" : "#dc2626" }}>
              {pwMsg}
            </div>
          )}
        </div>
      </Section>

      {/* Preferences */}
      <Section title="Preferences" icon={Bell}>
        <Toggle
          label="Dark Mode"
          desc="Switch to dark theme"
          value={darkMode}
          onChange={setDarkMode}
        />
        <Toggle
          label="Email Notifications"
          desc="Receive email when analysis completes"
          value={emailNotifs}
          onChange={setEmailNotifs}
        />
        <Toggle
          label="Auto-generate Reports"
          desc="Automatically generate clinical report after each analysis"
          value={autoReport}
          onChange={setAutoReport}
        />
      </Section>

      {/* Activity */}
      <Section title="Activity Summary" icon={Activity}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1rem" }}>
          {[
            { label: "Analyses Run", value: activity.analyses, icon: Activity, color: "#818cf8" },
            { label: "Reports Generated", value: activity.reports, icon: FileText, color: "#34d399" },
            { label: "Patients Added", value: activity.patients, icon: Users, color: "#fb923c" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} style={{ textAlign: "center", padding: "1rem", background: "var(--muted)", borderRadius: 10 }}>
              <Icon size={22} color={color} style={{ margin: "0 auto 0.5rem" }} />
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>{value}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--muted-foreground)", marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* API / Version info */}
      <Section title="System Information" icon={Cpu}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          {[
            { label: "Backend Version", value: `v${versionInfo.api_version}`, icon: Code2 },
            { label: "Frontend", value: "Next.js 16", icon: Globe },
            { label: "HF Model Repo", value: versionInfo.hf_repo, icon: Brain },
            { label: "API Endpoint", value: API.replace("https://", ""), icon: Cpu },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} style={{ padding: "0.75rem 1rem", background: "var(--muted)", borderRadius: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                <Icon size={13} color="var(--muted-foreground)" />
                <span style={{ fontSize: "0.73rem", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</span>
              </div>
              <div style={{ fontSize: "0.82rem", fontFamily: "var(--font-mono)", color: "var(--foreground)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Danger zone */}
      <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 12, padding: "1.25rem" }}>
        <div style={{ fontSize: "0.875rem", fontWeight: 600, color: "#dc2626", marginBottom: "0.5rem" }}>Sign Out</div>
        <p style={{ fontSize: "0.82rem", color: "#991b1b", margin: "0 0 0.75rem" }}>
          You'll be signed out of your account on this device.
        </p>
        <button
          onClick={signOut}
          style={{ display: "flex", alignItems: "center", gap: 7, padding: "0.65rem 1.25rem", background: "#dc2626", color: "white", border: "none", borderRadius: 8, cursor: "pointer", fontSize: "0.875rem", fontWeight: 600 }}
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>
    </div>
  );
}