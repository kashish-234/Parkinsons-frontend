"use client";

import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

interface Activity {
  id: string;
  time: Date;
  patientId: string;
  modality: string;
  result: "Positive" | "Negative";
  confidence: number;
}

interface ActivityTableProps {
  activities: Activity[];
}

export function ActivityTable({ activities }: ActivityTableProps) {
  const getModalityColor = (modality: string) => {
    const colors: Record<string, string> = {
      speech: "bg-blue-100 text-blue-800",
      drawing: "bg-purple-100 text-purple-800",
      typing: "bg-green-100 text-green-800",
      gait: "bg-orange-100 text-orange-800",
      multimodal: "bg-pink-100 text-pink-800",
    };
    return colors[modality.toLowerCase()] || "bg-slate-100 text-slate-800";
  };

  const getResultColor = (result: string) => {
    return result === "Positive"
      ? "bg-red-50 text-red-700 border-red-200"
      : "bg-green-50 text-green-700 border-green-200";
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-900">Latest Activity</h3>
        <p className="text-sm text-slate-500 mt-1">
          Most recent analyses and predictions
        </p>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">
                Time
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">
                Patient
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">
                Modality
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">
                Result
              </th>
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600">
                Confidence
              </th>
            </tr>
          </thead>
          <tbody>
            {activities.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center">
                  <p className="text-slate-500">No recent activities</p>
                </td>
              </tr>
            ) : (
              activities.map((activity) => (
                <tr
                  key={activity.id}
                  className="border-b border-slate-100 hover:bg-slate-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-slate-900">
                      {format(activity.time, "HH:mm")}
                    </span>
                    <span className="text-xs text-slate-500 ml-2">
                      {format(activity.time, "MMM d")}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <code className="text-sm font-mono bg-slate-100 px-2 py-1 rounded text-slate-700">
                      {activity.patientId}
                    </code>
                  </td>
                  <td className="px-6 py-4">
                    <Badge className={getModalityColor(activity.modality)}>
                      {activity.modality.charAt(0).toUpperCase() +
                        activity.modality.slice(1)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <Badge
                      className={`${getResultColor(
                        activity.result
                      )} border`}
                    >
                      {activity.result}
                    </Badge>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {(activity.confidence * 100).toFixed(1)}%
                      </span>
                      <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            activity.confidence > 0.8
                              ? "bg-green-500"
                              : activity.confidence > 0.6
                              ? "bg-amber-500"
                              : "bg-red-500"
                          }`}
                          style={{ width: `${activity.confidence * 100}%` }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}