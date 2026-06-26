"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface ReportData {
  month: string;
  reports: number;
  generated: number;
}

interface ReportChartProps {
  data: ReportData[];
}

export function ReportChart({ data }: ReportChartProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900">
          Reports Generated Per Month
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          Monthly report generation statistics
        </p>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e2e8f0"
            vertical={false}
          />
          <XAxis
            dataKey="month"
            stroke="#94a3b8"
            style={{ fontSize: "12px" }}
          />
          <YAxis stroke="#94a3b8" style={{ fontSize: "12px" }} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1e293b",
              border: "1px solid #475569",
              borderRadius: "8px",
              color: "#f1f5f9",
            }}
            labelStyle={{ color: "#f1f5f9" }}
          />
          <Legend wrapperStyle={{ color: "#64748b", fontSize: "12px" }} />
          <Bar
            dataKey="reports"
            fill="#7c3aed"
            radius={[8, 8, 0, 0]}
            name="Total Reports"
            isAnimationActive={true}
          />
          <Bar
            dataKey="generated"
            fill="#06b6d4"
            radius={[8, 8, 0, 0]}
            name="AI Generated"
            isAnimationActive={true}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}