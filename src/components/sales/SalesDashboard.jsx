
import { useState, useEffect, useCallback } from "react";
import EngineerLayout from "../common/EngineerLayout";
import { useNavigate } from "react-router-dom";
import { Plus, BarChart2, PieChart as PieChartIcon, TrendingUp, Edit2, Trash2, X, Save, ClipboardList } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import toast from "react-hot-toast";
import { isSuperAdmin } from "../../utils/superAdmin";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658'];

const ARCHIVED_STATUSES = ['Won', 'Lost', 'Hold'];

const STAGE_KEYS = {
  stage1: ['decision_maker_name', 'influencer_name', 'purchase_procurement', 'mapped_product', 'problem_statement', 'meeting_date_dm', 'dm_name_meeting', 'rant_date', 'bant_budget', 'bant_authority', 'bant_need', 'bant_timeline', 'qual_doc_upload', 'tech_qual_doc_ready', 'deal_map_org_chart', 'go_no_go'],
  stage2: ['tech_solution_mapping', 'collect_use_cases', 'align_oem', 'oem_account_manager', 'oem_contact_email', 'tqd_presentation_yn', 'tqd_presentation_upload', 'handoff_presales', 'cust_req_discovery', 'flp_yn', 'flp_upload', 'oem_presentation_yn', 'oem_presentation_upload', 'tech_success_doc', 'poc_use_case_doc', 'use_case_signoff', 'oem_approval'],
  stage3: ['poc_detailed_doc_yn', 'poc_detailed_doc_upload', 'tech_solution_final_yn', 'tech_solution_final_upload', 'boq_approval_yn', 'boq_approval_upload', 'handoff_tech', 'detailed_poc_cases_upload', 'integration_solution_yn', 'integrations_upload', 'poc_kickoff_date', 'poc_completion_date', 'poc_use_case_doc_final', 'solution_doc_upload', 'boq_version_yn', 'boq_version_number', 'boq_version_upload'],
  stage4: ['commercial_closure', 'technical_sow_closure', 'final_po_upload', 'cust_req_doc_review_upload', 'budgetary_quote_yn', 'budgetary_quote_upload', 'negotiated_quote_yn', 'negotiated_quote_upload', 'distributor_discount_yn', 'distributor_margin_percent', 'final_po_payment_terms_yn', 'distributor_approved_quote_upload', 'customer_po_yn', 'customer_po_upload', 'internal_finance_approval'],
  stage5: ['b2b_ordering', 'product_delivery_type', 'license_delivery_type', 'verify_margins_yn', 'cross_verify_boq_yn', 'payment_terms_negotiation', 'order_placement_date', 'weekly_delivery_updates', 'product_license_delivery_yn', 'delivery_confirmation_yn'],
  stage6: ['project_plan_tracker_yn', 'project_plan_tracker_upload', 'project_completion_cert_yn', 'project_completion_cert_upload', 'uat_signoff', 'project_plan_tech_align_yn', 'tech_align_engineer_name', 'milestones_tracking_meet', 'milestones_timeline', 'tech_implementation_uat_yn', 'tech_implementation_uat_upload', 'admin_training', 'handover_signoff_yn', 'handover_signoff_doc', 'uat_completion_doc_yn', 'project_signoff', 'closure_mail_yn'],
  stage7: ['invoice_submission_yn', 'invoice_submission_upload', 'payment_success', 'finance_confirmation', 'submit_project_doc_finance', 'project_signoff_approval', 'invoice_submission_followup', 'payment_confirmation_finance', 'thanks_mail_closure', 'recognition_internal_mail']
};

const getOpportunityStagePercentage = (opp, stageNum) => {
  const keys = STAGE_KEYS[`stage${stageNum}`];
  if (!keys || keys.length === 0) return 0;
  let completedCount = 0;
  keys.forEach(key => {
    const val = opp[`s${stageNum}_${key}`];
    if (val !== null && val !== undefined && val !== '' && val !== 'No') completedCount++;
  });
  return Math.round((completedCount / keys.length) * 100);
};

const EMPTY_FORM = {
  opportunity_id: '',
  activity_date: new Date().toISOString().split('T')[0],
  sales_engineer_id: '',
  technical_engineer_id: '',
  customer_person: '',
  notes: '',
  stage: '',
  activity: ''
};

