import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, FileSpreadsheet, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import EngineerLayout from "../../../components/common/EngineerLayout";
import { ptApi } from "../api/ptApi";
import OverviewTab from "../components/tabs/OverviewTab";
import MilestonesTasksTab from "../components/tabs/MilestonesTasksTab";
import DiscoveryTab from "../components/tabs/DiscoveryTab";
import QuestionsTacTab from "../components/tabs/QuestionsTacTab";
import GoLiveTab from "../components/tabs/GoLiveTab";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "discovery", label: "Discovery" },
  { id: "tasks", label: "Milestones & Tasks" },
  { id: "questions", label: "Questions & TAC" },
  { id: "golive", label: "Go-Live Plan" },
];

export default function ProjectWorkspacePage({ type = "project" }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const label = type === "poc" ? "POC" : "Project";

  const [project, setProject] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    return ptApi.getProject(id)
      .then(setProject)
      .catch(() => toast.error(`Failed to load ${label.toLowerCase()}`));
  }, [id, label]);

  useEffect(() => {
    setLoading(true);
    Promise.all([reload(), ptApi.listCustomers().then(setCustomers), ptApi.listEmployees().then(setEmployees)])
      .finally(() => setLoading(false));
  }, [reload]);

  const handleDeleteProject = async () => {
    if (!window.confirm(`Delete this ${label.toLowerCase()}? This cannot be undone.`)) return;
    try {
      await ptApi.deleteProject(id);
      toast.success(`${label} deleted`);
      navigate(`/engineer/${type}s`);
    } catch (err) {
      toast.error(err.message || "Failed to delete");
    }
  };

  if (loading || !project) {
    return (
      <EngineerLayout>
        <div className="p-8 text-sm text-gray-500 dark:text-slate-400">Loading...</div>
      </EngineerLayout>
    );
  }

  return (
    <EngineerLayout>
      <div className="flex flex-col min-h-screen">
        <div className="sticky top-0 z-20 bg-white dark:bg-servicenow-dark border-b border-gray-200 dark:border-servicenow-light px-6 md:px-8 pt-5">
          <button
            onClick={() => navigate(`/engineer/${type}s`)}
            className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white mb-3"
          >
            <ArrowLeft className="w-4 h-4" /> Back to {label}s
          </button>

          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
              <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
                {project.customer_name || "No customer linked"} · Owner: {project.owner_name || "Unassigned"}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => ptApi.exportProject(id, project.name).catch((err) => toast.error(err.message || "Failed to export"))}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-gray-200 dark:border-servicenow-light text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-servicenow-light transition-colors"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Export Workbook
              </button>
              <button
                onClick={handleDeleteProject}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>

          <div className="flex items-stretch gap-1 overflow-x-auto custom-scrollbar">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2.5 text-sm font-medium whitespace-nowrap transition-colors
                  ${activeTab === tab.id
                    ? "text-primary-600 dark:text-primary-400"
                    : "text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white"}`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary-600 dark:bg-primary-400 rounded-t-sm" />
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-servicenow dark:via-servicenow dark:to-servicenow p-6 md:p-8">
          <div className="max-w-[1300px] mx-auto w-full">
            {activeTab === "overview" && (
              <OverviewTab project={project} customers={customers} employees={employees} reload={reload} />
            )}
            {activeTab === "discovery" && <DiscoveryTab project={project} reload={reload} />}
            {activeTab === "tasks" && <MilestonesTasksTab project={project} employees={employees} reload={reload} />}
            {activeTab === "questions" && <QuestionsTacTab project={project} employees={employees} reload={reload} />}
            {activeTab === "golive" && <GoLiveTab project={project} employees={employees} reload={reload} />}
          </div>
        </div>
      </div>
    </EngineerLayout>
  );
}
