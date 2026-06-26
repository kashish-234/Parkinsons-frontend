import { supabase } from "@/lib/supabase";

/* ============================================================================
                                INTERFACES
============================================================================ */

export interface Patient {
  id: string;
  patient_code: string;
  age: number | null;
  sex: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
}

export interface FusedResult {
  job_id: string;
  user_id: string;
  patient_id: string | null;
  patient_uuid: string | null;

  probability: number;
  risk_label: string;

  ci_low: number;
  ci_high: number;

  modality_weights: Record<string, number>;

  fusion_model_version: string | null;
  report_json: Record<string, unknown> | null;
  created_at: string;
}

export interface ModalityResult {
  id: number;

  job_id: string;

  modality: string;

  probability: number;

  shap_features: {
    name: string;
    value: number;
    rank?: number;
  }[];

  available: boolean;

  created_at: string;
}

export interface ClinicalReport {
  id: number;

  job_id: string;

  report_sections: Record<string, string>;

  prompt_used: string | null;
  retrieved_cases: unknown[] | null;
  llm_model: string;

  generated_at: string;
}

/* ============================================================================
                              COMBINED OBJECT
============================================================================ */

export interface AnalysisJob {
  fused: FusedResult;

  report: ClinicalReport | null;

  modalities: ModalityResult[];
}

/* ============================================================================
                            DASHBOARD TYPES
============================================================================ */

export interface DashboardMetrics {
  totalPatients: number;

  totalPredictions: number;

  totalReports: number;

  highRiskPatients: number;

  averageRisk: number;

  latestPrediction?: FusedResult;
}

/* ============================================================================
                                HELPERS
============================================================================ */

async function getCurrentUser() {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Not authenticated");
  }

  return user;
}

async function handleError(error: Error | { message?: string }) {
    console.error(error);

    throw new Error(
        "message" in error
            ? error.message
            : "Unknown database error"
    );
}

/* ============================================================================
                            PATIENT FUNCTIONS
============================================================================ */

export async function getPatients(
  limit = 50,
  offset = 0
): Promise<Patient[]> {
  const user = await getCurrentUser();

  const { data, error } = await supabase
    .from("patients")
    .select(`
      id,
      patient_code,
      age,
      sex,
      notes,
      created_by,
      created_at
    `)
    .eq("created_by", user.id)
    .order("created_at", {
      ascending: false,
    })
    .range(offset, offset + limit - 1);

  if (error) return handleError(error);

  return data ?? [];
}

export async function getPatientById(
  patientId: string
): Promise<Patient> {
  const user = await getCurrentUser();

  const { data, error } = await supabase
    .from("patients")
    .select(`
      id,
      patient_code,
      age,
      sex,
      notes,
      created_by,
      created_at
    `)
    .eq("id", patientId)
    .eq("created_by", user.id)
    .single();

  if (error) return handleError(error);

  return data;
}

export async function searchPatients(
  search: string
): Promise<Patient[]> {
  const user = await getCurrentUser();

  const { data, error } = await supabase
    .from("patients")
    .select(`
      id,
      patient_code,
      age,
      sex,
      notes,
      created_at
    `)
    .eq("created_by", user.id)
    .ilike("patient_code", `%${search}%`)
    .limit(10);

  if (error) throw error;

  return data ?? [];
}

/* ============================================================================
                          FUSED RESULT FUNCTIONS
============================================================================ */

export async function getFusedResultsByUser(
  limit?: number
): Promise<FusedResult[]> {
  const user = await getCurrentUser();

  let query = supabase
  .from("fused_results")
  .select(`
    job_id,
    user_id,
    patient_id,
    patient_uuid,
    probability,
    risk_label,
    ci_low,
    ci_high,
    modality_weights,
    fusion_model_version,
    report_json,
    created_at
  `)
  .eq("user_id", user.id)
  .order("created_at", {
    ascending: false,
  });

if (limit !== undefined) {
  query = query.limit(limit);
}

const { data, error } = await query;

  if (error) throw error;

  return data ?? [];
}

