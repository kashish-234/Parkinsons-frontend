"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface PatientGrowthData {
  month: string;
  patients: number;
  analyses: number;
}

interface PatientGrowthChartProps {
  data: PatientGrowthData[];
}

export function PatientGrowthChart({ data }: PatientGrowthChartProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900">
          Patient Growth Trend
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          Monthly addition of new patients and analyses
        </p>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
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
          <Line
            type="monotone"
            dataKey="patients"
            stroke="#7c3aed"
            strokeWidth={3}
            dot={{ fill: "#7c3aed", r: 4 }}
            activeDot={{ r: 6 }}
            name="New Patients"
            isAnimationActive={true}
          />
          <Line
            type="monotone"
            dataKey="analyses"
            stroke="#06b6d4"
            strokeWidth={3}
            dot={{ fill: "#06b6d4", r: 4 }}
            activeDot={{ r: 6 }}
            name="Analyses"
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}