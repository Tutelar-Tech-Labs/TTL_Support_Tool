// Status option lists — kept in one place so they're easy to extend later (requirement:
// "keep status values configurable where practical") without needing a schema change,
// since the DB columns backing these are plain VARCHAR.

export const ENTITY_STATUS_OPTIONS = ["Not Started", "In Progress", "Blocked", "Completed", "Not Applicable"];
export const PREREQUISITE_STATUS_OPTIONS = ["Pending", "Received", "Verified", "Not Applicable"];
export const DISCOVERY_STATUS_OPTIONS = ["Pending", "Answered", "Not Applicable"];
export const QUESTION_STATUS_OPTIONS = ["Open", "In Progress", "Answered", "Closed"];
export const TAC_STATUS_OPTIONS = ["Open", "In Progress", "Waiting on Vendor", "Resolved", "Closed"];
export const TAC_SEVERITY_OPTIONS = ["Critical", "High", "Medium", "Low"];
export const GOLIVE_STATUS_OPTIONS = ["Not Started", "In Progress", "Completed", "Not Applicable"];
export const PROJECT_TYPES = [
  { value: "project", label: "Project" },
  { value: "poc", label: "POC" },
];

// Purely visual indicator (never blocks save). Mirrors backend/utils/ptHelpers.js.
export function addDays(dateStr, days) {
  if (!dateStr || days === null || days === undefined || days === "") return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + Number(days));
  return d.toISOString().split("T")[0];
}

export function visualIndicator(row) {
  const status = (row.status || "").toLowerCase();
  if (status === "completed") return "Completed";
  if (status === "blocked") return "Blocked";

  const expected = row.expected_completion || addDays(row.start_date, row.estimated_days);
  if (!expected) return "Normal";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((new Date(expected) - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "Alert";
  if (diffDays <= 3) return "Warning";
  return "Normal";
}

export const INDICATOR_STYLES = {
  Normal: "bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300",
  Warning: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  Alert: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  Blocked: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  Completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
};
