"use client";

import {
  PieChart,
  Pie,
  Cell,
  Legend,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface PredictionData {
  name: string;
  value: number;
}

interface PredictionChartProps {
  data: PredictionData[];
}

export function PredictionChart({ data }: PredictionChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const positiveRate = (
    (data.find((d) => d.name === "Positive")?.value || 0) / total
  ) * 100;

  const COLORS = ["#ef4444", "#10b981"];

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-slate-900">
          Prediction Distribution
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          Positive vs Negative case breakdown
        </p>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
            isAnimationActive={true}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: "#1e293b",
              border: "1px solid #475569",
              borderRadius: "8px",
              color: "#f1f5f9",
            }}
            formatter={(value: number) => `${value} (${((value / total) * 100).toFixed(1)}%)`}
          />
          <Legend wrapperStyle={{ color: "#64748b", fontSize: "12px" }} />
        </PieChart>
      </ResponsiveContainer>

      {/* Center text for donut */}
      <div className="flex justify-center gap-8 mt-6">
        <div className="text-center">
          <div className="text-3xl font-bold text-red-600">
            {positiveRate.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500 mt-1">Detection Rate</div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-bold text-slate-900">{total}</div>
          <div className="text-xs text-slate-500 mt-1">Total Cases</div>
        </div>
      </div>
    </div>
  );
}