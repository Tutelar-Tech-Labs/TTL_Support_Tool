import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowRight, Layers, Link as LinkIcon, FileSpreadsheet } from "lucide-react";
import toast from "react-hot-toast";
import EngineerLayout from "../../../components/common/EngineerLayout";
import { ptApi } from "../api/ptApi";

export default function ProjectListPage({ type }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const combined = !type;
  const label = type === "poc" ? "POC" : type === "project" ? "Project" : "Project / POC";
  const Icon = type === "poc" ? LinkIcon : Layers;

  const userRole = localStorage.getItem("userRole");
  const mine = userRole !== "admin";

  const load = () => {
    setLoading(true);
    ptApi.listProjects(type, { mine })
      .then(setProjects)
      .catch(() => toast.error(`Failed to load ${label.toLowerCase()}s`))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [type]);

  return (
    <EngineerLayout>
      <div className="p-6 md:p-8 max-w-[1300px] mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Icon className="w-6 h-6 text-primary-500" /> {combined ? "Projects & POCs" : `${label}s`}
            </h1>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
              Template-based {combined ? "project and POC" : label.toLowerCase()} trackers — create from a template, customize, and track.
              {mine && " Showing trackers where you're the project owner."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {combined ? (
              <>
                <button
                  onClick={() => navigate("/engineer/projects/new")}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" /> New Project
                </button>
                <button
                  onClick={() => navigate("/engineer/pocs/new")}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white dark:bg-servicenow-light border border-gray-300 dark:border-servicenow-dark hover:border-primary-500/60 text-gray-700 dark:text-slate-200 text-sm font-semibold shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" /> New POC
                </button>
              </>
            ) : (
              <button
                onClick={() => navigate(`/engineer/${type}s/new`)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" /> New {label}
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="text-sm text-gray-500 dark:text-slate-400">Loading...</div>
        ) : projects.length === 0 ? (
          <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-10 text-center">
            <Icon className="w-10 h-10 text-gray-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-gray-500 dark:text-slate-400 mb-4">
              No {combined ? "projects or POCs" : `${label.toLowerCase()}s`} yet.
            </p>
            <button
              onClick={() => navigate(`/engineer/${type ? `${type}s` : "projects"}/new`)}
              className="text-sm font-semibold text-primary-600 dark:text-primary-400 hover:underline"
            >
              Create your first {combined ? "project" : label.toLowerCase()}
            </button>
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
                  {combined && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 dark:bg-servicenow-dark text-gray-600 dark:text-slate-300">
                      {p.type === "poc" ? "POC" : "Project"}
                    </span>
                  )}
                  <span className="text-[11px] text-gray-400 dark:text-slate-500">
                    {p.milestone_completed_count}/{p.milestone_count} milestones
                  </span>
                </div>
                <div className="text-[11px] text-gray-400 dark:text-slate-500">
                  Owner: {p.owner_name || "Unassigned"}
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
    </EngineerLayout>
  );
}
