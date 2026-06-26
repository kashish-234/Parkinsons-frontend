"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ConfidenceData {
  range: string;
  count: number;
}

interface ConfidenceChartProps {
  data: ConfidenceData[];
}

export function ConfidenceChart({ data }: ConfidenceChartProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900">
          Confidence Distribution
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          Model prediction confidence scores histogram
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
            dataKey="range"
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
            cursor={{ fill: "rgba(124, 58, 237, 0.1)" }}
          />
          <Bar
            dataKey="count"
            fill="#7c3aed"
            radius={[8, 8, 0, 0]}
            name="Count"
            isAnimationActive={true}
          />
        </BarChart>
      </ResponsiveContainer>

      {/* Statistics */}
      <div className="mt-6 grid grid-cols-3 gap-4">
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
          <div className="text-xs text-slate-600">High Confidence</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.slice(6).reduce((sum, d) => sum + d.count, 0)}
          </div>
        </div>
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
          <div className="text-xs text-slate-600">Medium Confidence</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.slice(3, 6).reduce((sum, d) => sum + d.count, 0)}
          </div>
        </div>
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
          <div className="text-xs text-slate-600">Low Confidence</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.slice(0, 3).reduce((sum, d) => sum + d.count, 0)}
          </div>
        </div>
      </div>
    </div>
  );
}