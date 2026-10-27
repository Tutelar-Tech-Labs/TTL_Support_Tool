import { useState, useEffect } from "react";
import EngineerLayout from "../common/EngineerLayout";
import DashboardHeader from "../common/DashboardHeader"; // Import new header
import { useNavigate } from "react-router-dom";
import toast from 'react-hot-toast';
import { Ticket, Clock, CheckCircle, AlertTriangle, RotateCcw } from "lucide-react";
import { StatsCard } from "../common/StatsCard";
import { TicketsTable } from "../tickets/TicketsTable";
import { useTheme } from "../../context/ThemeContext";
import { isPersonalTicket } from "../../utils/ticketType";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

// Helper to format values consistently, converting to Title Case for purely lowercase entries
// but preserving mixed-case/acronyms.
const formatFilterName = (str) => {
  if (!str) return '';
  const trimmed = str.trim();
  const acronyms = ['TTL', 'NGFW', 'SOC', 'UAT', 'BCP', 'OEM', 'TAC', 'EDR', 'XDR', 'SIEM', 'SOAR', 'ASM', 'TIM', 'CSPM', 'CWP', 'CIEM', 'IAC', 'SASE', 'CASB'];
  if (acronyms.includes(trimmed.toUpperCase())) {
    return trimmed.toUpperCase();
  }
  if (trimmed === trimmed.toLowerCase()) {
    return trimmed
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  return trimmed;
};

// Helper to extract unique values case-insensitively
const getUniqueFilterValues = (arr) => {
  const seen = new Set();
  const unique = [];
  arr.forEach(val => {
    if (!val) return;
    const formatted = formatFilterName(val);
    const lower = formatted.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(formatted);
    }
  });
  return unique.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
};

