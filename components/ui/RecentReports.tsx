"use client";

import { format } from "date-fns";
import { Download, Eye, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Report {
  id: string;
  reportId: string;
  patientId: string;
  date: Date;
  result: "Positive" | "Negative";
  confidence: number;
  modality: string;
}

interface RecentReportsProps {
  reports: Report[];
  onView?: (id: string) => void;
  onDownload?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export function RecentReports({
  reports,
  onView,
  onDownload,
  onDelete,
}: RecentReportsProps) {
  const getResultColor = (result: string) => {
    return result === "Positive"
      ? "bg-red-100 text-red-800"
      : "bg-green-100 text-green-800";
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-900">Recent Reports</h3>
        <p className="text-sm text-slate-500 mt-1">Last 5 generated reports</p>
      </div>

      {/* Reports List */}
      <div className="divide-y divide-slate-100">
        {reports.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-slate-500">No reports yet</p>
          </div>
        ) : (
          reports.map((report) => (
            <div
              key={report.id}
              className="px-6 py-4 hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      Report #{report.reportId}
                    </span>
                    <Badge className={getResultColor(report.result)}>
                      {report.result}
                    </Badge>
                  </div>
                  <div className="text-sm text-slate-600 mt-1">
                    Patient: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-700">{report.patientId}</code>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-slate-900">
                    {(report.confidence * 100).toFixed(1)}%
                  </div>
                  <div className="text-xs text-slate-500">
                    {format(report.date, "MMM d, yyyy")}
                  </div>
                </div>
              </div>

              {/* Metadata */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <span className="px-2 py-1 rounded bg-slate-100">
                    {report.modality.charAt(0).toUpperCase() +
                      report.modality.slice(1)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {onView && (
                    <button
                      onClick={() => onView(report.id)}
                      className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                      title="View report"
                    >
                      <Eye className="w-4 h-4 text-slate-600" />
                    </button>
                  )}
                  {onDownload && (
                    <button
                      onClick={() => onDownload(report.id)}
                      className="p-2 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Download PDF"
                    >
                      <Download className="w-4 h-4 text-blue-600" />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={() => onDelete(report.id)}
                      className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete report"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {reports.length > 0 && (
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
          <a
            href="/researcher/reports"
            className="text-sm font-medium text-purple-600 hover:text-purple-700"
          >
            View all reports →
          </a>
        </div>
      )}
    </div>
  );
}