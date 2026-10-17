import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, FileSpreadsheet, Plus, FileText } from "lucide-react";
import toast from "react-hot-toast";
import { ptApi } from "../../modules/projectTracker/api/ptApi";

/**
 * Default content of Engineer Central's "Projects & POCs" tab — shows only
 * the trackers the current engineer is the owner of, inline, without
 * leaving Engineer Central's tab bar.
 */
export default function ProjectsBrowser() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ptApi.listProjects(undefined, { mine: true })
      .then(setProjects)
      .catch(() => toast.error("Failed to load projects"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">My Projects & POCs</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Trackers where you're the project owner.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/engineer/projects/new")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> New Project
          </button>
          <button
            onClick={() => navigate("/engineer/pocs/new")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-servicenow-light border border-gray-300 dark:border-servicenow-dark hover:border-primary-500/60 text-gray-700 dark:text-slate-200 text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> New POC
          </button>
          <button
            onClick={() => navigate("/engineer/project-templates")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-servicenow-light border border-gray-300 dark:border-servicenow-dark hover:border-primary-500/60 text-gray-700 dark:text-slate-200 text-xs font-semibold shadow-sm transition-colors"
          >
            <FileText className="w-3.5 h-3.5" /> Templates
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark text-sm text-gray-500 dark:text-slate-400 py-10 text-center">
          Loading...
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark text-sm text-gray-500 dark:text-slate-400 py-10 text-center">
          No projects or POCs assigned to you yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((p) => (
            <div
              key={p.id}
              onClick={() => navigate(`/engineer/${p.type}s/${p.id}`)}
              className="group cursor-pointer rounded-xl p-5 flex flex-col gap-2 bg-white dark:bg-servicenow-light
                border border-gray-200 dark:border-servicenow-dark shadow-sm transition-all
                hover:border-primary-500/60 hover:shadow-md hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm leading-snug">{p.name}</h3>
                <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-primary-500 transition-colors shrink-0 mt-0.5" />
              </div>
              <p className="text-xs text-gray-500 dark:text-slate-400">{p.customer_name || "No customer linked"}</p>
              <div className="flex items-center justify-between mt-2">
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                  {p.overall_status}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-servicenow-dark text-gray-600 dark:text-slate-300">
                  {p.type === "poc" ? "POC" : "Project"}
                </span>
                <span className="text-[11px] text-gray-400 dark:text-slate-500">
                  {p.milestone_completed_count}/{p.milestone_count} milestones
                </span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  ptApi.exportProject(p.id, p.name).catch(() => toast.error("Failed to export"));
                }}
                className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Export workbook
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
