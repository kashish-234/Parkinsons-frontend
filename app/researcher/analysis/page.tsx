// app/researcher/analysis/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import {
  Mic, PenLine, Keyboard, Moon, Brain,
  Upload, CheckCircle2, AlertCircle, Loader2, ChevronRight,
  BarChart2, RotateCcw, X, Plus, Search, UserPlus,
  Activity,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  predictApi,
  generateReportApi,
  searchPatients,
  createPatient,
  type PredictResult,
  type ReportResponse,
  type Patient,
} from "@/lib/researcher-api";
import {
  RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from "recharts";

// ── Modalities ────────────────────────────────────────────────────────────────
const MODALITIES = [
  { key: "speech", label: "Speech", icon: Mic, accept: ".wav,.mp3,.csv", hint: "WAV/MP3 or acoustic CSV" },
  { key: "handwriting", label: "Handwriting", icon: PenLine, accept: ".csv,.svg,.png,.jpg", hint: "CSV or image" },
  { key: "tapping", label: "Finger Tap", icon: Keyboard, accept: ".json,.csv", hint: "JSON/CSV" },
  { key: "gait", label: "Gait", icon: Activity, accept: ".csv,.png,.jpg", hint: "CSV or image" },
  { key: "rem", label: "REM Sleep", icon: Moon, accept: ".edf,.csv", hint: "EDF or CSV" },
  { key: "neuroimaging", label: "Neuroimaging", icon: Brain, accept: ".nii,.nii.gz,.png,.jpg", hint: "NIfTI or image" },
] as const;

type ModalityKey = (typeof MODALITIES)[number]["key"];

// ── Step Indicator ────────────────────────────────────────────────────────────
function Step({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-7 h-7 rounded-full flex items-center justify-center font-semibold text-sm
          ${done ? "bg-green-500 text-white" : active ? "bg-purple-600 text-white" : "bg-slate-200 text-slate-600"}
        `}
      >
        {done ? <CheckCircle2 size={16} /> : n}
      </div>
      <span className={`text-sm font-medium ${active ? "text-slate-900 font-semibold" : "text-slate-600"}`}>
        {label}
      </span>
    </div>
  );
}

// ── Confidence Gauge ──────────────────────────────────────────────────────────
function ConfidenceGauge({ probability }: { probability: number }) {
  const pct = Math.round(probability * 100);
  const color = probability >= 0.75 ? "#ef4444" : probability >= 0.5 ? "#f97316" : "#22c55e";

  return (
    <div className="text-center">
      <ResponsiveContainer width="100%" height={160}>
        <RadialBarChart cx="50%" cy="75%" innerRadius="60%" outerRadius="90%" startAngle={180} endAngle={0} data={[{ value: pct, fill: color }]} barSize={18}>
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar background dataKey="value" cornerRadius={8} angleAxisId={0} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="text-4xl font-bold -mt-10" style={{ color }}>{pct}%</div>
      <div className="text-xs text-slate-500 mt-1">Confidence Score</div>
    </div>
  );
}

// ── SHAP Bar ──────────────────────────────────────────────────────────────────
function ShapBar({ features }: { features: { name: string; value: number }[] }) {
  if (!features || features.length === 0) {
    return <div className="text-center text-slate-500 text-sm py-4">No SHAP data available</div>;
  }

  const top = features.slice(0, 8).map((f) => ({
    name: f.name.length > 20 ? f.name.slice(0, 18) + "…" : f.name,
    value: Math.abs(f.value),
    positive: f.value > 0,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={top} layout="vertical" margin={{ left: 10, right: 20, top: 5, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
        <XAxis type="number" tick={{ fontSize: 10, fill: "#6b7280" }} />
        <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "#111827" }} width={120} />
        <Tooltip
          formatter={(v: any, _: any, props: any) => [`${Number(v).toFixed(4)} (${props.payload.positive ? "↑ Risk" : "↓ Risk"})`, "SHAP"]}
          contentStyle={{ fontSize: "0.8rem", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8 }}
        />
        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
          {top.map((entry, i) => <Cell key={i} fill={entry.positive ? "#ef4444" : "#22c55e"} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// ── Result Panel ──────────────────────────────────────────────────────────────
function ResultPanel({
  result,
  report,
  onGenerateReport,
  generatingReport,
  error,
}: {
  result: PredictResult;
  report: ReportResponse | null;
  onGenerateReport: () => void;
  generatingReport: boolean;
  error: string;
}) {
  const isPositive = result.risk_label === "Positive";
  const riskColor = isPositive ? "#ef4444" : "#22c55e";
  const riskBg = isPositive ? "#fef2f2" : "#f0fdf4";

  const shapFeatures = result.report_json?.shap_features
    ? Object.entries(result.report_json.shap_features).map(([name, value]) => ({
      name,
      value: typeof value === "number" ? value : 0,
    }))
    : result.report_json?.top_features
    ? (result.report_json.top_features as { name: string; value: number }[])
    : [];

  return (
    <div className="space-y-5">
      {/* Summary card */}
      <div className="grid grid-cols-2 gap-6 p-6 rounded-lg border-2" style={{ background: riskBg, borderColor: `${riskColor}30` }}>
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Prediction</p>
          <p className="text-3xl font-bold" style={{ color: riskColor }}>{result.risk_label}</p>
          <p className="text-sm text-slate-600 mt-2">Patient: <strong>{result.patient_id}</strong></p>
          <div className="flex gap-2 flex-wrap mt-3">
            {result.available_modalities.map((m) => (
              <span key={m} className="text-xs px-2 py-1 bg-white border border-slate-200 rounded-full capitalize">
                {m}
              </span>
            ))}
          </div>
        </div>
        <ConfidenceGauge probability={result.probability} />
      </div>

      {/* CI Bar */}
      <div className="p-4 bg-white border border-slate-200 rounded-lg">
        <p className="text-sm font-semibold mb-3">Confidence Interval</p>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-600 w-8">{(result.ci_low * 100).toFixed(0)}%</span>
          <div className="flex-1 relative h-2 bg-slate-200 rounded">
            <div
              className="absolute top-0 bottom-0 rounded"
              style={{
                left: `${result.ci_low * 100}%`,
                right: `${(1 - result.ci_high) * 100}%`,
                background: "var(--primary)",
                opacity: 0.3,
              }}
            />
            <div
              className="absolute -top-1.5 w-4 h-4 bg-purple-600 rounded-full border-2 border-white shadow-sm"
              style={{ left: `calc(${result.probability * 100}% - 8px)` }}
            />
          </div>
          <span className="text-xs text-slate-600 w-8 text-right">{(result.ci_high * 100).toFixed(0)}%</span>
        </div>
        <p className="text-xs text-slate-600 text-center mt-2">
          Point estimate: <strong>{(result.probability * 100).toFixed(1)}%</strong>
        </p>
      </div>

      {/* Modality Weights */}
      {Object.keys(result.modality_weights).length > 0 && (
        <div className="p-4 bg-white border border-slate-200 rounded-lg">
          <p className="text-sm font-semibold mb-4">Modality Weights</p>
          <div className="space-y-3">
            {Object.entries(result.modality_weights).map(([mod, weight]) => (
              <div key={mod}>
                <div className="flex justify-between mb-1">
                  <span className="text-sm capitalize">{mod}</span>
                  <span className="text-sm text-slate-600">{(weight * 100).toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-slate-200 rounded">
                  <div
                    className="h-full bg-purple-600 rounded transition-all"
                    style={{ width: `${weight * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SHAP Features */}
      {shapFeatures.length > 0 && (
        <div className="p-4 bg-white border border-slate-200 rounded-lg">
          <p className="text-sm font-semibold mb-4">Feature Importance (SHAP)</p>
          <ShapBar features={shapFeatures} />
        </div>
      )}

      {/* Clinical Report */}
      {report && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm font-semibold text-blue-900 mb-3">Clinical Report</p>
          <div className="space-y-3 text-sm text-blue-800">
            {Object.entries(report.report_sections).map(([key, value]) => (
              <div key={key}>
                <p className="font-medium capitalize">{key.replace(/_/g, " ")}</p>
                <p className="text-sm mt-1">{value}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-blue-600 mt-3">Generated: {new Date(report.generated_at).toLocaleString()}</p>
        </div>
      )}

      {/* Generate Report Button */}
      {!report && (
        <button
          onClick={onGenerateReport}
          disabled={generatingReport}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {generatingReport ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Generating Report…
            </>
          ) : (
            <>
              <BarChart2 size={16} />
              Generate Clinical Report
            </>
          )}
        </button>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
          <AlertCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
    </div>
  );
}

// ── Patient Picker ────────────────────────────────────────────────────────────
function PatientPicker({
  onSelect,
}: {
  onSelect: (patient: Patient | null, code: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Patient[]>([]);
  const [selected, setSelected] = useState<Patient | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createData, setCreateData] = useState({ age: 0, sex: "M", notes: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSearch(q: string) {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    try {
      setLoading(true);
      const patients = await searchPatients(q);
      setResults(patients);
      setError("");
    } catch (e: any) {
      setError(e.message || "Search failed");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    try {
      setLoading(true);
      if (!search.trim()) {
        setError("Patient code required");
        return;
      }
      const newPatient = await createPatient(search, createData.age, createData.sex, createData.notes);
      setSelected(newPatient);
      onSelect(newPatient, newPatient.patient_code);
      setShowCreate(false);
      setSearch("");
      setError("");
    } catch (e: any) {
      setError(e.message || "Create failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search patient ID or code…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                handleSearch(e.target.value);
              }}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            {loading && <Loader2 size={16} className="absolute right-3 top-2.5 text-slate-400 animate-spin" />}
          </div>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
          >
            <Plus size={16} />
            New
          </button>
        </div>

        {results.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-300 rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
            {results.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setSelected(p);
                  onSelect(p, p.patient_code);
                  setSearch("");
                  setResults([]);
                }}
                className="w-full text-left px-4 py-2 hover:bg-slate-100 border-b border-slate-100 last:border-0 flex justify-between items-center"
              >
                <div>
                  <p className="font-medium">{p.patient_code}</p>
                  <p className="text-xs text-slate-500">{p.age}y • {p.sex}</p>
                </div>
                <ChevronRight size={14} className="text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg flex justify-between items-center">
          <div>
            <p className="font-medium text-green-900">{selected.patient_code}</p>
            <p className="text-sm text-green-700">{selected.age}y • {selected.sex}</p>
          </div>
          <CheckCircle2 size={18} className="text-green-600" />
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
          <AlertCircle size={16} className="text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {showCreate && (
        <div className="p-4 bg-slate-50 border border-slate-300 rounded-lg space-y-3">
          <p className="font-medium text-sm">Create New Patient</p>
          <input
            type="number"
            placeholder="Age"
            value={createData.age}
            onChange={(e) => setCreateData({ ...createData, age: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={createData.sex}
            onChange={(e) => setCreateData({ ...createData, sex: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="M">Male</option>
            <option value="F">Female</option>
          </select>
          <textarea
            placeholder="Notes (optional)"
            value={createData.notes}
            onChange={(e) => setCreateData({ ...createData, notes: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            rows={2}
          />
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={loading} className="flex-1 px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm font-medium disabled:opacity-50">
              Create
            </button>
            <button onClick={() => setShowCreate(false)} className="flex-1 px-3 py-2 bg-slate-300 text-slate-900 rounded-lg hover:bg-slate-400 text-sm font-medium">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Modality Card ─────────────────────────────────────────────────────────────
function ModalityCard({
  modality,
  selected,
  files,
  uploadProgress,
  onToggle,
  onAddFiles,
  onRemoveFile,
}: {
  modality: (typeof MODALITIES)[number];
  selected: boolean;
  files: File[];
  uploadProgress: Record<string, number>;
  onToggle: () => void;
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (index: number) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const Icon = modality.icon;

  function handleAddFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files || []);
    if (picked.length > 0) onAddFiles(picked);
    // Reset so the same file can be re-added next time
    e.target.value = "";
  }

  return (
    <div
      className={`rounded-lg border-2 transition ${
        selected ? "border-purple-500 bg-purple-50" : "border-slate-200 bg-white"
      }`}
    >
      {/* ── Header — clicking here toggles selection ── */}
      <div
        onClick={onToggle}
        className="p-4 cursor-pointer hover:opacity-80 select-none"
      >
        <div className="flex items-start justify-between">
          <Icon className={`w-6 h-6 mb-2 ${selected ? "text-purple-600" : "text-slate-600"}`} />
          {/* Checkbox-style indicator */}
          <div
            className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center mt-0.5 ${
              selected ? "border-purple-600 bg-purple-600" : "border-slate-300"
            }`}
          >
            {selected && (
              <svg viewBox="0 0 10 8" className="w-2.5 h-2.5" fill="none">
                <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        </div>
        <h4 className="font-medium text-sm">{modality.label}</h4>
        <p className="text-xs text-slate-500 mt-0.5">{modality.hint}</p>
      </div>

      {/* ── File area — clicks here do NOT toggle the card ── */}
      {selected && (
        <div
          className="px-4 pb-4 space-y-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full text-xs py-1.5 px-2 bg-purple-600 text-white rounded hover:bg-purple-700 flex items-center justify-center gap-1"
          >
            <Upload size={12} /> Add Files
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={modality.accept}
            onChange={handleAddFiles}
            className="hidden"
          />

          {files.length > 0 && (
            <div className="text-xs space-y-1">
              {files.map((f, i) => (
                <div
                  key={i}
                  className="flex items-center gap-1 p-1.5 bg-white rounded border border-slate-200"
                >
                  <CheckCircle2 size={11} className="text-green-500 flex-shrink-0" />
                  <span className="truncate flex-1 text-slate-700">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveFile(i)}
                    className="text-red-400 hover:text-red-600 flex-shrink-0 ml-1"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
              <p className="text-slate-400 text-center pt-0.5">
                {files.length} file{files.length > 1 ? "s" : ""} ready
              </p>
            </div>
          )}

          {files.length === 0 && (
            <p className="text-xs text-slate-400 text-center py-1">No files added yet</p>
          )}

          {uploadProgress[modality.key] !== undefined && (
            <div className="w-full h-1 bg-slate-200 rounded overflow-hidden">
              <div
                className="h-full bg-purple-600 transition-all"
                style={{ width: `${uploadProgress[modality.key]}%` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AnalysisPage() {
  const [step, setStep] = useState(1);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patientCode, setPatientCode] = useState("");
  const [selectedModalities, setSelectedModalities] = useState<Set<ModalityKey>>(new Set());
  const [files, setFiles] = useState<Record<ModalityKey, File[]>>({} as Record<ModalityKey, File[]>);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PredictResult | null>(null);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [reportError, setReportError] = useState("");

  function toggleModality(key: ModalityKey) {
    const newSet = new Set(selectedModalities);
    if (newSet.has(key)) {
      newSet.delete(key);
      const newFiles = { ...files };
      delete newFiles[key];
      setFiles(newFiles);
    } else {
      newSet.add(key);
    }
    setSelectedModalities(newSet);
  }

  function addFiles(modality: ModalityKey, newFiles: File[]) {
    setFiles((prev) => ({
      ...prev,
      [modality]: [...(prev[modality] ?? []), ...newFiles],
    }));
  }

  function removeFile(modality: ModalityKey, index: number) {
    setFiles((prev) => ({
      ...prev,
      [modality]: prev[modality]?.filter((_, i) => i !== index) ?? [],
    }));
  }

  async function handleSubmit() {
    if (!patientCode.trim()) {
      setError("Select a patient first");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const jobId = `job-${Date.now()}`;

      // Build modality → File[] map for only selected modalities that have files
      const modalityFiles: Record<string, File[]> = {};
      for (const modality of selectedModalities) {
        const mFiles = files[modality] ?? [];
        if (mFiles.length > 0) modalityFiles[modality] = mFiles;
      }

      if (Object.keys(modalityFiles).length === 0) {
        throw new Error("Please upload files for at least one modality.");
      }

      // Send files directly to backend as multipart/form-data — no storage bucket needed
      const patientUuid = selectedPatient?.id ?? "";
      const displayCode = selectedPatient?.patient_code ?? patientCode;
      const res = await predictApi(
        patientUuid,
        displayCode,
        jobId,
        modalityFiles,
        (modality, progress) =>
          setUploadProgress((prev) => ({ ...prev, [modality]: progress }))
      );
      setResult(res);
      setStep(3);
    } catch (e: any) {
      setError(e.message ?? "Analysis failed");
    } finally {
      setLoading(false);
      setUploadProgress({});
    }
  }

  async function handleGenerateReport() {
    if (!result) return;
    setGeneratingReport(true);
    setReportError("");
    try {
      const rep = await generateReportApi(result.job_id);
      setReport(rep);
    } catch (e: any) {
      setReportError(e.message ?? "Report generation failed");
    } finally {
      setGeneratingReport(false);
    }
  }

  function handleReset() {
    setStep(1);
    setResult(null);
    setReport(null);
    setSelectedPatient(null);
    setPatientCode("");
    setSelectedModalities(new Set());
    setFiles({} as Record<ModalityKey, File[]>);
    setError("");
    setReportError("");
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">New Analysis</h1>
          <p className="text-slate-600 text-sm mt-1">Upload multi-modal biomarker data and run PD risk prediction</p>
        </div>
        {step === 3 && (
          <button
            onClick={handleReset}
            className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 text-sm font-medium flex items-center gap-2"
          >
            <RotateCcw size={14} /> New Analysis
          </button>
        )}
      </div>

      {/* Steps */}
      <div className="flex items-center gap-4">
        <Step n={1} label="Patient" active={step === 1} done={step > 1} />
        <div className="w-8 h-px bg-slate-300" />
        <Step n={2} label="Upload & Analyse" active={step === 2} done={step > 2} />
        <div className="w-8 h-px bg-slate-300" />
        <Step n={3} label="Results" active={step === 3} done={false} />
      </div>

      {/* Error banner */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
          <AlertCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5" />
          <span className="text-sm text-red-700 flex-1">{error}</span>
          <button onClick={() => setError("")} className="text-red-600 hover:text-red-700">
            ×
          </button>
        </div>
      )}

      {/* Step 1: Patient */}
      {step === 1 && (
        <div className="p-6 bg-white border border-slate-200 rounded-lg space-y-4">
          <h2 className="font-semibold">Select Patient</h2>
          <PatientPicker onSelect={(p, code) => { setSelectedPatient(p); setPatientCode(code); }} />
          <div className="flex justify-end">
            <button
              onClick={() => { if (!patientCode.trim()) { setError("Select or create a patient"); return; } setStep(2); }}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium flex items-center gap-2"
            >
              Continue <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Modalities */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="p-3 bg-slate-100 rounded-lg text-sm font-medium">
            Patient: <span className="font-bold">{patientCode}</span>
          </div>

          <div>
            <h2 className="font-semibold mb-2">Select Modalities</h2>
            <p className="text-sm text-slate-600 mb-4">
              You can upload multiple files per modality (e.g., 3 handwriting samples). The model averages them.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {MODALITIES.map((m) => (
                <ModalityCard
                  key={m.key}
                  modality={m}
                  selected={selectedModalities.has(m.key)}
                  files={files[m.key] ?? []}
                  uploadProgress={uploadProgress}
                  onToggle={() => toggleModality(m.key)}
                  onAddFiles={(fl) => addFiles(m.key, fl)}
                  onRemoveFile={(i) => removeFile(m.key, i)}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 font-medium">
              Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || selectedModalities.size === 0}
              className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 font-medium flex items-center justify-center gap-2"
            >
              {loading ? (
                <><Loader2 size={16} className="animate-spin" /> Running analysis…</>
              ) : (
                <><Brain size={16} /> Run Analysis</>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {step === 3 && result && (
        <ResultPanel
          result={result}
          report={report}
          onGenerateReport={handleGenerateReport}
          generatingReport={generatingReport}
          error={reportError}
        />
      )}
    </div>
  );
}