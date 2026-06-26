"use client";

import Link from "next/link";
import { Plus, Upload, FileText, ArrowRight } from "lucide-react";

interface QuickActionsProps {
  onNewAnalysis?: () => void;
  onUploadData?: () => void;
  onGenerateReport?: () => void;
}

export function QuickActions({
  onNewAnalysis,
  onUploadData,
  onGenerateReport,
}: QuickActionsProps) {
  const actions = [
    {
      title: "New Analysis",
      description: "Start a new patient analysis",
      icon: Plus,
      href: "/researcher/analysis",
      onClick: onNewAnalysis,
      color: "from-purple-500 to-purple-600",
    },
    {
      title: "Upload Patient Data",
      description: "Add new patient records",
      icon: Upload,
      href: "#",
      onClick: onUploadData,
      color: "from-blue-500 to-blue-600",
    },
    {
      title: "Generate Report",
      description: "Create AI-powered report",
      icon: FileText,
      href: "#",
      onClick: onGenerateReport,
      color: "from-green-500 to-green-600",
    },
  ];

  return (
    <div className="grid md:grid-cols-3 gap-4">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.title}
            onClick={action.onClick}
            className="group relative overflow-hidden rounded-xl bg-white border border-slate-200 p-6 hover:shadow-lg transition-all duration-300"
          >
            {/* Background gradient on hover */}
            <div
              className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-0 group-hover:opacity-5 transition-opacity`}
            />

            {/* Content */}
            <div className="relative z-10">
              <div className={`inline-flex p-3 rounded-lg bg-gradient-to-br ${action.color} text-white mb-4`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-900 text-left">
                {action.title}
              </h3>
              <p className="text-sm text-slate-600 mt-1 text-left">
                {action.description}
              </p>
              <div className="flex items-center gap-2 mt-4 text-purple-600 text-sm font-medium">
                Start <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}