export default function SalesDashboard() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('opportunities'); // 'opportunities' | 'activities' | 'archived'

  // Recent Opportunities filters
  const [customerFilter, setCustomerFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Archived Opportunities filters
  const [archivedCustomerFilter, setArchivedCustomerFilter] = useState('');
  const [archivedProductFilter, setArchivedProductFilter] = useState('');
  const [archivedStatusFilter, setArchivedStatusFilter] = useState('');

  // Modal / Editing state for opportunity fields
  const [showModal, setShowModal] = useState(false);
  const [editingOpp, setEditingOpp] = useState(null);
  const [activityContacts, setActivityContacts] = useState([]);
  const [form, setForm] = useState({
    notes: '',
    activity: '',
    ttl_sales_name: '',
    technical_owner: '',
    customer_contact_person: '',
    current_stage: ''
  });
  const [saving, setSaving] = useState(false);

  const userEmail = localStorage.getItem("userEmail");
  const isSuperAdminUser = isSuperAdmin(userEmail);

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const fetchOpportunities = async () => {
    try {
      const res = await fetch(`${API_URL}/api/sales`);
      const data = await res.json();
      setOpportunities(data);
    } catch (err) {
      console.error("Error fetching opportunities:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteOpportunity = async (oppId) => {
    if (!window.confirm("Are you sure you want to delete this opportunity? This action cannot be undone and will delete all stages data.")) return;
    try {
      const response = await fetch(`${API_URL}/api/sales/${oppId}`, { method: 'DELETE' });
      if (response.ok) {
        setOpportunities(opportunities.filter(opp => opp.id !== oppId));
        toast.success("Opportunity deleted successfully!");
      } else {
        const data = await response.json();
        toast.error(data.message || "Failed to delete opportunity");
      }
    } catch (error) {
      console.error("Error deleting opportunity:", error);
      toast.error("Error deleting opportunity");
    }
  };

  const safeOpportunities = Array.isArray(opportunities) ? opportunities : [];

  // Won/Lost/Hold opportunities move to the Archived tab and drop out of the
  // active Opportunities list and the Activities (next actions) list.
  const activeOpportunities = safeOpportunities.filter(o => !ARCHIVED_STATUSES.includes(o.stage_status));
  const archivedOpportunities = safeOpportunities.filter(o => ARCHIVED_STATUSES.includes(o.stage_status));

  const customerOptions = Array.from(new Set(activeOpportunities.map(o => o.customer_name).filter(Boolean))).sort();
  const productOptions = Array.from(new Set(activeOpportunities.map(o => o.product).filter(Boolean))).sort();
  const statusOptions = Array.from(new Set(activeOpportunities.map(o => o.stage_status).filter(Boolean))).sort();

  const filteredOpportunities = activeOpportunities.filter(opp =>
    (!customerFilter || opp.customer_name === customerFilter) &&
    (!productFilter || opp.product === productFilter) &&
    (!statusFilter || opp.stage_status === statusFilter)
  );

  const archivedCustomerOptions = Array.from(new Set(archivedOpportunities.map(o => o.customer_name).filter(Boolean))).sort();
  const archivedProductOptions = Array.from(new Set(archivedOpportunities.map(o => o.product).filter(Boolean))).sort();

  const filteredArchivedOpportunities = archivedOpportunities.filter(opp =>
    (!archivedCustomerFilter || opp.customer_name === archivedCustomerFilter) &&
    (!archivedProductFilter || opp.product === archivedProductFilter) &&
    (!archivedStatusFilter || opp.stage_status === archivedStatusFilter)
  );

  // Activities tab excludes archived opportunities entirely.
  const activityOpportunities = activeOpportunities;

  const stageData = Array.from({ length: 7 }, (_, i) => ({ name: `Stage ${i + 1}`, value: safeOpportunities.filter(o => o.current_stage === i + 1).length }));
  const productData = Object.entries(safeOpportunities.reduce((acc, curr) => { const p = curr.product || 'Unknown'; acc[p] = (acc[p] || 0) + 1; return acc; }, {})).map(([name, value]) => ({ name, value }));
  const oemData = Object.entries(safeOpportunities.reduce((acc, curr) => { const o = curr.oem || 'Unknown'; acc[o] = (acc[o] || 0) + 1; return acc; }, {})).map(([name, value]) => ({ name, value }));
  const chartTextColor = theme === 'dark' ? '#cbd5e1' : '#475569';
  const chartGridColor = theme === 'dark' ? '#334155' : '#e2e8f0';
  const tooltipStyle = theme === 'dark' ? { backgroundColor: '#053c57', borderColor: '#053c57', color: '#fff' } : {};

  return (
    <EngineerLayout>
      <div className="p-6 space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Sales Dashboard</h1>
          <button onClick={() => navigate('/sales/create')} className="bg-primary-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600">
            <Plus className="w-4 h-4" /> New Opportunity
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200 dark:border-servicenow-dark">
          {[
            { key: 'opportunities', label: 'Opportunities' },
            { key: 'activities', label: 'Activities' },
            { key: 'archived', label: 'Archived' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'opportunities' && (
        <>
        {/* Opportunities List */}
        <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-servicenow-dark flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Opportunities</h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                className="text-sm rounded-lg border border-gray-200 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-200 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-400"
              >
                <option value="">All Customers</option>
                {customerOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                className="text-sm rounded-lg border border-gray-200 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-200 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-400"
              >
                <option value="">All Products</option>
                {productOptions.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-sm rounded-lg border border-gray-200 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-200 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-400"
              >
                <option value="">All Statuses</option>
                {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              {(customerFilter || productFilter || statusFilter) && (
                <button
                  onClick={() => { setCustomerFilter(''); setProductFilter(''); setStatusFilter(''); }}
                  className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-servicenow-dark">
                <tr>
                  {['Opportunity','Customer','Product','Stages Overview','Status','Start Date','Last Updated','Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="dark:bg-servicenow-light divide-y divide-gray-200 dark:divide-slate-700">
                {filteredOpportunities.map((opp) => (
                  <tr key={opp.id} onClick={() => navigate(`/sales/${opp.id}`)} className="hover:bg-gray-50 dark:hover:bg-servicenow-dark cursor-pointer transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900 dark:text-white">{opp.opportunity_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-slate-300">{opp.customer_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-slate-300">{opp.product}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {[1,2,3,4,5,6,7].map((step) => {
                          const pct = getOpportunityStagePercentage(opp, step);
                          const isActive = opp.current_stage === step;
                          return (
                            <div key={step} onClick={(e) => { e.stopPropagation(); navigate(`/sales/${opp.id}?stage=${step}`); }} title={`Stage ${step}: ${pct}%`}
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[9px] cursor-pointer transition-all hover:scale-110 shadow-sm border ${isActive ? 'bg-primary-600 text-white border-primary-500 ring-2 ring-primary-300' : pct === 100 ? 'bg-green-500 text-white border-green-600' : pct > 0 ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 border-blue-200 dark:border-blue-800' : 'bg-gray-100 dark:bg-slate-700 text-gray-400 dark:text-gray-500 border-gray-200 dark:border-slate-600'}`}>
                              {pct}%
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        opp.stage_status === 'Won' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                        opp.stage_status === 'Lost' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                        opp.stage_status === 'Hold' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' :
                        opp.stage_status === 'Approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                        opp.stage_status === 'Completed' ? 'bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                      }`}>
                        {opp.stage_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500 dark:text-slate-400">
                      {opp.created_at ? new Date(opp.created_at).toLocaleDateString() : <span className="text-gray-450 italic text-xs">—</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500 dark:text-slate-400">
                      {opp.updated_at ? new Date(opp.updated_at).toLocaleDateString() : <span className="text-gray-450 italic text-xs">—</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-400 space-x-3">
                      <button onClick={(e) => { e.stopPropagation(); navigate(`/sales/${opp.id}`); }} className="text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-300">View</button>
                      {isSuperAdminUser && (
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteOpportunity(opp.id); }} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 font-medium">Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredOpportunities.length === 0 && (
                  <tr>
                    <td colSpan="8" className="px-6 py-8 text-center text-gray-500 dark:text-slate-400">
                      {safeOpportunities.length === 0 ? "No opportunities found. Create one to get started." : "No opportunities match the selected filters."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Analytics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light p-4 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark col-span-1 md:col-span-2 lg:col-span-1">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-800 dark:text-white"><BarChart2 className="w-5 h-5 text-primary-500" /> Opportunity Stages</h3>
            <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={stageData}><CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} /><XAxis dataKey="name" fontSize={12} stroke={chartTextColor} /><YAxis stroke={chartTextColor} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: theme === 'dark' ? '#021e2e' : '#f8fafc' }} /><Bar dataKey="value" fill="#6366f1" /></BarChart></ResponsiveContainer></div>
          </div>
          <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light p-4 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-800 dark:text-white"><PieChartIcon className="w-5 h-5 text-green-500" /> By Product</h3>
            <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={productData} cx="50%" cy="50%" outerRadius={80} fill="#8884d8" dataKey="value" label>{productData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip contentStyle={tooltipStyle} /><Legend formatter={(v) => <span style={{ color: chartTextColor }}>{v}</span>} /></PieChart></ResponsiveContainer></div>
          </div>
          <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light p-4 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-800 dark:text-white"><TrendingUp className="w-5 h-5 text-orange-500" /> By OEM</h3>
            <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={oemData} cx="50%" cy="50%" outerRadius={80} fill="#8884d8" dataKey="value" label>{oemData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip contentStyle={tooltipStyle} /><Legend formatter={(v) => <span style={{ color: chartTextColor }}>{v}</span>} /></PieChart></ResponsiveContainer></div>
          </div>
        </div>
        </>
        )}

        {activeTab === 'activities' && (
        <>
        {/* Next Actions Table */}
        <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-servicenow-dark">
            <h3 className="text-lg font-semibold text-gray-950 dark:text-white">Customer Next Actions &amp; Dependencies</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-servicenow-dark">
                <tr>
                  {['Customer','Opportunity','Next Action','Dependency','Due Date'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-gray-500 dark:text-slate-450 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="dark:bg-servicenow-light divide-y divide-gray-200 dark:divide-slate-700">
                {activityOpportunities.map((opp) => (
                  <tr key={opp.id} onClick={() => navigate(`/sales/${opp.id}`)} className="hover:bg-gray-50 dark:hover:bg-servicenow-dark cursor-pointer transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap font-bold text-gray-900 dark:text-white">{opp.customer_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-slate-200">{opp.opportunity_name}</td>
                    <td className="px-6 py-4 text-sm">
                      {opp.next_item ? <span className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/20 dark:text-indigo-400 px-2.5 py-1 rounded-md font-bold text-xs">{opp.next_item}</span> : <span className="text-gray-400 italic text-xs">No next action defined</span>}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {opp.dependency ? <span className="bg-amber-50 text-amber-755 dark:bg-amber-950/20 dark:text-amber-400 px-2.5 py-1 rounded-md font-bold text-xs">{opp.dependency}</span> : <span className="text-gray-450 italic text-xs">—</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500 dark:text-slate-400">
                      {opp.due_date ? new Date(opp.due_date).toLocaleDateString() : <span className="text-gray-450 italic text-xs">—</span>}
                    </td>
                  </tr>
                ))}
                {activityOpportunities.length === 0 && <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500 dark:text-slate-400">No customer opportunities found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        </>
        )}

        {activeTab === 'archived' && (
        <>
        {/* Archived Opportunities List */}
        <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-servicenow-dark flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Archived Opportunities</h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={archivedCustomerFilter}
                onChange={(e) => setArchivedCustomerFilter(e.target.value)}
                className="text-sm rounded-lg border border-gray-200 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-200 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-400"
              >
                <option value="">All Customers</option>
                {archivedCustomerOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={archivedProductFilter}
                onChange={(e) => setArchivedProductFilter(e.target.value)}
                className="text-sm rounded-lg border border-gray-200 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-200 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-400"
              >
                <option value="">All Products</option>
                {archivedProductOptions.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <select
                value={archivedStatusFilter}
                onChange={(e) => setArchivedStatusFilter(e.target.value)}
                className="text-sm rounded-lg border border-gray-200 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark text-gray-700 dark:text-slate-200 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-400"
              >
                <option value="">All Statuses</option>
                {ARCHIVED_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              {(archivedCustomerFilter || archivedProductFilter || archivedStatusFilter) && (
                <button
                  onClick={() => { setArchivedCustomerFilter(''); setArchivedProductFilter(''); setArchivedStatusFilter(''); }}
                  className="text-sm text-primary-600 dark:text-primary-400 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-servicenow-dark">
                <tr>
                  {['Opportunity','Customer','Product','Status','Start Date','Last Updated','Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="dark:bg-servicenow-light divide-y divide-gray-200 dark:divide-slate-700">
                {filteredArchivedOpportunities.map((opp) => (
                  <tr key={opp.id} onClick={() => navigate(`/sales/${opp.id}`)} className="hover:bg-gray-50 dark:hover:bg-servicenow-dark cursor-pointer transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900 dark:text-white">{opp.opportunity_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-slate-300">{opp.customer_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-slate-300">{opp.product}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        opp.stage_status === 'Won' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                        opp.stage_status === 'Lost' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                        opp.stage_status === 'Hold' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                      }`}>
                        {opp.stage_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500 dark:text-slate-400">
                      {opp.created_at ? new Date(opp.created_at).toLocaleDateString() : <span className="text-gray-450 italic text-xs">—</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-500 dark:text-slate-400">
                      {opp.updated_at ? new Date(opp.updated_at).toLocaleDateString() : <span className="text-gray-450 italic text-xs">—</span>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-400 space-x-3">
                      <button onClick={(e) => { e.stopPropagation(); navigate(`/sales/${opp.id}`); }} className="text-primary-600 hover:text-primary-900 dark:text-primary-400 dark:hover:text-primary-300">View</button>
                      {isSuperAdminUser && (
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteOpportunity(opp.id); }} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 font-medium">Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredArchivedOpportunities.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-6 py-8 text-center text-gray-500 dark:text-slate-400">
                      {archivedOpportunities.length === 0 ? "No archived opportunities yet." : "No archived opportunities match the selected filters."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        </>
        )}
      </div>
    </EngineerLayout>
  );
}