export async function getPatientFusedResults(
  patientUuid: string
): Promise<FusedResult[]> {
  const user = await getCurrentUser();

  const { data, error } = await supabase
    .from("fused_results")
    .select(`
    job_id,
    user_id,
    patient_id,
    patient_uuid,
    probability,
    risk_label,
    ci_low,
    ci_high,
    modality_weights,
    fusion_model_version,
    report_json,
    created_at
    `)
    .eq("patient_uuid", patientUuid)
    .eq("user_id", user.id)
    .order("created_at", {
      ascending: false,
    });

  if (error) throw error;

  return data ?? [];
}

/* ============================================================================
                          MODALITY FUNCTIONS
============================================================================ */

export async function getModalityResults(
  jobId: string
): Promise<ModalityResult[]> {
  const { data, error } = await supabase
    .from("modality_results")
    .select(`
      id,
      job_id,
      modality,
      probability,
      shap_features,
      available,
      created_at
    `)
    .eq("job_id", jobId)
    .order("created_at", {
      ascending: true,
    });

  if (error) throw error;

  return data ?? [];
}

/* ============================================================================
                        MODALITY AGGREGATION
============================================================================ */

export interface AggregatedModality {
  modality: string;

  count: number;

  average: number;

  median: number;

  minimum: number;

  maximum: number;

  available: number;
}

export function aggregateModalityResults(
  results: ModalityResult[]
): AggregatedModality[] {

  const grouped: Record<string, number[]> = {};
  const availability: Record<string, number> = {};

  for (const item of results) {

    if (!grouped[item.modality]) {

      grouped[item.modality] = [];
      availability[item.modality] = 0;

    }

    grouped[item.modality].push(item.probability);

    if (item.available) {
      availability[item.modality]++;
    }

  }

  return Object.entries(grouped).map(([modality, values]) => {

    const sorted = [...values].sort((a, b) => a - b);

    const average =
      sorted.reduce((a, b) => a + b, 0) /
      sorted.length;

    const median =
      sorted.length % 2
        ? sorted[Math.floor(sorted.length / 2)]
        : (
            sorted[sorted.length / 2] +
            sorted[sorted.length / 2 - 1]
          ) / 2;

    return {

      modality,

      count: sorted.length,

      average,

      median,

      minimum: sorted[0],

      maximum: sorted[sorted.length - 1],

      available: availability[modality],

    };

  });

}

/* ============================================================================
                        CLINICAL REPORT FUNCTIONS
============================================================================ */

export async function getClinicalReport(
  jobId: string
): Promise<ClinicalReport | null> {

  const { data, error } = await supabase
    .from("clinical_reports")
    .select(`
      id,
      job_id,
      report_sections,
      prompt_used,
      retrieved_cases,
      llm_model,
      generated_at
    `)
    .eq("job_id", jobId)
    .maybeSingle();

  if (error) throw error;

  return data;

}

/* ============================================================================
                          COMPLETE ANALYSIS JOB
============================================================================ */

export async function getAnalysisJob(
  jobId: string
): Promise<AnalysisJob | null> {

  const user = await getCurrentUser();

  const { data, error } = await supabase
    .from("fused_results")
    .select(`
    job_id,
    user_id,
    patient_id,
    patient_uuid,
    probability,
    risk_label,
    ci_low,
    ci_high,
    modality_weights,
    fusion_model_version,
    report_json,
    created_at
    `)
    .eq("job_id", jobId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    return null;
  }

  const [report, modalities] = await Promise.all([
    getClinicalReport(jobId),
    getModalityResults(jobId),
  ]);

  return {

    fused: data,

    report,

    modalities,

  };

}

/* ============================================================================
                      PATIENT ANALYSIS HISTORY
============================================================================ */

export async function getPatientAnalyses(
  patientUuid: string
): Promise<AnalysisJob[]> {

  const fusedResults =
    await getPatientFusedResults(patientUuid);

  const jobs = await Promise.all(

    fusedResults.map(async (result) => {

      const [report, modalities] =
        await Promise.all([

          getClinicalReport(result.job_id),

          getModalityResults(result.job_id),

        ]);

      return {

        fused: result,

        report,

        modalities,

      };

    })

  );

  return jobs;

}

/* ============================================================================
                        RECENT ANALYSIS
============================================================================ */

export async function getLatestAnalysis(
  patientUuid: string
): Promise<AnalysisJob | null> {

  const history =
    await getPatientAnalyses(patientUuid);

  if (!history.length) {

    return null;

  }

  return history[0];

}

