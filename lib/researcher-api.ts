// lib/researcher-api.ts
import { supabase } from "@/lib/supabase";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "https://parkinsons-backend-5xh2.onrender.com";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface Patient {
  id: string;
  patient_code: string;
  age: number;
  sex: string;
  notes: string;
  created_by: string;
  created_at: string;
}

export interface PredictResult {
  job_id: string;
  patient_id: string;
  probability: number;
  risk_label: "Positive" | "Negative";
  ci_low: number;
  ci_high: number;
  modality_weights: Record<string, number>;
  available_modalities: string[];
  fusion_model_version: string;
  report_json?: Record<string, any>;
}

export interface ReportResponse {
  job_id: string;
  report_sections: Record<string, string>;
  n_similar_cases_used?: number;
  llm_model: string;
  generated_at: string;
  prompt_used?: string;
  retrieved_cases?: string[];
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

async function getAuthHeader(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return { Authorization: `Bearer ${session.access_token}` };
}

// ============================================================================
// PATIENT MANAGEMENT — direct Supabase calls (RLS enforced)
// ============================================================================

export async function searchPatients(query: string): Promise<Patient[]> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("patients")
    .select("id, patient_code, age, sex, notes, created_by, created_at")
    .eq("created_by", user.id)
    .ilike("patient_code", `%${query}%`)
    .limit(10);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createPatient(
  patientCode: string,
  age: number,
  sex: string,
  notes = ""
): Promise<Patient> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("patients")
    .insert({ patient_code: patientCode, age, sex, notes, created_by: user.id })
    .select("id, patient_code, age, sex, notes, created_by, created_at")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function getPatientById(patientId: string): Promise<Patient> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data, error } = await supabase
    .from("patients")
    .select("id, patient_code, age, sex, notes, created_by, created_at")
    .eq("id", patientId)
    .eq("created_by", user.id)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ============================================================================
// PREDICTION / ANALYSIS
// Files are sent directly to the backend as multipart/form-data.
// No Supabase Storage bucket is used — files live only in backend /tmp
// for the duration of inference, then are deleted immediately.
//
// modalityFiles: map of modality key → File[]
//   e.g. { speech: [File], gait: [File, File] }
// ============================================================================

export async function predictApi(
  patientUuid: string,
  patientCode: string,
  jobId: string,
  modalityFiles: Record<string, File[]>,
  onProgress?: (modality: string, percent: number) => void
): Promise<PredictResult> {
  const headers = await getAuthHeader();
  // Do NOT set Content-Type — browser sets it automatically with the boundary

  const form = new FormData();
  form.append("patient_id", patientCode);
  form.append("patient_uuid", patientUuid);
  form.append("job_id", jobId);

  let fileCount = 0;
  for (const [modality, files] of Object.entries(modalityFiles)) {
    for (const file of files) {
      form.append(modality, file, file.name);
      fileCount++;
    }
  }

  if (fileCount === 0) {
    throw new Error("No files selected — please upload at least one modality file.");
  }

  // Signal 50% when upload starts (no real XHR progress without XMLHttpRequest)
  Object.keys(modalityFiles).forEach((m) => onProgress?.(m, 50));

  const response = await fetch(`${BACKEND_URL}/api/predict`, {
    method: "POST",
    headers, // Authorization only — no Content-Type
    body: form,
  });

  Object.keys(modalityFiles).forEach((m) => onProgress?.(m, 100));

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(err.detail || "Prediction failed");
  }

  const result = await response.json();

  // Normalise risk label: backend now returns "Positive"/"Negative" but guard
  // against legacy "high"/"low"/"borderline" just in case.
  const rawLabel: string = result.risk_label ?? "";
  const risk_label: "Positive" | "Negative" =
    rawLabel === "Positive" || rawLabel === "high"
      ? "Positive"
      : "Negative";

  return {
    job_id: result.job_id,
    patient_id: result.patient_id,
    probability: result.probability,
    risk_label,
    ci_low: result.ci_low ?? Math.max(0, result.probability - 0.1),
    ci_high: result.ci_high ?? Math.min(1, result.probability + 0.1),
    modality_weights: result.modality_weights || {},
    available_modalities:
      result.available_modalities ||
      Object.keys(result.modality_weights || {}),
    fusion_model_version: result.fusion_model_version || "v1.0",
    report_json: result.report_json,
  };
}

// ============================================================================
// REPORT GENERATION
// GET first (returns cached report), POST to generate if none exists.
// Backend routes: GET /api/report/{job_id}  |  POST /api/report/{job_id}
// ============================================================================

export async function generateReportApi(jobId: string): Promise<ReportResponse> {
  const headers = await getAuthHeader();

  // Try to fetch an already-generated report first
  const getResp = await fetch(`${BACKEND_URL}/api/report/${jobId}`, {
    method: "GET",
    headers,
  });

  if (getResp.ok) {
    return normaliseReportResponse(await getResp.json(), jobId);
  }

  // No existing report — generate one
  const postResp = await fetch(`${BACKEND_URL}/api/report/${jobId}`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
  });

  if (!postResp.ok) {
    const err = await postResp.json().catch(() => ({ detail: postResp.statusText }));
    throw new Error(err.detail || "Report generation failed");
  }

  return normaliseReportResponse(await postResp.json(), jobId);
}

function normaliseReportResponse(data: any, jobId: string): ReportResponse {
  const raw = data.report_sections ?? {};
  // Backend may return a nested object or a flat dict — flatten to Record<string, string>
  const sections: Record<string, string> =
    typeof raw === "object" && raw !== null
      ? Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, String(v)]))
      : {};

  return {
    job_id: data.job_id ?? jobId,
    report_sections: sections,
    n_similar_cases_used: data.n_similar_cases_used ?? 0,
    llm_model: data.llm_model ?? "gemini",
    generated_at: data.generated_at ?? new Date().toISOString(),
    prompt_used: data.prompt_used,
    retrieved_cases: data.retrieved_cases,
  };
}

// ============================================================================
// ANALYSIS STATUS
// ============================================================================

export async function checkAnalysisStatus(
  jobId: string
): Promise<{ status: string; progress: number }> {
  const headers = await getAuthHeader();
  const response = await fetch(`${BACKEND_URL}/api/analysis/${jobId}/status`, { headers });
  if (!response.ok) throw new Error("Failed to check status");
  return response.json();
}
