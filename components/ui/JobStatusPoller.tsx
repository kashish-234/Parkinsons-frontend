"use client";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface Props {
  jobId:    string;
  onResult: (result: any) => void;
}

export default function JobStatusPoller({ jobId, onResult }: Props) {
  useEffect(() => {
    supabase
      .from("fused_results")
      .select("*, modality_results(*)")
      .eq("job_id", jobId)
      .single()
      .then(({ data }) => { if (data) onResult(data); });

    const channel = supabase
      .channel(`job_${jobId}`)
      .on("postgres_changes", {
        event:  "INSERT",
        schema: "public",
        table:  "fused_results",
        filter: `job_id=eq.${jobId}`,
      }, payload => onResult(payload.new))
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [jobId, onResult]);

  return <LoadingSpinner label="Waiting for prediction result..." />;
}