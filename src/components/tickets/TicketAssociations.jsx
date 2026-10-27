import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Link2, X, Search } from "lucide-react";

const TYPE_OPTIONS = [
  { value: "meeting_note", label: "Meeting Note", searchPath: "meeting-notes" },
  { value: "sales_opportunity", label: "Sales Opportunity", searchPath: "opportunities" },
  { value: "pt_project:project", label: "Project", searchPath: "projects", ptType: "project" },
  { value: "pt_project:poc", label: "POC", searchPath: "projects", ptType: "poc" },
];

/**
 * Lets a ticket be linked to a Customer Meeting Note, Sales Opportunity,
 * Project, or POC — so related work elsewhere in the app can be found from
 * the ticket, and vice versa isn't needed for this first version.
 */
export default function TicketAssociations({ ticketId, customerId, canEdit, apiUrl }) {
  const navigate = useNavigate();
  const [associations, setAssociations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [typeValue, setTypeValue] = useState(TYPE_OPTIONS[0].value);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(false);

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const loadAssociations = () => {
    setLoading(true);
    fetch(`${apiUrl}/api/tickets/${ticketId}/associations`, { headers: authHeaders() })
      .then((res) => res.json())
      .then((data) => setAssociations(Array.isArray(data) ? data : []))
      .catch(() => toast.error("Failed to load associations"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAssociations();
  }, [ticketId]);

  // Debounced search against the picker endpoint for the selected type
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const option = TYPE_OPTIONS.find((o) => o.value === typeValue);
    const params = new URLSearchParams({ q: query.trim() });
    if (customerId) params.set("customer_id", customerId);
    if (option.ptType) params.set("type", option.ptType);

    setSearching(true);
    const timer = setTimeout(() => {
      fetch(`${apiUrl}/api/tickets/associations/search/${option.searchPath}?${params.toString()}`, {
        headers: authHeaders(),
      })
        .then((res) => res.json())
        .then((data) => setResults(Array.isArray(data) ? data : []))
        .catch(() => toast.error("Search failed"))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [query, typeValue, customerId]);

  const addAssociation = async (result) => {
    const option = TYPE_OPTIONS.find((o) => o.value === typeValue);
    const entity_type = option.ptType ? "pt_project" : option.value;
    try {
      setAdding(true);
      const res = await fetch(`${apiUrl}/api/tickets/${ticketId}/associations`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ entity_type, entity_id: result.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to link");
        return;
      }
      setQuery("");
      setResults([]);
      loadAssociations();
    } catch {
      toast.error("Failed to link");
    } finally {
      setAdding(false);
    }
  };

  const removeAssociation = async (id) => {
    if (!window.confirm("Remove this association?")) return;
    try {
      const res = await fetch(`${apiUrl}/api/tickets/associations/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error();
      setAssociations((prev) => prev.filter((a) => a.id !== id));
    } catch {
      toast.error("Failed to remove association");
    }
  };

  const resultLabel = (result) => {
    if (typeValue === "meeting_note") {
      return `${result.meeting_title}${result.customer_name ? ` — ${result.customer_name}` : ""}`;
    }
    if (typeValue === "sales_opportunity") {
      return `${result.opportunity_name}${result.customer_name ? ` — ${result.customer_name}` : ""}`;
    }
    return `${result.name}${result.customer_name ? ` — ${result.customer_name}` : ""}`;
  };

  const fieldClasses =
    "px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark " +
    "text-sm text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50";

  return (
    <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        <Link2 className="w-5 h-5 text-primary-600 dark:text-primary-400" />
        Associations
      </h2>

      {loading ? (
        <p className="text-sm text-gray-500 dark:text-slate-400">Loading...</p>
      ) : associations.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-slate-400 italic mb-4">
          Not linked to any meeting note, sales opportunity, project or POC yet.
        </p>
      ) : (
        <div className="space-y-2 mb-4">
          {associations.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between gap-3 p-3 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700"
            >
              <div
                className={a.link ? "cursor-pointer" : ""}
                onClick={() => a.link && navigate(a.link)}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                    {a.entity_type === "meeting_note"
                      ? "Meeting Note"
                      : a.entity_type === "sales_opportunity"
                      ? "Sales Opportunity"
                      : "Project/POC"}
                  </span>
                  <p className={`text-sm font-medium text-gray-900 dark:text-white ${a.link ? "hover:underline" : ""}`}>
                    {a.title}
                  </p>
                </div>
                {a.subtitle && <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{a.subtitle}</p>}
              </div>
              {canEdit && (
                <button
                  onClick={() => removeAssociation(a.id)}
                  className="text-gray-400 hover:text-red-500 transition-colors p-1 shrink-0"
                  title="Remove association"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {canEdit && (
        <div className="pt-3 border-t border-gray-100 dark:border-slate-700">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <select
              value={typeValue}
              onChange={(e) => {
                setTypeValue(e.target.value);
                setQuery("");
                setResults([]);
              }}
              className={fieldClasses}
            >
              {TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${TYPE_OPTIONS.find((o) => o.value === typeValue)?.label.toLowerCase()}s to link...`}
                className={`${fieldClasses} w-full pl-8`}
              />
            </div>
          </div>

          {(searching || results.length > 0) && (
            <div className="border border-gray-200 dark:border-servicenow-dark rounded-lg divide-y divide-gray-100 dark:divide-slate-700 max-h-56 overflow-y-auto">
              {searching ? (
                <p className="text-xs text-gray-500 dark:text-slate-400 px-3 py-2">Searching...</p>
              ) : (
                results.map((r) => (
                  <button
                    key={r.id}
                    disabled={adding}
                    onClick={() => addAssociation(r)}
                    className="w-full text-left px-3 py-2 text-sm text-gray-800 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-60"
                  >
                    {resultLabel(r)}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