/* ============================================================================
                           DASHBOARD METRICS
============================================================================ */

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  const user = await getCurrentUser();

  const [
    patientResult,
    predictionResult,
    fusedResults,
  ] = await Promise.all([

    supabase
      .from("patients")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("created_by", user.id),

    supabase
      .from("fused_results")
      .select("job_id", {
        count: "exact",
        head: true,
      })
      .eq("user_id", user.id),

    getFusedResultsByUser(),
  ]);

  // Report count should only include this user's jobs
  const jobIds = fusedResults.map(r => r.job_id);

  let totalReports = 0;

  if (jobIds.length > 0) {
    const { count } = await supabase
      .from("clinical_reports")
      .select("id", {
        count: "exact",
        head: true,
      })
      .in("job_id", jobIds);

    totalReports = count ?? 0;
  }

  const totalPatients = patientResult.count ?? 0;
  const totalPredictions = predictionResult.count ?? 0;

  const highRiskPatients = fusedResults.filter(
    r => r.risk_label.trim().toLowerCase() === "positive" || r.risk_label.trim().toLowerCase() === "high"
  ).length;

  const averageRisk =
    fusedResults.length > 0
      ? fusedResults.reduce(
          (sum, item) => sum + item.probability,
          0
        ) / fusedResults.length
      : 0;

  return {
    totalPatients,
    totalPredictions,
    totalReports,
    highRiskPatients,
    averageRisk,
    latestPrediction:
      fusedResults.length > 0
        ? fusedResults[0]
        : undefined,
  };
}

/* ============================================================================
                           RISK DISTRIBUTION
============================================================================ */

export async function getRiskDistribution() {

  const results =
    await getFusedResultsByUser(1000);

  const distribution = {
    Positive: 0,
    Negative: 0,
  };

  results.forEach((item) => {
    const label = item.risk_label.trim().toLowerCase();
    // Support both new labels (Positive/Negative) and legacy (high/low/medium)
    if (label === "positive" || label === "high") {
      distribution.Positive++;
    } else {
      distribution.Negative++;
    }
  });

  return distribution;

}

/* ============================================================================
                           MONTHLY TREND
============================================================================ */

export async function getMonthlyPredictionTrend() {
  const results = await getFusedResultsByUser(5000);

  const grouped: Record<string, number> = {};

  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  });

  results.forEach((item) => {
    const key = formatter.format(new Date(item.created_at));
    grouped[key] = (grouped[key] ?? 0) + 1;
  });

  return Object.entries(grouped)
    .sort(
      ([a], [b]) =>
        new Date(a).getTime() - new Date(b).getTime()
    )
    .map(([month, count]) => ({
      month,
      count,
    }));
}

/* ============================================================================
                       MODALITY USAGE STATISTICS
============================================================================ */

export async function getModalityUsage() {
  // Get all jobs belonging to the current user
  const jobs = await getFusedResultsByUser(20);

  const jobIds = jobs.map((job) => job.job_id);

  if (jobIds.length === 0) {
    return [];
  }

  // Fetch only modality results for those jobs
  const { data, error } = await supabase
    .from("modality_results")
    .select("modality")
    .in("job_id", jobIds);

  if (error) throw error;

  const stats: Record<string, number> = {};

  (data ?? []).forEach(({ modality }) => {
    stats[modality] = (stats[modality] ?? 0) + 1;
  });

  return Object.entries(stats).map(([modality, count]) => ({
    modality,
    count,
  }));
}

/* ============================================================================
                       PATIENT STATISTICS
============================================================================ */

export async function getPatientStatistics(
  patientUuid: string
) {

  const analyses =
    await getPatientAnalyses(
      patientUuid
    );

  if (!analyses.length) {

    return {

      totalAnalyses: 0,

      averageRisk: 0,

      latestRisk: null,

    };

  }

  const averageRisk =
    analyses.reduce(
      (sum, item) =>
        sum + item.fused.probability,
      0
    ) / analyses.length;

  return {

    totalAnalyses:
      analyses.length,

    averageRisk,

    latestRisk: analyses.length ? analyses[0].fused.risk_label : null,
  };

}