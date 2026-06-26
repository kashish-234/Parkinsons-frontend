"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/hooks/useAuth";

export interface DashboardMetrics {
  totalPatients: number;
  totalAnalyses: number;
  totalReports: number;
  positiveRate: number;
  avgConfidence: number;
}

export interface ActivityItem {
  job_id: string;
  patient_id: string | null;
  risk_label: string;
  probability: number;
  created_at: string;
}

export interface RecentReport {
  id: number;
  job_id: string;
  patient_id: string | null;
  risk_label: string;
  probability: number;
  llm_model: string;
  generated_at: string;
}

export interface DashboardData {
  metrics: DashboardMetrics;
  activities: ActivityItem[];
  recentReports: RecentReport[];
  riskDistribution: { label: string; count: number }[];
  modalityUsage: { modality: string; count: number }[];
}

export function useDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    fetchData();
    const interval = setInterval(fetchData, 60_000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function fetchData() {
    if (!user?.id) return;
    try {
      setLoading(true);

      // Patients created by this user
      const { data: patients, error: pErr } = await supabase
        .from("patients")
        .select("id", { count: "exact", head: false })
        .eq("created_by", user.id);
      if (pErr) throw pErr;

      // Fused results for this user
      const { data: analyses, error: aErr } = await supabase
        .from("fused_results")
        .select("job_id, patient_id, risk_label, probability, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (aErr) throw aErr;

      const fusedRows = analyses ?? [];
      const jobIds = fusedRows.map((r) => r.job_id);

      // Clinical reports
      let reportsRows: any[] = [];
      if (jobIds.length > 0) {
        const { data: reports, error: rErr } = await supabase
          .from("clinical_reports")
          .select("id, job_id, llm_model, generated_at")
          .in("job_id", jobIds)
          .order("generated_at", { ascending: false })
          .limit(5);
        if (rErr) throw rErr;
        reportsRows = reports ?? [];
      }

      // Modality usage
      let modalityRows: any[] = [];
      if (jobIds.length > 0) {
        const { data: modalities, error: mErr } = await supabase
          .from("modality_results")
          .select("modality")
          .in("job_id", jobIds)
          .eq("available", true);
        if (mErr) throw mErr;
        modalityRows = modalities ?? [];
      }

      // Aggregate metrics
      const positive = fusedRows.filter((r) => r.risk_label === "Positive").length;
      const avgConf = fusedRows.length
        ? fusedRows.reduce((s, r) => s + r.probability, 0) / fusedRows.length
        : 0;

      // Risk distribution
      const riskMap: Record<string, number> = {};
      fusedRows.forEach((r) => {
        riskMap[r.risk_label] = (riskMap[r.risk_label] ?? 0) + 1;
      });
      const riskDistribution = Object.entries(riskMap).map(([label, count]) => ({
        label,
        count,
      }));

      // Modality usage aggregation
      const modalityMap: Record<string, number> = {};
      modalityRows.forEach((r) => {
        modalityMap[r.modality] = (modalityMap[r.modality] ?? 0) + 1;
      });
      const modalityUsage = Object.entries(modalityMap).map(([modality, count]) => ({
        modality,
        count,
      }));

      // Fused map for joining with reports
      const fusedMap = Object.fromEntries(fusedRows.map((r) => [r.job_id, r]));

      const recentReports: RecentReport[] = reportsRows.map((r) => ({
        id: r.id,
        job_id: r.job_id,
        patient_id: fusedMap[r.job_id]?.patient_id ?? null,
        risk_label: fusedMap[r.job_id]?.risk_label ?? "—",
        probability: fusedMap[r.job_id]?.probability ?? 0,
        llm_model: r.llm_model,
        generated_at: r.generated_at,
      }));

      setData({
        metrics: {
          totalPatients: (patients ?? []).length,
          totalAnalyses: fusedRows.length,
          totalReports: reportsRows.length,
          positiveRate: fusedRows.length ? positive / fusedRows.length : 0,
          avgConfidence: avgConf,
        },
        activities: fusedRows.slice(0, 10),
        recentReports,
        riskDistribution,
        modalityUsage,
      });
      setError(null);
    } catch (err: any) {
      setError(err.message ?? "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  return { data, loading, error, refetch: fetchData };
}