export default function EngineerDashboard({ embedded = false }) {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [myApprovals, setMyApprovals] = useState({});
  // Filters for My Assigned Tickets
  const [filterCustomer, setFilterCustomer] = useState(() => sessionStorage.getItem('eng_filterCustomer') || 'All');
  const [filterProduct, setFilterProduct] = useState(() => sessionStorage.getItem('eng_filterProduct') || 'All');
  const [filterStatus, setFilterStatus] = useState(() => sessionStorage.getItem('eng_filterStatus') || 'All');
  const [excludeStatus, setExcludeStatus] = useState(() => sessionStorage.getItem('eng_excludeStatus') === 'true');
  const [filterType, setFilterType] = useState(() => sessionStorage.getItem('eng_filterType') || 'All');
  const [filterStartDate, setFilterStartDate] = useState(() => sessionStorage.getItem('eng_filterStartDate') || '');
  const [filterEndDate, setFilterEndDate] = useState(() => sessionStorage.getItem('eng_filterEndDate') || '');
  const [searchTicketId, setSearchTicketId] = useState(() => sessionStorage.getItem('eng_searchTicketId') || '');
  // Filter for the "Other Tickets" section — lets you narrow it down to one engineer's tickets by name
  const [filterOtherEngineer, setFilterOtherEngineer] = useState(() => sessionStorage.getItem('eng_filterOtherEngineer') || 'All');

  useEffect(() => {
    sessionStorage.setItem('eng_filterCustomer', filterCustomer);
    sessionStorage.setItem('eng_filterProduct', filterProduct);
    sessionStorage.setItem('eng_filterStatus', filterStatus);
    sessionStorage.setItem('eng_excludeStatus', excludeStatus ? 'true' : 'false');
    sessionStorage.setItem('eng_filterType', filterType);
    sessionStorage.setItem('eng_filterStartDate', filterStartDate);
    sessionStorage.setItem('eng_filterEndDate', filterEndDate);
    sessionStorage.setItem('eng_searchTicketId', searchTicketId);
    sessionStorage.setItem('eng_filterOtherEngineer', filterOtherEngineer);
  }, [filterCustomer, filterProduct, filterStatus, excludeStatus, filterType, filterStartDate, filterEndDate, searchTicketId, filterOtherEngineer]);

  const [registeredCustomers, setRegisteredCustomers] = useState([]);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`}/api/tickets/dashboard`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        // Map API response to UI model
        const mappedTickets = data.map(t => ({
          ...t,
          openDate: t.open_date ? new Date(t.open_date).toLocaleDateString('en-CA') : '',
          assignedEngineer: t.assigned_engineer,
          escalatedEngineer: t.escalated_engineer
        }));
        setTickets(mappedTickets);
      } catch (error) {
        console.error("Error fetching tickets:", error);
      } finally {
        setLoading(false);
      }
    };

    const fetchApprovals = async () => {
      const userId = localStorage.getItem("userId");
      if (!userId) return;
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`}/api/approvals/my/${userId}`);
        const data = await response.json();
        const map = {};
        // backend returns { ticket_id, access } where access is 1 (true) or 0 (false)
        data.forEach(a => map[a.ticket_id] = a.access);
        setMyApprovals(map);
      } catch (error) {
        console.error("Error fetching approvals:", error);
      }
    };

    const fetchCustomers = async () => {
      try {
        const token = localStorage.getItem('token');
        const apiUrl = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;
        const res = await fetch(`${apiUrl}/api/customers`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : (data.customers || []);
          setRegisteredCustomers(list.map(c => c.name));
        }
      } catch (err) {
        console.error("Error fetching customers:", err);
      }
    };

    fetchTickets();
    fetchApprovals();
    fetchCustomers();
  }, []);

  const handleRequestAccess = async (ticketId) => {
    const userId = localStorage.getItem("userId");
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/approvals/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId, requesterId: userId })
      });

      if (response.ok) {
        // Set to 0 (false) representing pending access
        setMyApprovals(prev => ({ ...prev, [ticketId]: 0 }));
        toast.success("Access requested successfully!");
      } else {
        const data = await response.json();
        toast.error(data.message || "Failed to request access");
      }
    } catch (error) {
      console.error("Error requesting access:", error);
      toast.error("Error requesting access");
    }
  };

  const getActionLabel = (ticket) => {
    const access = myApprovals[ticket.id];
    // access is 1 (true) for granted, 0 (false) for pending, undefined for no request
    // Using loose equality to handle potentially string '1' from DB
    if (access == 1 || access === true) return 'View';
    if (access === 0 || access === false) return 'Request Sent';
    return 'Request Access';
  };

  const handleOtherTicketAction = (ticketId) => {
    const access = myApprovals[ticketId];
    if (access == 1 || access === true) {
      navigate(`/tickets/${ticketId}`);
    } else if (access === 0 || access === false) {
      toast.info("Request is pending approval");
    } else {
      handleRequestAccess(ticketId);
    }
  };

  const handleResetFilters = () => {
    setFilterCustomer('All');
    setFilterProduct('All');
    setFilterStatus('All');
    setExcludeStatus(false);
    setFilterType('All');
    setFilterStartDate('');
    setFilterEndDate('');
    setSearchTicketId('');
    toast.success("Filters reset successfully!");
  };

  const userName = localStorage.getItem("userName");
  const isMine = (t) => t.assignedEngineer === userName || t.escalatedEngineer === userName;
  const myTickets = tickets.filter(isMine);
  // Other engineers' Personal tickets never belong in "Other Tickets" — no override here.
  const otherTickets = tickets.filter(t => !isMine(t) && !isPersonalTicket(t));

  // Unique lists for filter dropdowns (combining registered & ticket customers)
  const uniqueCustomers = ['All', ...getUniqueFilterValues([...registeredCustomers, ...tickets.map(t => t.customer)])];
  const uniqueProducts = ['All', ...getUniqueFilterValues(tickets.map(t => t.product))];
  const uniqueStatuses = ['All', 'Open', 'In Progress', 'Pending Customer', 'Pending TAC', 'Closed'];
  const uniqueTypes = ['All', ...getUniqueFilterValues(myTickets.map(t => t.ticket_type))];
  const uniqueOtherEngineers = ['All', ...getUniqueFilterValues(otherTickets.map(t => t.assignedEngineer))];

  // Apply filter to my tickets. Personal tickets stay hidden from this list by
  // default — they surface only when the Type filter asks for "Personal" or a
  // direct ticket ID search finds one.
  const filteredMyTickets = myTickets.filter(t => {
    const matchCustomer = filterCustomer === 'All' ||
      (t.customer && formatFilterName(t.customer).toLowerCase() === filterCustomer.toLowerCase());
    const matchProduct = filterProduct === 'All' ||
      (t.product && formatFilterName(t.product).toLowerCase() === filterProduct.toLowerCase());
    let matchStatus = true;
    if (filterStatus !== 'All') {
      const statusLower = t.status ? formatFilterName(t.status).toLowerCase() : '';
      const filterLower = filterStatus.toLowerCase();
      const isSameStatus = statusLower === filterLower ||
        (filterStatus === 'Pending Customer' && (statusLower === 'pending from customer' || statusLower === 'pending customer')) ||
        (filterStatus === 'Pending TAC' && (statusLower === 'pending with palo alto tac' || statusLower === 'pending tac'));
      matchStatus = excludeStatus ? !isSameStatus : isSameStatus;
    }
    const matchType = filterType === 'All' ||
      (t.ticket_type && formatFilterName(t.ticket_type).toLowerCase() === filterType.toLowerCase());
    const s = searchTicketId.trim().toLowerCase();
    const matchSearch = s === '' || (String(t.ticket_number || '').toLowerCase().includes(s)) || String(t.id).includes(s);
    let matchDate = true;
    if (filterStartDate && filterEndDate) {
      const ticketDate = new Date(t.open_date || t.openDate);
      const start = new Date(filterStartDate);
      const end = new Date(filterEndDate);
      end.setHours(23, 59, 59, 999);
      matchDate = ticketDate >= start && ticketDate <= end;
    }

    if (isPersonalTicket(t)) {
      const explicitlyRequested = filterType.toLowerCase() === 'personal' || (s !== '' && matchSearch);
      if (!explicitlyRequested) return false;
    }

    return matchCustomer && matchProduct && matchStatus && matchType && matchDate && matchSearch;
  });

  // Apply the engineer-name filter to the "Other Tickets" list
  const filteredOtherTickets = otherTickets.filter(t => {
    if (filterOtherEngineer === 'All') return true;
    return t.assignedEngineer && formatFilterName(t.assignedEngineer).toLowerCase() === filterOtherEngineer.toLowerCase();
  });

  // Filter tickets that are either assigned/escalated to the user or have access granted
  const accessibleTickets = tickets.filter(t => {
    const access = myApprovals[t.id];
    const hasAccess = access === 1 || access === true;
    return isMine(t) || hasAccess;
  });

  // Dashboard stats/charts always exclude Personal tickets, regardless of filters.
  const dashboardTickets = accessibleTickets.filter(t => !isPersonalTicket(t));

  const stats = {
    total: dashboardTickets.length,
    open: dashboardTickets.filter(t => t.status === 'Open').length,
    closed: dashboardTickets.filter(t => t.status === 'Closed').length,
    critical: dashboardTickets.filter(t => t.severity === 'Critical').length,
    high: dashboardTickets.filter(t => t.severity === 'High').length,
    medium: dashboardTickets.filter(t => t.severity === 'Medium').length,
    low: dashboardTickets.filter(t => t.severity === 'Low').length,
  };

  const severityData = [
    { name: "Critical", value: stats.critical, color: "#ef4444" },
    { name: "High", value: stats.high, color: "#f97316" },
    { name: "Medium", value: stats.medium, color: "#eab308" },
    { name: "Low", value: stats.low, color: "#22c55e" },
  ];

  const statusData = [
    { name: "Open", value: stats.open, color: "#3b82f6" },
    { name: "In Progress", value: dashboardTickets.filter(t => t.status === 'In Progress').length, color: "#a855f7" },
    { name: "Closed", value: stats.closed, color: "#6b7280" },
  ];

  const chartTextColor = theme === 'dark' ? '#cbd5e1' : '#475569'; // slate-300 : slate-600
  const chartGridColor = theme === 'dark' ? '#334155' : '#e2e8f0'; // slate-700 : slate-200
  const tooltipStyle = theme === 'dark' ? { backgroundColor: '#053c57', borderColor: '#053c57', color: '#fff' } : {};

  const content = (
      <div className="p-8 max-w-[1400px] mx-auto">
        <DashboardHeader 
          title="Engineer Dashboard" 
          subtitle="Welcome back! Here's your ticket overview" 
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 my-8">
          <StatsCard
            icon={Ticket}
            title="Total Tickets Assigned"
            value={stats.total}
            color="blue"
            trend={{ value: "+3 this week", isPositive: true }}
          />
          <StatsCard
            icon={Clock}
            title="Open Tickets"
            value={stats.open}
            color="orange"
            subtitle="Requires attention"
          />
          <StatsCard
            icon={CheckCircle}
            title="Closed Tickets"
            value={stats.closed}
            color="green"
            trend={{ value: "+5 this week", isPositive: true }}
          />
          <StatsCard
            icon={AlertTriangle}
            title="Critical Priority"
            value={stats.critical}
            color="red"
            subtitle="Immediate action needed"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl p-6 shadow-sm border border-gray-200 dark:border-servicenow-dark">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Tickets by Severity
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    percent > 0 ? `${name} ${(percent * 100).toFixed(0)}%` : ""
                  }
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend formatter={(value) => <span style={{ color: chartTextColor }}>{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl p-6 shadow-sm border border-gray-200 dark:border-servicenow-dark">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Tickets by Status
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                <XAxis dataKey="name" stroke={chartTextColor} />
                <YAxis stroke={chartTextColor} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: theme === 'dark' ? '#021e2e' : '#f8fafc' }} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {statusData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              My Assigned Tickets
            </h2>
            <button
              onClick={() => navigate("/tickets/create")}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 transition font-medium"
            >
              Create New Ticket
            </button>
          </div>
          {/* Filters */}
          <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light p-4 rounded-xl border border-gray-200 dark:border-servicenow-dark shadow-sm mb-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap gap-3 items-center">
                <select
                  value={filterCustomer}
                  onChange={(e) => setFilterCustomer(e.target.value)}
                  className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white"
                >
                  <option value="All">All Customers</option>
                  {uniqueCustomers.filter(c => c !== 'All').map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={filterProduct}
                  onChange={(e) => setFilterProduct(e.target.value)}
                  className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white"
                >
                  <option value="All">All Products</option>
                  {uniqueProducts.filter(p => p !== 'All').map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <select
                    value={filterStatus}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFilterStatus(val);
                      if (val === 'All') setExcludeStatus(false);
                    }}
                    className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white"
                  >
                    <option value="All">All Statuses</option>
                    {uniqueStatuses.filter(s => s !== 'All').map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>

                  {filterStatus !== 'All' && (
                    <label className="flex items-center gap-1.5 text-xs text-gray-700 dark:text-slate-350 cursor-pointer select-none bg-white dark:bg-servicenow-dark border border-gray-300 dark:border-slate-700 rounded-md px-2 py-1.5 shadow-sm hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors">
                      <input
                        type="checkbox"
                        checked={excludeStatus}
                        onChange={(e) => setExcludeStatus(e.target.checked)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 w-3.5 h-3.5"
                      />
                      <span className="font-semibold text-gray-655 dark:text-slate-300">NOT</span>
                    </label>
                  )}
                </div>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white"
                >
                  <option value="All">All Types</option>
                  {uniqueTypes.filter(ty => ty !== 'All').map(ty => (
                    <option key={ty} value={ty}>{ty}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={searchTicketId}
                  onChange={(e) => setSearchTicketId(e.target.value)}
                  placeholder="Search Ticket ID"
                  className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white px-3 py-2"
                />
                <input
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white px-2 py-1"
                />
                <span className="text-sm text-gray-500 dark:text-slate-300">to</span>
                <input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white px-2 py-1"
                />
                <button
                  onClick={handleResetFilters}
                  className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-750 dark:text-slate-200 rounded-md text-xs font-semibold shadow-xs transition-all duration-150 cursor-pointer"
                  title="Reset all filters"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>
            </div>
          </div>
          <TicketsTable
            tickets={filteredMyTickets}
            onTicketClick={(ticketId) => navigate(`/tickets/${ticketId}`)}
            actionLabel="View"
          />
        </div>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4 gap-4 flex-wrap">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Other Tickets
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={filterOtherEngineer}
                onChange={(e) => setFilterOtherEngineer(e.target.value)}
                className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white"
              >
                <option value="All">All Engineers</option>
                {uniqueOtherEngineers.filter(e => e !== 'All').map(e => (
                  <option key={e} value={e}>{e}</option>
                ))}
              </select>
            </div>
          </div>
          <TicketsTable
            tickets={filteredOtherTickets}
            onTicketClick={(ticketId) => {
               const access = myApprovals[ticketId];
               if (access === 1 || access === true) navigate(`/tickets/${ticketId}`);
               else toast.error("You need to request access to view this ticket.");
            }}
            actionLabel={getActionLabel}
            onActionClick={handleOtherTicketAction}
          />
        </div>
      </div>
  );

  return embedded ? content : <EngineerLayout>{content}</EngineerLayout>;
}
