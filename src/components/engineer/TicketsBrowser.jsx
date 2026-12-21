import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { TicketsTable } from "../tickets/TicketsTable";
import { isPersonalTicket } from "../../utils/ticketType";

const SUB_TABS = [
  { id: "my", label: "My Tickets", desc: "Everything assigned or escalated to the selected engineer." },
  { id: "open", label: "Open Tickets", desc: "Tickets not yet closed." },
  { id: "escalations", label: "Escalations", desc: "Tickets escalated to the selected engineer." },
  { id: "closed", label: "Closed Tickets", desc: "Resolved and closed tickets." },
  { id: "personal", label: "Personal", desc: "Tickets marked Personal for the selected engineer's own use." },
];

/**
 * Inline tickets browser shown inside Engineer Central's "Customer Engagement"
 * tab when the "My Tickets" card is clicked — stays within the tab (breadcrumb +
 * sub-tabs) instead of navigating away to the standalone dashboard.
 */
export default function TicketsBrowser({ onBack }) {
  const navigate = useNavigate();
  const userName = localStorage.getItem("userName");
  const [subTab, setSubTab] = useState("my");
  const [engineerFilter, setEngineerFilter] = useState(userName || "All");
  const [tickets, setTickets] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;
    const token = localStorage.getItem("token");

    const fetchTickets = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/tickets/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setTickets(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to fetch tickets:", err);
      } finally {
        setLoading(false);
      }
    };

    const fetchEngineers = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/auth/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setEngineers(list.filter((u) => u.role === "engineer" || u.role === "admin"));
      } catch (err) {
        console.error("Failed to fetch engineers:", err);
      }
    };

    fetchTickets();
    fetchEngineers();
  }, []);

  const isInScope = (t) =>
    engineerFilter === "All" ||
    t.assigned_engineer === engineerFilter ||
    t.escalated_engineer === engineerFilter;

  const scoped = tickets.filter(isInScope);

  const filteredTickets = scoped.filter((t) => {
    // Personal tickets only show up under the dedicated "Personal" sub-tab.
    if (subTab === "personal") return isPersonalTicket(t);
    if (isPersonalTicket(t)) return false;

    if (subTab === "closed") return t.status === "Closed";
    if (subTab === "open") return t.status !== "Closed";
    if (subTab === "escalations") return !!t.escalated_engineer;
    return true; // "my" — everything in scope
  });

  const activeSubTab = SUB_TABS.find((s) => s.id === subTab);

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto w-full">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm mb-5">
        <button
          onClick={onBack}
          className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
        >
          Customer Engagement
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" />
        <span className="text-primary-600 dark:text-primary-400 font-medium">Tickets</span>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400 dark:text-slate-500" />
        <span className="text-gray-500 dark:text-slate-400">{activeSubTab?.label}</span>
      </div>

      {/* Sub-tab pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {SUB_TABS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSubTab(s.id)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
              subTab === s.id
                ? "bg-primary-600 text-white"
                : "bg-white dark:bg-servicenow-light text-gray-600 dark:text-slate-300 border border-gray-200 dark:border-servicenow-dark hover:border-primary-400 dark:hover:border-primary-500"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Header + engineer filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{activeSubTab?.label}</h2>
          <p className="text-sm text-gray-500 dark:text-slate-400">{activeSubTab?.desc}</p>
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
        <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark text-sm text-gray-500 dark:text-slate-400 py-10 text-center">
          Loading tickets...
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark text-sm text-gray-500 dark:text-slate-400 py-10 text-center">
          No tickets found.
        </div>
      ) : (
        <TicketsTable
          tickets={filteredTickets}
          onTicketClick={(ticketId) => navigate(`/tickets/${ticketId}`)}
          actionLabel="View"
        />
      )}
    </div>
  );
}
