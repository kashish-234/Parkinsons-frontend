"use client";

import { LucideIcon } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  change?: string;
  changePositive?: boolean;
  icon: LucideIcon;
  description?: string;
  trend?: number;
}

export function KPICard({
  title,
  value,
  change,
  changePositive = true,
  icon: Icon,
  description,
  trend,
}: KPICardProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-lg transition-all duration-300">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-sm font-medium text-slate-600">{title}</p>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-3xl font-bold text-slate-900">{value}</p>
            {change && (
              <span
                className={`text-sm font-semibold ${
                  changePositive ? "text-green-600" : "text-red-600"
                }`}
              >
                {changePositive ? "↑" : "↓"} {change}
              </span>
            )}
          </div>
        </div>
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-100 to-purple-50 flex items-center justify-center">
          <Icon className="w-6 h-6 text-purple-600" />
        </div>
      </div>

      {/* Description */}
      {description && (
        <p className="text-xs text-slate-500 mb-3">{description}</p>
      )}

      {/* Trend Indicator */}
      {trend !== undefined && (
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                trend > 0
                  ? "bg-gradient-to-r from-green-400 to-green-500"
                  : "bg-gradient-to-r from-amber-400 to-amber-500"
              }`}
              style={{ width: `${Math.min(Math.abs(trend), 100)}%` }}
            />
          </div>
          <span className="text-xs text-slate-600 font-medium min-w-fit">
            {trend > 0 ? "+" : ""}{trend}%
          </span>
        </div>
      )}
    </div>
  );
}