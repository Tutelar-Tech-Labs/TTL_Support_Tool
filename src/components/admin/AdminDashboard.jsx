import { useState, useEffect } from "react";
import EngineerLayout from "../common/EngineerLayout";
import { useNavigate } from "react-router-dom";
import ClaimDetailsModal from "../../modules/reimbursement/components/ClaimDetailsModal";
import AdminLeaveList from "../../modules/attendance/pages/AdminLeaveList";
import AdminRegularizationList from "../../modules/attendance/pages/AdminRegularizationList";
import { Ticket, Clock, CheckCircle, AlertTriangle, UserCheck, Download, Filter, ChevronDown, RotateCcw } from "lucide-react";
import toast from 'react-hot-toast';
import { StatsCard } from "../common/StatsCard";
import { TicketsTable } from "../tickets/TicketsTable";
import { useTheme } from "../../context/ThemeContext";
import { isSuperAdmin } from "../../utils/superAdmin";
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

export default function AdminDashboard({ embedded = false }) {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [tickets, setTickets] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [reimbursements, setReimbursements] = useState([]);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [approvalType, setApprovalType] = useState('ticket_requests');
  const [showApprovalDropdown, setShowApprovalDropdown] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  // Filters State
  const [filterCustomer, setFilterCustomer] = useState(() => sessionStorage.getItem('admin_filterCustomer') || 'All');
  const [filterProduct, setFilterProduct] = useState(() => sessionStorage.getItem('admin_filterProduct') || 'All');
  const [filterEngineer, setFilterEngineer] = useState(() => sessionStorage.getItem('admin_filterEngineer') || 'All');
  const [filterStatus, setFilterStatus] = useState(() => sessionStorage.getItem('admin_filterStatus') || 'All');
  const [excludeStatus, setExcludeStatus] = useState(() => sessionStorage.getItem('admin_excludeStatus') === 'true');
  const [filterType, setFilterType] = useState(() => sessionStorage.getItem('admin_filterType') || 'All');
  const [filterStartDate, setFilterStartDate] = useState(() => sessionStorage.getItem('admin_filterStartDate') || '');
  const [filterEndDate, setFilterEndDate] = useState(() => sessionStorage.getItem('admin_filterEndDate') || '');
  const [searchTicketId, setSearchTicketId] = useState(() => sessionStorage.getItem('admin_searchTicketId') || '');

  useEffect(() => {
    sessionStorage.setItem('admin_filterCustomer', filterCustomer);
    sessionStorage.setItem('admin_filterProduct', filterProduct);
    sessionStorage.setItem('admin_filterEngineer', filterEngineer);
    sessionStorage.setItem('admin_filterStatus', filterStatus);
    sessionStorage.setItem('admin_excludeStatus', excludeStatus ? 'true' : 'false');
    sessionStorage.setItem('admin_filterType', filterType);
    sessionStorage.setItem('admin_filterStartDate', filterStartDate);
    sessionStorage.setItem('admin_filterEndDate', filterEndDate);
    sessionStorage.setItem('admin_searchTicketId', searchTicketId);
  }, [filterCustomer, filterProduct, filterEngineer, filterStatus, excludeStatus, filterType, filterStartDate, filterEndDate, searchTicketId]);

  const [registeredCustomers, setRegisteredCustomers] = useState([]);

  useEffect(() => {
    const role = localStorage.getItem("userRole");
    const email = localStorage.getItem("userEmail");
    setUserEmail(email);

    if (role !== "admin") {
      navigate("/engineer/dashboard");
    }

    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const authHeaders = { 'Authorization': `Bearer ${token}` };
        const apiUrl = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;
        const [ticketsRes, approvalsRes, custRes] = await Promise.all([
          fetch(`${apiUrl}/api/tickets/dashboard`, { headers: authHeaders }),
          fetch(`${apiUrl}/api/approvals`),
          fetch(`${apiUrl}/api/customers`, { headers: authHeaders })
        ]);

        const ticketsData = await ticketsRes.json();
        const approvalsData = await approvalsRes.json();
        if (custRes.ok) {
          const custData = await custRes.json();
          const list = Array.isArray(custData) ? custData : (custData.customers || []);
          setRegisteredCustomers(list.map(c => c.name));
        }

        // Fetch Reimbursements if superadmin
        if (isSuperAdmin(localStorage.getItem("userEmail"))) {

          try {
            // Fetch pending reimbursements
            const reimbRes = await fetch(`${import.meta.env.VITE_API_URL}/api/reimbursement/pending`);
            const reimbData = await reimbRes.json();
            setReimbursements(reimbData);
          } catch (e) {
            console.error("Reimbursement fetch error:", e);
          }
        }

        const mappedTickets = ticketsData.map(t => ({
          ...t,
          openDate: t.open_date ? new Date(t.open_date).toLocaleDateString('en-CA') : '',
          type: t.ticket_type,
        }));

        setTickets(mappedTickets);
        setApprovals(approvalsData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const interval = setInterval(() => {
      // Poll for pending reimbursements only if user is admin
      if (isSuperAdmin(localStorage.getItem("userEmail"))) {
        fetch(`${import.meta.env.VITE_API_URL}/api/reimbursement/pending?_t=${Date.now()}`)
          .then(res => res.json())
          .then(data => setReimbursements(data))
          .catch(e => console.error("Polling error:", e));
      }
    }, 10000); // 10 seconds polling

    return () => clearInterval(interval);
  }, [navigate]);

  const handleApprovalAction = async (id, action) => {
    try {
      let url = `${import.meta.env.VITE_API_URL}/api/approvals/${id}`;
      let method = 'PUT';
      let body = {};

      if (action === 'grant') {
        body = { access: true };
      } else if (action === 'revoke' || action === 'reject') {
        method = 'DELETE';
      }

      const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
      };
      if (method !== 'DELETE') {
        options.body = JSON.stringify(body);
      }

      const response = await fetch(url, options);

      if (response.ok) {
        if (method === 'DELETE') {
          setApprovals(approvals.filter(a => a.id !== id));
        } else {
          setApprovals(approvals.map(a => a.id === id ? { ...a, access: 1 } : a));
        }
      }
    } catch (error) {
      console.error("Error updating approval:", error);
    }
  };

  const handleReimbursementAction = async (id, status, reason = null) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/reimbursement/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, rejection_reason: reason })
      });

      if (response.ok) {
        // Remove from list if processed to reflect "auto-refresh" behavior
        setReimbursements(reimbursements.filter(r => r.id !== id));
        toast.success(`Claim ${status} successfully`);
        setSelectedClaim(null);
      } else {
        const data = await response.json();
        toast.error(data.message || "Failed to update claim");
      }
    } catch (error) {
      console.error("Error updating reimbursement:", error);
      toast.error("Error updating claim");
    }
  };

  const handleDeleteTicket = async (ticketId) => {
    if (!window.confirm("Are you sure you want to delete this ticket? This action cannot be undone.")) {
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/tickets/${ticketId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setTickets(tickets.filter(t => t.id !== ticketId));
        toast.success("Ticket deleted successfully!");
      } else {
        const data = await response.json();
        toast.error(data.message || "Failed to delete ticket");
      }
    } catch (error) {
      console.error("Error deleting ticket:", error);
      toast.error("Error deleting ticket");
    }
  };

  const handleResetFilters = () => {
    setFilterCustomer('All');
    setFilterProduct('All');
    setFilterEngineer('All');
    setFilterStatus('All');
    setExcludeStatus(false);
    setFilterType('All');
    setFilterStartDate('');
    setFilterEndDate('');
    setSearchTicketId('');
    toast.success("Filters reset successfully!");
  };

  const superAdminEmails = (import.meta.env.VITE_SUPER_ADMIN_EMAIL || '').split(',').map(email => email.trim());
  const isSuperAdminUser = userEmail && superAdminEmails.includes(userEmail);

  // Filter Logic
  const uniqueCustomers = ['All', ...getUniqueFilterValues([...registeredCustomers, ...tickets.map(t => t.customer)])];
  const uniqueProducts = ['All', ...getUniqueFilterValues(tickets.map(t => t.product))];
  const uniqueEngineers = ['All', ...getUniqueFilterValues([...tickets.map(t => t.assigned_engineer), ...tickets.map(t => t.escalated_engineer)])];
  const uniqueStatuses = ['All', 'Open', 'In Progress', 'Pending Customer', 'Pending TAC', 'Closed'];
  const uniqueTypes = ['All', ...getUniqueFilterValues(tickets.map(t => t.type))];

  // Tickets marked "Personal" are for individual use and stay out of the
  // default main table/dashboard — they only show when the Ticket Type
  // filter explicitly asks for "Personal" or a direct ticket ID search finds one.
  const filteredTickets = tickets.filter(t => {
    const matchCustomer = filterCustomer === 'All' ||
      (t.customer && formatFilterName(t.customer).toLowerCase() === filterCustomer.toLowerCase());
    const matchProduct = filterProduct === 'All' ||
      (t.product && formatFilterName(t.product).toLowerCase() === filterProduct.toLowerCase());
    const matchEngineer = filterEngineer === 'All' ||
      (t.assigned_engineer && formatFilterName(t.assigned_engineer).toLowerCase() === filterEngineer.toLowerCase()) ||
      (t.escalated_engineer && formatFilterName(t.escalated_engineer).toLowerCase() === filterEngineer.toLowerCase());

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
      (t.type && formatFilterName(t.type).toLowerCase() === filterType.toLowerCase());

    const s = searchTicketId.trim().toLowerCase();
    const matchSearch = s === '' || (String(t.ticket_number || '').toLowerCase().includes(s)) || String(t.id).includes(s);

    let matchDate = true;
    if (filterStartDate && filterEndDate) {
      const ticketDate = new Date(t.open_date);
      const start = new Date(filterStartDate);
      const end = new Date(filterEndDate);
      end.setHours(23, 59, 59, 999);

      matchDate = ticketDate >= start && ticketDate <= end;
    }

    if (isPersonalTicket(t)) {
      const explicitlyRequested = filterType.toLowerCase() === 'personal' || (s !== '' && matchSearch);
      if (!explicitlyRequested) return false;
    }

    return matchCustomer && matchProduct && matchEngineer && matchStatus && matchType && matchDate && matchSearch;
  });

  const handleExportCSV = () => {
    if (filteredTickets.length === 0) {
      toast.error("No tickets to export");
      return;
    }

    const parseComments = (tl) => {
      if (!tl || !Array.isArray(tl)) return "";
      const comments = tl.filter(entry => 
        entry.event === "Comment added" || entry.event === "Resolution Provided"
      );
      return comments.map(entry => {
        const dateStr = entry.date ? new Date(entry.date).toLocaleString("en-IN") : "";
        const userStr = entry.user || "System";
        const commentText = entry.meta?.text || "";
        return `[${dateStr}] ${userStr}: ${commentText}`;
      }).join(" | ");
    };

    const headers = [
      "Ticket ID", "Severity", "Ticket Type", "Status", "Technology", "Customer Name",
      "Serial No", "Engineer Name", "Issue Subject", "Issue Description",
      "OEM TAC Involved", "TAC Case No.", "Engineer Remarks", "Problem Resolution",
      "Open Date", "Last Updated Date", "Close Date", "Comments"
    ];

    const csvContent = [
      headers.join(","),
      ...filteredTickets.map(t => [
        t.ticket_number,
        t.severity,
        `"${(t.ticket_type || '').replace(/"/g, '""')}"`,
        t.status,
        `"${(t.product || '').replace(/"/g, '""')}"`,
        `"${(t.customer || '').replace(/"/g, '""')}"`,
        `"${(t.customer_serial_no || '').replace(/"/g, '""')}"`,
        `"${(t.assigned_engineer || '').replace(/"/g, '""')}"`,
        `"${(t.issue_subject || '').replace(/"/g, '""')}"`,
        `"${(t.issue_description || '').replace(/"/g, '""')}"`,
        `"${(t.oem_tac_involved || '').replace(/"/g, '""')}"`,
        `"${(t.tac_case_number || '').replace(/"/g, '""')}"`,
        `"${(t.engineer_remarks || '').replace(/"/g, '""')}"`,
        `"${(t.problem_resolution || '').replace(/"/g, '""')}"`,
        t.openDate,
        t.updatedDate || (t.updated_at ? new Date(t.updated_at).toISOString().split('T')[0] : t.openDate),
        t.close_date ? new Date(t.close_date).toISOString().split('T')[0] : '',
        `"${parseComments(t.timeline).replace(/"/g, '""')}"`
      ].join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute("href", url);
      link.setAttribute("download", `tickets_export_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Exported successfully!");
    }
  };

  const ticketApprovalsCount = approvals.filter(a => !a.access).length;

  const reimbursementApprovalsCount = reimbursements.filter(r => r.status === 'Pending' || r.status === 'Submitted').length;

  // Dashboard stats/charts always exclude Personal tickets, regardless of filters.
  const dashboardTickets = tickets.filter(t => !isPersonalTicket(t));

  const stats = {
    total: dashboardTickets.length,
    open: dashboardTickets.filter(t => t.status === 'Open').length,
    closed: dashboardTickets.filter(t => t.status === 'Closed').length,
    critical: dashboardTickets.filter(t => t.severity === 'Critical').length,
    pendingApprovals: ticketApprovalsCount + reimbursementApprovalsCount,
    pendingTicketApprovals: ticketApprovalsCount,
    pendingReimbursements: reimbursementApprovalsCount,
  };

  const severityData = [
    { name: "Critical", value: dashboardTickets.filter(t => t.severity === 'Critical').length, color: "#ef4444" },
    { name: "High", value: dashboardTickets.filter(t => t.severity === 'High').length, color: "#f97316" },
    { name: "Medium", value: dashboardTickets.filter(t => t.severity === 'Medium').length, color: "#eab308" },
    { name: "Low", value: dashboardTickets.filter(t => t.severity === 'Low').length, color: "#22c55e" },
  ];

  const statusData = [
    { name: "Open", value: stats.open, color: "#3b82f6" },
    { name: "In Progress", value: dashboardTickets.filter(t => t.status === 'In Progress').length, color: "#a855f7" },
    { name: "Closed", value: stats.closed, color: "#6b7280" },
  ];

  const chartTextColor = theme === 'dark' ? '#cbd5e1' : '#475569';
  const chartGridColor = theme === 'dark' ? '#334155' : '#e2e8f0';
  const tooltipStyle = theme === 'dark' ? { backgroundColor: '#053c57', borderColor: '#053c57', color: '#fff' } : {};

  // Approval type labels for the dropdown
  const approvalTypes = [
    { key: 'ticket_requests', label: 'Ticket Requests', count: ticketApprovalsCount },
    { key: 'leave', label: 'Leave Approvals', count: 0 },
    { key: 'attendance', label: 'Attendance Approvals', count: 0 },
    { key: 'reimbursement', label: 'Reimbursement', count: reimbursementApprovalsCount },
  ];

  const currentApprovalLabel = approvalTypes.find(a => a.key === approvalType)?.label || 'Approvals';
  const totalPendingApprovals = approvalTypes.reduce((sum, a) => sum + a.count, 0);

  const dashboardContent = (
    <>
      <div className="p-8 max-w-[1400px] mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
            <p className="text-gray-600 dark:text-slate-400 mt-2">
              Overview of all support tickets and system status
            </p>
          </div>

          <div className="flex bg-gray-100 dark:bg-servicenow-dark p-1 rounded-lg items-center gap-1">
            {/* Overview Tab */}
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-5 py-2.5 rounded-md font-medium transition ${activeTab === 'overview'
                ? 'bg-white dark:bg-servicenow-light text-primary-600 dark:text-primary-400 shadow-sm'
                : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              Overview
            </button>

            {/* Approvals Tab with Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setActiveTab('approvals');
                  setShowApprovalDropdown(!showApprovalDropdown);
                }}
                className={`px-5 py-2.5 rounded-md font-medium transition flex items-center gap-2 ${activeTab === 'approvals'
                  ? 'bg-white dark:bg-servicenow-light text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
              >
                Approvals
                {totalPendingApprovals > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                    {totalPendingApprovals}
                  </span>
                )}
                <ChevronDown className={`w-4 h-4 transition-transform ${showApprovalDropdown && activeTab === 'approvals' ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              {showApprovalDropdown && activeTab === 'approvals' && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-servicenow-light rounded-xl shadow-2xl border border-gray-200 dark:border-servicenow-dark z-50 overflow-hidden animate-fade-in">
                  {approvalTypes.map((type) => (
                    <button
                      key={type.key}
                      onClick={() => {
                        setApprovalType(type.key);
                        setShowApprovalDropdown(false);
                      }}
                      className={`w-full px-4 py-3 text-left text-sm font-medium flex items-center justify-between transition-all ${
                        approvalType === type.key
                          ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 border-l-4 border-primary-500'
                          : 'text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-servicenow border-l-4 border-transparent'
                      }`}
                    >
                      <span>{type.label}</span>
                      {type.count > 0 && (
                        <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                          {type.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Close dropdown when clicking outside */}
        {showApprovalDropdown && (
          <div className="fixed inset-0 z-40" onClick={() => setShowApprovalDropdown(false)} />
        )}

        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatsCard
                icon={Ticket}
                title="Total Tickets"
                value={stats.total}
                color="blue"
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
              />
              <StatsCard
                icon={UserCheck}
                title="Pending Approvals"
                value={stats.pendingApprovals}
                color="purple"
                subtitle="Requests waiting"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl p-6 shadow-sm border border-gray-200 dark:border-servicenow-dark">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Tickets by Severity</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={severityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => percent > 0 ? `${name} ${(percent * 100).toFixed(0)}%` : ""}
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
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Tickets by Status</h3>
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
              <h2 className="text-xl font-bold text-gray-900 mb-4">All Tickets</h2>

              {/* Filters and Export Section */}
              <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light p-4 rounded-xl border border-gray-200 dark:border-servicenow-dark shadow-sm mb-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-3 items-center">
                    <div className="flex items-center gap-2 text-gray-600 dark:text-slate-300">
                      <Filter className="w-4 h-4" />
                      <span className="text-sm font-medium">Filter by:</span>
                    </div>

                    {/* Customer Filter */}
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

                    {/* Product Filter */}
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

                    {/* Engineer Filter */}
                    <select
                      value={filterEngineer}
                      onChange={(e) => setFilterEngineer(e.target.value)}
                      className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white"
                    >
                      <option value="All">All Engineers</option>
                      {uniqueEngineers.filter(e => e !== 'All').map(e => (
                        <option key={e} value={e}>{e}</option>
                      ))}
                    </select>

                    {/* Status Filter */}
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
                          <span className="font-semibold text-gray-650 dark:text-slate-300">NOT</span>
                        </label>
                      )}
                    </div>

                    {/* Ticket Type Filter — the only way "Personal" tickets surface in this table */}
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

                    {/* Date Range Filter */}
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 dark:text-slate-300">From:</span>
                      <input
                        type="date"
                        value={filterStartDate}
                        onChange={(e) => setFilterStartDate(e.target.value)}
                        className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white px-2 py-1"
                      />
                      <span className="text-sm text-gray-600 dark:text-slate-300">To:</span>
                      <input
                        type="date"
                        value={filterEndDate}
                        onChange={(e) => setFilterEndDate(e.target.value)}
                        className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white px-2 py-1"
                      />
                    </div>

                    {/* Reset Button */}
                    <button
                      onClick={handleResetFilters}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-750 dark:text-slate-200 rounded-md text-xs font-semibold shadow-xs transition-all duration-150 cursor-pointer"
                      title="Reset all filters"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Filters
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      value={searchTicketId}
                      onChange={(e) => setSearchTicketId(e.target.value)}
                      placeholder="Search Ticket ID"
                      className="text-sm border-gray-300 dark:border-slate-700 rounded-md shadow-sm focus:border-primary-500 focus:ring-primary-500 dark:bg-servicenow-dark dark:text-white px-3 py-2"
                    />
                    <button
                      onClick={handleExportCSV}
                      className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition shadow-sm text-sm font-medium"
                    >
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                  </div>
                </div>
              </div>

              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">All Tickets</h2>
              <TicketsTable
                tickets={filteredTickets}
                onTicketClick={(ticketId) => navigate(`/tickets/${ticketId}`)}
                actionLabel="View"
                showDelete={isSuperAdminUser}
                onDeleteClick={handleDeleteTicket}
              />
            </div>
          </>
        )}

        {activeTab === 'approvals' && (
          <div>
            {/* Sub-header showing current approval type */}
            <div className="mb-6 flex items-center gap-3">
              <div className="w-2 h-8 bg-primary-500 rounded-full"></div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{currentApprovalLabel}</h2>
            </div>

            {/* Ticket Requests */}
            {approvalType === 'ticket_requests' && (
              <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark overflow-hidden transition-colors">
                <div className="p-6 border-b border-gray-200 dark:border-servicenow-dark">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Access Requests</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
                    <thead className="bg-gray-50 dark:bg-servicenow-dark">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Ticket</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Requester</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-servicenow-light divide-y divide-gray-200 dark:divide-slate-700">
                      {approvals.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="px-6 py-4 text-center text-gray-500">
                            No access requests found
                          </td>
                        </tr>
                      ) : (
                        approvals.map((approval) => (
                          <tr key={approval.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">#{approval.ticket_id}</div>
                              <div className="text-sm text-gray-500">{approval.issue_subject}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">{approval.requester_name}</div>
                              <div className="text-sm text-gray-500">{approval.requester_email}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(approval.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${approval.access ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                                }`}>
                                {approval.access ? 'Granted' : 'Pending'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              {!approval.access && (
                                <div className="flex justify-end gap-2">
                                  <button
                                    onClick={() => handleApprovalAction(approval.id, 'grant')}
                                    className="text-green-600 hover:text-green-900 bg-green-50 px-3 py-1 rounded-md"
                                  >
                                    Grant
                                  </button>
                                  <button
                                    onClick={() => handleApprovalAction(approval.id, 'reject')}
                                    className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1 rounded-md"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                              {!!approval.access && (
                                <button
                                  onClick={() => handleApprovalAction(approval.id, 'revoke')}
                                  className="text-red-600 hover:text-red-900"
                                >
                                  Revoke Access
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Leave Approvals — Embedded Component */}
            {approvalType === 'leave' && (
              <AdminLeaveList embedded />
            )}

            {/* Attendance Approvals — Embedded Component */}
            {approvalType === 'attendance' && (
              <AdminRegularizationList embedded />
            )}

            {/* Reimbursement Approvals */}
            {approvalType === 'reimbursement' && (
              <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark overflow-hidden transition-colors">
                <div className="p-6 border-b border-gray-200 dark:border-servicenow-dark">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Reimbursement / Expense Claims</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
                    <thead className="bg-gray-50 dark:bg-servicenow-dark">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Claim ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Report Name</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Employee</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Amount</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-servicenow-light divide-y divide-gray-200 dark:divide-slate-700">
                      {reimbursements.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="px-6 py-4 text-center text-gray-500 dark:text-slate-400">
                            No reimbursement claims found
                          </td>
                        </tr>
                      ) : (
                        reimbursements.map((claim) => (
                          <tr key={claim.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-400">
                              {new Date(claim.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap font-mono text-xs text-primary-600 dark:text-primary-400">
                              {claim.claim_number || '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900 dark:text-white">{claim.report_name}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900 dark:text-white">{claim.employee_name}</div>
                              <div className="text-sm text-gray-500 dark:text-slate-400">{claim.employee_email}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap font-bold text-green-600 dark:text-green-400">
                              ₹{claim.total_amount}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${claim.status === 'Approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                                claim.status === 'Rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                                  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                                }`}>
                                {claim.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-400">
                              {claim.status === 'Submitted' && (
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setSelectedClaim(claim)}
                                    className="text-primary-600 hover:text-primary-900 bg-primary-50 px-3 py-1 rounded-md dark:bg-primary-900/20 dark:text-primary-400 dark:hover:text-primary-300"
                                  >
                                    Details
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {selectedClaim && (
        <ClaimDetailsModal
          claim={selectedClaim}
          onClose={() => setSelectedClaim(null)}
          onAction={handleReimbursementAction}
        />
      )}
    </>
  );

  if (embedded) {
    return dashboardContent;
  }

  return (
    <EngineerLayout>
      {dashboardContent}
    </EngineerLayout>
  );
}
