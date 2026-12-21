import { useState, useEffect, useCallback } from "react";
import { ChevronRight, Star, X, Paperclip } from "lucide-react";
import toast from "react-hot-toast";

const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

function StarPicker({ value, onChange }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className="p-0.5"
        >
          <Star
            className={`w-6 h-6 ${n <= value ? "fill-amber-400 text-amber-400" : "text-gray-300 dark:text-slate-600"}`}
          />
        </button>
      ))}
    </div>
  );
}

function StaticStars({ value }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`w-3.5 h-3.5 ${n <= value ? "fill-amber-400 text-amber-400" : "text-gray-300 dark:text-slate-600"}`}
        />
      ))}
    </div>
  );
}

function LogFeedbackModal({ context, onClose, onSubmitted }) {
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState("");
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isTicketType = context.type === "ticket_batch";
  const isProjectType = context.type === "project" || context.type === "poc";

  const [ticketOptions, setTicketOptions] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState(context.ptProjectId ? String(context.ptProjectId) : "");

  useEffect(() => {
    if (!isTicketType) return;
    setLoadingTickets(true);
    const token = localStorage.getItem("token");
    fetch(`${API_URL}/api/feedback/tickets?engineer=${encodeURIComponent(context.engineerName)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setTicketOptions(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Failed to fetch eligible tickets:", err))
      .finally(() => setLoadingTickets(false));
  }, [isTicketType, context.engineerName]);

  const selectedProject = (context.projectOptions || []).find((p) => String(p.id) === selectedProjectId);
  const label = isProjectType && selectedProject
    ? `Logging feedback for "${selectedProject.name}" (${selectedProject.customer_name || "no customer linked"}).`
    : context.label;

  const handleSubmit = async () => {
    if (rating < 1) {
      toast.error("Please select a rating");
      return;
    }
    if (isTicketType && !selectedTicketId) {
      toast.error("Please select a ticket");
      return;
    }
    if (isProjectType && !selectedProjectId) {
      toast.error("Please select a project/POC");
      return;
    }
    setSubmitting(true);
    try {
      const token = localStorage.getItem("token");
      const form = new FormData();
      form.append("type", isProjectType && selectedProject ? selectedProject.type : context.type);
      form.append("engineer_name", isProjectType && selectedProject ? (selectedProject.owner_name || context.engineerName) : context.engineerName);
      if (isProjectType) {
        form.append("pt_project_id", selectedProjectId);
        if (selectedProject?.customer_name) form.append("customer_name", selectedProject.customer_name);
      }
      if (isTicketType) form.append("ticket_id", selectedTicketId);
      form.append("rating", rating);
      form.append("comments", comments);
      if (file) form.append("proof", file);

      const res = await fetch(`${API_URL}/api/feedback`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });

      if (res.ok) {
        toast.success("Feedback logged");
        onSubmitted();
        onClose();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.error(data.message || "Failed to log feedback");
      }
    } catch (err) {
      console.error("Error logging feedback:", err);
      toast.error("Error logging feedback");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/40 dark:bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-white dark:bg-servicenow-light rounded-2xl w-full max-w-md shadow-2xl border border-gray-200 dark:border-servicenow-dark overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-servicenow-dark">
          <h3 className="font-bold text-gray-900 dark:text-white">Log Feedback</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600 dark:text-slate-300">{label}</p>

          {isTicketType && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Ticket</label>
              <select
                value={selectedTicketId}
                onChange={(e) => setSelectedTicketId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-sm text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
              >
                <option value="">{loadingTickets ? "Loading tickets..." : "Select a ticket"}</option>
                {ticketOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.ticket_number}{t.customer_name ? ` — ${t.customer_name}` : ""}
                  </option>
                ))}
              </select>
              {!loadingTickets && ticketOptions.length === 0 && (
                <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">No closed tickets found this quarter.</p>
              )}
            </div>
          )}

          {isProjectType && (
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Project / POC</label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-sm text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
              >
                <option value="">Select a project/POC</option>
                {(context.projectOptions || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.type === "poc" ? "POC" : "Project"}){p.customer_name ? ` — ${p.customer_name}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase mb-1.5">Rating</label>
            <StarPicker value={rating} onChange={setRating} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase mb-1.5">
              Comments <span className="text-gray-400 font-normal normal-case">(Optional)</span>
            </label>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows={3}
              placeholder="What did the customer say?"
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-sm text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase mb-1.5">
              Proof <span className="text-gray-400 font-normal normal-case">(Optional)</span>
            </label>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-gray-300 dark:border-slate-600 text-sm text-gray-500 dark:text-slate-400 cursor-pointer hover:border-primary-400">
              <Paperclip className="w-4 h-4" />
              {file ? file.name : "Attach a screenshot/email as evidence"}
              <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </label>
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full px-4 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            {submitting ? "Logging..." : "Log Feedback"}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Inline "Customer Feedback" panel shown inside Engineer Central's Customer
 * Engagement tab — compliance view for the two feedback requirements:
 *   - Ticket quota: 1 feedback per 5 tickets closed this fiscal quarter.
 *   - Project/POC: 1 feedback per completed project or POC.
 */
export default function CustomerFeedbackPanel({ onBack }) {
  const userName = localStorage.getItem("userName");
  const userRole = localStorage.getItem("userRole");
  const [engineerFilter, setEngineerFilter] = useState(userName || "All");
  const [engineers, setEngineers] = useState([]);
  const [requirements, setRequirements] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalContext, setModalContext] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch(`${API_URL}/api/auth/users`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setEngineers(list.filter((u) => u.role === "engineer" || u.role === "admin"));
      })
      .catch((err) => console.error("Failed to fetch engineers:", err));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const [reqRes, histRes] = await Promise.all([
        fetch(`${API_URL}/api/feedback/requirements?engineer=${encodeURIComponent(engineerFilter)}`, { headers }),
        fetch(`${API_URL}/api/feedback?engineer=${encodeURIComponent(engineerFilter)}`, { headers }),
      ]);
      setRequirements(reqRes.ok ? await reqRes.json() : null);
      setHistory(histRes.ok ? await histRes.json() : []);
    } catch (err) {
      console.error("Failed to load feedback data:", err);
    } finally {
      setLoading(false);
    }
  }, [engineerFilter]);

  useEffect(() => { load(); }, [load]);

  const canLogAs = (ownerName) => userRole === "admin" || ownerName === userName;
  const myTicketQuota = requirements?.ticketQuota?.find((q) => q.engineer === engineerFilter);
  const isAllView = engineerFilter === "All";

  const proofUrl = (path) => `${API_URL}/${String(path || "").replace(/\\/g, "/")}`;

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto w-full">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm mb-5">
        <button onClick={onBack} className="text-primary-600 dark:text-primary-400 hover:underline font-medium">
          Customer Engagement
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" />
        <span className="text-gray-500 dark:text-slate-400">Customer Feedback</span>
      </div>

      {/* Header + engineer filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customer Feedback</h1>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            1 feedback per 5 tickets closed each quarter, plus 1 per completed project/POC.
          </p>
        </div>
        <select
          value={engineerFilter}
          onChange={(e) => setEngineerFilter(e.target.value)}
          className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white px-3 py-2"
        >
          <option value="All">All Engineers</option>
          {engineers.map((e) => (
            <option key={e.id} value={e.name}>
              {e.name}{e.name === userName ? " (You)" : ""}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="text-sm text-gray-500 dark:text-slate-400 py-10 text-center">Loading...</div>
      ) : (
        <>
          {isAllView ? (
            /* Compliance grid across every engineer, for the current quarter */
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark overflow-hidden mb-8">
              <div className="px-5 py-4 border-b border-gray-200 dark:border-servicenow-dark">
                <h2 className="font-bold text-gray-900 dark:text-white">
                  Ticket Feedback Quota — {requirements?.quarter?.label}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-servicenow-dark">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 dark:text-slate-400 uppercase">Engineer</th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 dark:text-slate-400 uppercase">Closed Tickets</th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 dark:text-slate-400 uppercase">Required</th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 dark:text-slate-400 uppercase">Submitted</th>
                      <th className="px-5 py-3 text-left text-xs font-medium text-gray-600 dark:text-slate-400 uppercase">Pending</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                    {(requirements?.ticketQuota || []).map((row) => (
                      <tr key={row.engineer}>
                        <td className="px-5 py-3 font-medium text-gray-900 dark:text-white">{row.engineer}</td>
                        <td className="px-5 py-3 text-gray-700 dark:text-slate-300">{row.closedTicketsThisQuarter}</td>
                        <td className="px-5 py-3 text-gray-700 dark:text-slate-300">{row.required}</td>
                        <td className="px-5 py-3 text-gray-700 dark:text-slate-300">{row.submitted}</td>
                        <td className="px-5 py-3">
                          {row.pending > 0 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-900">
                              {row.pending} pending
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-900">
                              On track
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {(!requirements?.ticketQuota || requirements.ticketQuota.length === 0) && (
                      <tr>
                        <td colSpan={5} className="px-5 py-6 text-center text-gray-500 dark:text-slate-400">
                          No closed tickets yet this quarter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Single-engineer view: quota progress + log action */
            <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-5 mb-8">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-bold text-gray-900 dark:text-white">Ticket Feedback — {requirements?.quarter?.label}</h2>
                {canLogAs(engineerFilter) && (
                  <button
                    onClick={() => setModalContext({
                      type: "ticket_batch",
                      engineerName: engineerFilter,
                      label: `Logging ticket-quota feedback for ${engineerFilter}, ${requirements?.quarter?.label}.`,
                    })}
                    className="px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold"
                  >
                    + Log Feedback
                  </button>
                )}
              </div>
              <p className="text-sm text-gray-500 dark:text-slate-400 mb-3">
                {myTicketQuota?.closedTicketsThisQuarter || 0} tickets closed this quarter
                → {myTicketQuota?.required || 0} feedback required, {myTicketQuota?.submitted || 0} submitted.
              </p>
              <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${(myTicketQuota?.pending || 0) > 0 ? "bg-amber-500" : "bg-emerald-500"}`}
                  style={{
                    width: myTicketQuota?.required
                      ? `${Math.min(100, (myTicketQuota.submitted / myTicketQuota.required) * 100)}%`
                      : "100%",
                  }}
                />
              </div>
            </div>
          )}

          {/* Outstanding project/POC feedback */}
          <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark overflow-hidden mb-8">
            <div className="px-5 py-4 border-b border-gray-200 dark:border-servicenow-dark">
              <h2 className="font-bold text-gray-900 dark:text-white">Completed Projects/POCs Awaiting Feedback</h2>
            </div>
            {(requirements?.outstandingProjects || []).length === 0 ? (
              <div className="px-5 py-6 text-center text-sm text-gray-500 dark:text-slate-400">
                Nothing outstanding — every completed project/POC has feedback logged.
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-700">
                {requirements.outstandingProjects.map((p) => (
                  <div key={p.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {p.name}
                        <span className="ml-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                          {p.type === "poc" ? "POC" : "Project"}
                        </span>
                      </p>
                      <p className="text-xs text-gray-500 dark:text-slate-400">
                        {p.customer_name || "No customer linked"} · Owner: {p.owner_name || "Unassigned"}
                      </p>
                    </div>
                    {canLogAs(p.owner_name) && (
                      <button
                        onClick={() => setModalContext({
                          type: p.type,
                          engineerName: p.owner_name,
                          ptProjectId: p.id,
                          customerName: p.customer_name,
                          projectOptions: requirements.outstandingProjects,
                          label: `Logging feedback for "${p.name}" (${p.customer_name || "no customer linked"}).`,
                        })}
                        className="px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold shrink-0"
                      >
                        + Log Feedback
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* History */}
          <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 dark:border-servicenow-dark">
              <h2 className="font-bold text-gray-900 dark:text-white">Feedback History</h2>
            </div>
            {history.length === 0 ? (
              <div className="px-5 py-6 text-center text-sm text-gray-500 dark:text-slate-400">
                No feedback logged yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-slate-700">
                {history.map((f) => (
                  <div key={f.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
                          {f.type === "ticket_batch" ? "Ticket Quota" : f.type === "poc" ? "POC" : "Project"}
                        </span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          {f.project_name || f.ticket_number || f.engineer_name}
                        </span>
                        {f.fiscal_quarter && (
                          <span className="text-xs text-gray-400 dark:text-slate-500">{f.fiscal_quarter}</span>
                        )}
                      </div>
                      <StaticStars value={f.rating} />
                    </div>
                    {f.comments && (
                      <p className="text-sm text-gray-600 dark:text-slate-300 mb-1">{f.comments}</p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-slate-500">
                      <span>Engineer: {f.engineer_name}</span>
                      <span>Logged by {f.submitted_by_name || "Unknown"} on {new Date(f.created_at).toLocaleDateString()}</span>
                      {f.proof_file_path && (
                        <a
                          href={proofUrl(f.proof_file_path)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 dark:text-primary-400 hover:underline"
                        >
                          View proof
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {modalContext && (
        <LogFeedbackModal
          context={modalContext}
          onClose={() => setModalContext(null)}
          onSubmitted={load}
        />
      )}
    </div>
  );
}
