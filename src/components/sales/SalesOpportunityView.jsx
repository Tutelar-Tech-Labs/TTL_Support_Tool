
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from 'react-hot-toast';
import EngineerLayout from "../common/EngineerLayout";
import { Save, Upload, CheckCircle, AlertCircle, Lock, ChevronRight, Calendar, FileText, Clock, ArrowLeft, ClipboardList, Plus, Edit2, Trash2, X, Trophy, XCircle, Pause } from "lucide-react";
import { isSuperAdmin } from "../../utils/superAdmin";

const STAGE_KEYS = {
  stage1: [
    'decision_maker_name', 'influencer_name', 'purchase_procurement',
    'mapped_product', 'problem_statement', 'meeting_date_dm',
    'dm_name_meeting', 'rant_date',
    'bant_budget', 'bant_authority', 'bant_need', 'bant_timeline',
    'qual_doc_upload', 'tech_qual_doc_ready', 'deal_map_org_chart', 'go_no_go'
  ],
  stage2: [
    'tech_solution_mapping', 'collect_use_cases', 'align_oem',
    'oem_account_manager', 'oem_contact_email', 'tqd_presentation_yn',
    'tqd_presentation_upload', 'handoff_presales', 'cust_req_discovery',
    'flp_yn', 'flp_upload', 'oem_presentation_yn',
    'oem_presentation_upload', 'tech_success_doc', 'poc_use_case_doc',
    'use_case_signoff', 'oem_approval'
  ],
  stage3: [
    'poc_detailed_doc_yn', 'poc_detailed_doc_upload', 'tech_solution_final_yn',
    'tech_solution_final_upload', 'boq_approval_yn', 'boq_approval_upload',
    'handoff_tech', 'detailed_poc_cases_upload', 'integration_solution_yn',
    'integrations_upload', 'poc_kickoff_date', 'poc_completion_date',
    'poc_use_case_doc_final', 'solution_doc_upload', 'boq_version_yn',
    'boq_version_number', 'boq_version_upload'
  ],
  stage4: [
    'commercial_closure', 'technical_sow_closure', 'final_po_upload',
    'cust_req_doc_review_upload', 'budgetary_quote_yn', 'budgetary_quote_upload',
    'negotiated_quote_yn', 'negotiated_quote_upload', 'distributor_discount_yn',
    'distributor_margin_percent', 'final_po_payment_terms_yn',
    'distributor_approved_quote_upload', 'customer_po_yn', 'customer_po_upload',
    'internal_finance_approval'
  ],
  stage5: [
    'b2b_ordering', 'product_delivery_type', 'license_delivery_type',
    'verify_margins_yn', 'cross_verify_boq_yn', 'payment_terms_negotiation',
    'order_placement_date', 'weekly_delivery_updates', 'product_license_delivery_yn',
    'delivery_confirmation_yn'
  ],
  stage6: [
    'project_plan_tracker_yn', 'project_plan_tracker_upload',
    'project_completion_cert_yn', 'project_completion_cert_upload',
    'uat_signoff', 'project_plan_tech_align_yn', 'tech_align_engineer_name',
    'milestones_tracking_meet', 'milestones_timeline', 'tech_implementation_uat_yn',
    'tech_implementation_uat_upload', 'admin_training', 'handover_signoff_yn',
    'handover_signoff_doc', 'uat_completion_doc_yn', 'project_signoff',
    'closure_mail_yn'
  ],
  stage7: [
    'invoice_submission_yn', 'invoice_submission_upload', 'payment_success',
    'finance_confirmation', 'submit_project_doc_finance', 'project_signoff_approval',
    'invoice_submission_followup', 'payment_confirmation_finance',
    'thanks_mail_closure', 'recognition_internal_mail'
  ]
};

export default function SalesOpportunityView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;
  
  // Dynamic API URL handling for local network access
  const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;

  const [loading, setLoading] = useState(false);
  const [activeStage, setActiveStage] = useState(() => {
    const stageParam = new URLSearchParams(window.location.search).get('stage');
    return stageParam ? parseInt(stageParam) : 1;
  });
  const [maxStage, setMaxStage] = useState(7); // All stages unlocked by default
  const [approvalStatus, setApprovalStatus] = useState(null); // 'Pending', 'Approved', 'Rejected', null
  const [customers, setCustomers] = useState([]);
  const [users, setUsers] = useState([]);

  const userEmail = localStorage.getItem("userEmail");
  const isSuperAdminUser = isSuperAdmin(userEmail);

  // Main Tab State
  const [activeMainTab, setActiveMainTab] = useState('details'); // 'details' | 'activity-log'

  // Next Steps remarks panel toggles (keyed by next_actions index)
  const [openRemarksIndex, setOpenRemarksIndex] = useState({});
  // When true, the stage details panel shows the Next Steps list instead of a stage's fields
  const [showNextSteps, setShowNextSteps] = useState(false);

  // Activity Log State
  const [logScope, setLogScope] = useState('this'); // 'this' | 'all'
  const [allOpportunities, setAllOpportunities] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [activityContacts, setActivityContacts] = useState([]);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [editingLog, setEditingLog] = useState(null);
  const [logForm, setLogForm] = useState({
    activity_date: new Date().toISOString().split('T')[0],
    sales_engineer_id: '',
    technical_engineer_id: '',
    customer_person: '',
    stage: 1,
    activity: 'Technical',
    notes: ''
  });
  const [savingLog, setSavingLog] = useState(false);
  
  // Header State
  const [header, setHeader] = useState({
    opportunity_name: '', customer_name: '', customer_address: '',
    customer_contact_person: '', customer_email: '',
    ttl_sales_name: '', ttl_contact_number: '', ttl_email: '',
    technical_owner: '', product: '', oem: '', oem_contact: '', oem_details: '',
    distributor_name: '', distributor_contact: '', distributor_email: '', distributor_contact_person: '',
    next_item: '', dependency: '', due_date: '',
    next_actions: [{ next_item: '', dependency: '', due_date: '', remarks: '', completed: false }],
    hold_due_date: '', hold_remarks: '',
    lost_remarks: '', won_remarks: ''
  });

  // Stage Data State (JSON structure)
  const [stageData, setStageData] = useState({
    stage1: {
      decision_maker_name: '', influencer_name: '', purchase_procurement: '',
      mapped_product: '', problem_statement: '',
      meeting_date_dm: '', dm_name_meeting: '', rant_date: '',
      bant_budget: '', bant_authority: '', bant_need: '', bant_timeline: '',
      qual_doc_upload: '', tech_qual_doc_ready: 'No', deal_map_org_chart: '',
      go_no_go: 'No'
    },
    stage2: {
      tech_solution_mapping: 'No', collect_use_cases: 'No',
      align_oem: '', oem_account_manager: '', oem_contact_email: '',
      tqd_presentation_yn: 'No', tqd_presentation_upload: '',
      handoff_presales: 'No',
      cust_req_discovery: '', 
      flp_yn: 'No', flp_upload: '', 
      oem_presentation_yn: 'No', oem_presentation_upload: '',
      tech_success_doc: 'No', poc_use_case_doc: '', use_case_signoff: 'No',
      oem_approval: 'No'
    },
    stage3: {
      poc_detailed_doc_yn: 'No', poc_detailed_doc_upload: '',
      tech_solution_final_yn: 'No', tech_solution_final_upload: '',
      boq_approval_yn: 'No', boq_approval_upload: '',
      handoff_tech: 'No', detailed_poc_cases_upload: '', 
      integration_solution_yn: 'No', integrations_upload: '',
      poc_kickoff_date: '', poc_completion_date: '',
      poc_use_case_doc_final: '', solution_doc_upload: '', 
      boq_version_yn: 'No', boq_version_number: '', boq_version_upload: ''
    },
    stage4: {
      commercial_closure: 'No', technical_sow_closure: 'No',
      final_po_upload: '', cust_req_doc_review_upload: '',
      budgetary_quote_yn: 'No', budgetary_quote_upload: '',
      negotiated_quote_yn: 'No', negotiated_quote_upload: '',
      distributor_discount_yn: 'No', distributor_margin_percent: '',
      final_po_payment_terms_yn: 'No', distributor_approved_quote_upload: '',
      customer_po_yn: 'No', customer_po_upload: '', internal_finance_approval: 'No'
    },
    stage5: {
      b2b_ordering: 'No', product_delivery_type: 'No',
      license_delivery_type: '', verify_margins_yn: 'No',
      cross_verify_boq_yn: 'No', payment_terms_negotiation: 'No',
      order_placement_date: '', weekly_delivery_updates: '',
      product_license_delivery_yn: 'No', delivery_confirmation_yn: 'No'
    },
    stage6: {
      project_plan_tracker_yn: 'No', project_plan_tracker_upload: '',
      project_completion_cert_yn: 'No', project_completion_cert_upload: '',
      uat_signoff: 'No', 
      project_plan_tech_align_yn: 'No', tech_align_engineer_name: '',
      milestones_tracking_meet: '', milestones_timeline: '',
      tech_implementation_uat_yn: 'No', tech_implementation_uat_upload: '', 
      admin_training: 'No',
      handover_signoff_yn: 'No', handover_signoff_doc: '', 
      uat_completion_doc_yn: 'No',
      project_signoff: 'No', closure_mail_yn: 'No'
    },
    stage7: {
      invoice_submission_yn: 'No', invoice_submission_upload: '', 
      payment_success: 'No',
      finance_confirmation: 'No', submit_project_doc_finance: 'No',
      project_signoff_approval: 'No', invoice_submission_followup: '',
      payment_confirmation_finance: 'No', thanks_mail_closure: 'No',
      recognition_internal_mail: 'No'
    }
  });

  const [stageStatus, setStageStatus] = useState('In Progress');

  const [showHoldModal, setShowHoldModal] = useState(false);
  const [showLostModal, setShowLostModal] = useState(false);
  const [holdForm, setHoldForm] = useState({ hold_due_date: '', hold_remarks: '' });
  const [lostForm, setLostForm] = useState({ lost_remarks: '' });
  const [savingStatusAction, setSavingStatusAction] = useState(false);

  const getStagePercentage = (stageNum) => {
    const stageKey = `stage${stageNum}`;
    const keys = STAGE_KEYS[stageKey];
    if (!keys || keys.length === 0) return 0;
    
    const data = stageData[stageKey];
    if (!data) return 0;
    
    let completedCount = 0;
    keys.forEach(key => {
      const val = data[key];
      if (val !== null && val !== undefined && val !== '' && val !== 'No') {
        completedCount++;
      }
    });
    return Math.round((completedCount / keys.length) * 100);
  };

  const BANT_FIELDS = ['bant_budget', 'bant_authority', 'bant_need', 'bant_timeline'];
  const getBantTag = () => {
    const filledCount = BANT_FIELDS.filter((key) => (stageData.stage1[key] || '').trim() !== '').length;
    if (filledCount >= 4) return { label: `BANT: ${filledCount}/4`, className: 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300' };
    if (filledCount >= 2) return { label: `BANT: ${filledCount}/4`, className: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300' };
    return { label: `BANT: ${filledCount}/4`, className: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300' };
  };



  useEffect(() => {
    const fetchCustomersAndUsers = async () => {
      try {
        const token = localStorage.getItem("token");
        
        // Fetch Customers
        const resCust = await fetch(`${API_URL}/api/customers`, {
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        const dataCust = await resCust.json();
        setCustomers(dataCust || []);

        // Fetch Users (Employees)
        const resUsers = await fetch(`${API_URL}/api/auth/users`, {
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        const dataUsers = await resUsers.json();
        setUsers(dataUsers || []);
      } catch (err) {
        console.error("Error fetching data for sales view:", err);
      }
    };
    fetchCustomersAndUsers();
  }, []);

  const fetchActivityLogs = async () => {
    try {
      const token = localStorage.getItem("token");
      if (isEditMode) {
        const res = await fetch(`${API_URL}/api/sales/${id}/activity-log`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setActivityLogs(data.logs || []);
          setActivityContacts(data.contacts || []);
        }
      }

      const resAll = await fetch(`${API_URL}/api/sales`);
      if (resAll.ok) {
        const dataAll = await resAll.json();
        setAllOpportunities(Array.isArray(dataAll) ? dataAll : []);
      }
    } catch (err) {
      console.error("Error fetching activity logs:", err);
    }
  };

  useEffect(() => {
    if (isEditMode && id) {
      fetchOpportunity();
    }
    fetchActivityLogs();
  }, [id]); // eslint-disable-line

  const getDisplayLogs = () => {
    if (logScope === 'all') {
      return allOpportunities.map(opp => ({
        id: `opp_${opp.id}`,
        opportunity_id: opp.id,
        activity_date: opp.created_at || new Date().toISOString().split('T')[0],
        opportunity_name: opp.opportunity_name,
        customer_name: opp.customer_name,
        sales_engineer_name: opp.ttl_sales_name || '—',
        technical_engineer_name: opp.technical_owner || '—',
        customer_person: opp.customer_contact_person || '—',
        stage: opp.current_stage || 1,
        activity: opp.activity || 'Technical',
        notes: opp.notes || '—',
        isOpportunitySummary: true,
        oppRaw: opp
      }));
    }

    const primaryLog = {
      id: 'primary',
      opportunity_id: id,
      activity_date: header.created_at || new Date().toISOString().split('T')[0],
      opportunity_name: header.opportunity_name,
      customer_name: header.customer_name,
      sales_engineer_name: header.ttl_sales_name || '—',
      technical_engineer_name: header.technical_owner || '—',
      customer_person: header.customer_contact_person || '—',
      stage: activeStage || header.current_stage || 1,
      activity: header.activity || 'Technical',
      notes: header.notes || '—',
      isPrimary: true
    };

    if (!activityLogs || activityLogs.length === 0) {
      return [primaryLog];
    }

    return [primaryLog, ...activityLogs];
  };

  const displayLogs = getDisplayLogs();

  const openAddLogModal = () => {
    const salesUser = users.find(u => u.name === header.ttl_sales_name);
    const techUser = users.find(u => u.name === header.technical_owner);
    setEditingLog(null);
    setLogForm({
      activity_date: new Date().toISOString().split('T')[0],
      sales_engineer_id: salesUser ? salesUser.id : '',
      technical_engineer_id: techUser ? techUser.id : '',
      customer_person: header.customer_contact_person || '',
      stage: activeStage || 1,
      activity: 'Technical',
      notes: ''
    });
    setShowActivityModal(true);
  };

  const openEditLogModal = (log) => {
    setEditingLog(log);

    const salesName = log.sales_engineer_name || header.ttl_sales_name;
    const techName = log.technical_engineer_name || header.technical_owner;
    const salesUser = users.find(u => u.name === salesName);
    const techUser = users.find(u => u.name === techName);

    setLogForm({
      activity_date: log.activity_date ? log.activity_date.split('T')[0] : new Date().toISOString().split('T')[0],
      sales_engineer_id: log.sales_engineer_id || (salesUser ? salesUser.id : ''),
      technical_engineer_id: log.technical_engineer_id || (techUser ? techUser.id : ''),
      customer_person: log.customer_person && log.customer_person !== '—' ? log.customer_person : '',
      stage: log.stage || activeStage || 1,
      activity: log.activity && log.activity !== '—' ? log.activity : 'Technical',
      notes: log.notes && log.notes !== '—' ? log.notes : ''
    });
    setShowActivityModal(true);
  };

  const handleSaveActivityLog = async (e) => {
    e.preventDefault();
    setSavingLog(true);
    try {
      const token = localStorage.getItem("token");
      
      if (editingLog && editingLog.isPrimary) {
        const salesUser = users.find(u => String(u.id) === String(logForm.sales_engineer_id));
        const techUser = users.find(u => String(u.id) === String(logForm.technical_engineer_id));

        const payload = {
          ...header,
          ttl_sales_name: salesUser ? salesUser.name : header.ttl_sales_name,
          technical_owner: techUser ? techUser.name : header.technical_owner,
          customer_contact_person: logForm.customer_person,
          current_stage: logForm.stage,
          activity: logForm.activity,
          notes: logForm.notes,
          stage_data: stageData,
          created_by: localStorage.getItem("userId")
        };

        const res = await fetch(`${API_URL}/api/sales/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          toast.success("Activity log entry updated!");
          setShowActivityModal(false);
          fetchOpportunity();
          fetchActivityLogs();
        } else {
          const data = await res.json();
          toast.error(data.message || "Failed to update activity log");
        }
      } else if (editingLog && editingLog.isOpportunitySummary) {
        const salesUser = users.find(u => String(u.id) === String(logForm.sales_engineer_id));
        const techUser = users.find(u => String(u.id) === String(logForm.technical_engineer_id));

        const payload = {
          ...editingLog.oppRaw,
          ttl_sales_name: salesUser ? salesUser.name : editingLog.oppRaw.ttl_sales_name,
          technical_owner: techUser ? techUser.name : editingLog.oppRaw.technical_owner,
          customer_contact_person: logForm.customer_person,
          current_stage: logForm.stage,
          activity: logForm.activity,
          notes: logForm.notes
        };

        const res = await fetch(`${API_URL}/api/sales/${editingLog.opportunity_id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          toast.success("Opportunity activity log updated!");
          setShowActivityModal(false);
          fetchActivityLogs();
        } else {
          const data = await res.json();
          toast.error(data.message || "Failed to update opportunity log");
        }
      } else {
        const oppTargetId = (editingLog && editingLog.opportunity_id) || id;
        if (!oppTargetId) {
          toast.error("Please save the opportunity first.");
          return;
        }
        const url = editingLog && editingLog.id && editingLog.id !== 'primary'
          ? `${API_URL}/api/sales/${oppTargetId}/activity-log/${editingLog.id}`
          : `${API_URL}/api/sales/${oppTargetId}/activity-log`;
        const method = (editingLog && editingLog.id && editingLog.id !== 'primary') ? 'PUT' : 'POST';

        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(logForm)
        });

        if (res.ok) {
          toast.success(editingLog ? "Activity log entry updated!" : "Activity log entry added!");
          setShowActivityModal(false);
          fetchActivityLogs();
        } else {
          const data = await res.json();
          toast.error(data.message || "Failed to save activity log");
        }
      }
    } catch (err) {
      console.error("Error saving activity log:", err);
      toast.error("Error saving activity log");
    } finally {
      setSavingLog(false);
    }
  };

  const handleDeleteActivityLog = async (logId) => {
    if (!window.confirm("Are you sure you want to delete this activity log entry?")) return;
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/sales/${id}/activity-log/${logId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success("Activity log entry deleted!");
        fetchActivityLogs();
      } else {
        toast.error("Failed to delete activity log entry");
      }
    } catch (err) {
      console.error("Error deleting activity log:", err);
      toast.error("Error deleting activity log");
    }
  };

  // Polling for Approval Status
  useEffect(() => {
    let interval;
    if (approvalStatus === 'Pending' && id) {
      interval = setInterval(async () => {
        try {
           const res = await fetch(`${API_URL}/api/sales-approvals/status/${id}`);
           const data = await res.json();
           
           if (data.status && data.status !== 'Pending') {
              setApprovalStatus(data.status);
              if (data.status === 'Approved') {
                 toast.success("Sales Approval Granted!");
                 setStageData(prev => ({
                    ...prev,
                    stage1: { ...prev.stage1, go_no_go: 'Yes' }
                 }));
              } else if (data.status === 'Rejected') {
                 toast.error("Sales Approval Rejected");
              }
           }
        } catch (e) {
           console.error("Polling error", e);
        }
      }, 3000); // Check every 3 seconds
    }
    return () => clearInterval(interval);
  }, [approvalStatus, id]);

  const fetchOpportunity = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/sales/${id}`);
      const data = await res.json();
      
      // Helper to get LOCAL date as YYYY-MM-DD (not UTC!)
      const getLocalDateStr = (d = new Date()) => {
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
      };

      const parseDate = (val) => {
        if (!val) return null;
        const s = typeof val === 'string' && val.includes('T') ? val.split('T')[0] : String(val).split('T')[0];
        return s;
      };

      const fetchedHoldDueDate = parseDate(data.hold_due_date);
      const currentStatus = data.stage_status;
      const todayLocal = getLocalDateStr();

      // Backend already runs auto-reactivation in getOpportunityById using CURDATE().
      // We only do an additional safety check here using LOCAL date.
      // If backend already reactivated, data.stage_status will already be 'In Progress'.
      let resolvedStatus = currentStatus;
      let needClientSideReactivation = false;

      if (currentStatus === 'Hold' && fetchedHoldDueDate && fetchedHoldDueDate < todayLocal) {
        resolvedStatus = 'In Progress';
        needClientSideReactivation = true;
      }

      if (needClientSideReactivation) {
        try {
          const token = localStorage.getItem("token");
          await fetch(`${API_URL}/api/sales/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ stage_status: 'In Progress' })
          });
          toast.success("Hold period ended. Opportunity reactivated to In Progress!");
        } catch (e) {
          console.error("Error auto-reactivating hold opportunity:", e);
        }
      }

      setHeader({
        opportunity_name: data.opportunity_name || '',
        customer_name: data.customer_name || '',
        customer_address: data.customer_address || '',
        customer_contact_person: data.customer_contact_person || '',
        customer_email: data.customer_email || '',
        ttl_sales_name: data.ttl_sales_name || '',
        ttl_contact_number: data.ttl_contact_number || '',
        ttl_email: data.ttl_email || '',
        technical_owner: data.technical_owner || '',
        product: data.product || '',
        oem: data.oem || '',
        oem_contact: data.oem_contact || '',
        oem_details: data.oem_details || '',
        distributor_name: data.distributor_name || '',
        distributor_contact: data.distributor_contact || '',
        distributor_email: data.distributor_email || '',
        distributor_contact_person: data.distributor_contact_person || '',
        next_item: data.next_item || '',
        dependency: data.dependency || '',
        due_date: parseDate(data.due_date) || '',
        next_actions: data.next_actions && data.next_actions.length > 0
          ? data.next_actions.map(act => ({
              id: act.id || null,
              next_item: act.next_item || '',
              dependency: act.dependency || '',
              due_date: parseDate(act.due_date) || '',
              remarks: act.remarks || '',
              completed: !!act.completed
            }))
          : [{ next_item: '', dependency: '', due_date: '', remarks: '', completed: false }],
        hold_due_date: fetchedHoldDueDate || '',
        hold_remarks: data.hold_remarks || '',
        lost_remarks: data.lost_remarks || '',
        won_remarks: data.won_remarks || ''
      });

      // Populate Stages safely to avoid null/undefined
      if (data.stage_data) {
        setStageData(prev => {
           const newData = { ...prev };
           Object.keys(prev).forEach(stageKey => {
              if (data.stage_data[stageKey]) {
                 newData[stageKey] = { ...prev[stageKey], ...data.stage_data[stageKey] };
                 // Ensure no nulls in fields
                 Object.keys(newData[stageKey]).forEach(field => {
                    if (newData[stageKey][field] === null || newData[stageKey][field] === undefined) {
                       newData[stageKey][field] = '';
                    }
                 });
              }
           });
           return newData;
        });
      }
      
      const stageParam = new URLSearchParams(window.location.search).get('stage');
      setActiveStage(stageParam ? parseInt(stageParam) : (data.current_stage || 1));
      setMaxStage(7); // Always keep all stages unlocked
      setStageStatus(resolvedStatus);

      // Fetch Approval Status
      try {
        const appRes = await fetch(`${API_URL}/api/sales-approvals/status/${id}`);
        const appData = await appRes.json();
        setApprovalStatus(appData.status);
        
        // If approved from backend, ensure frontend is synced
        if (appData.status === 'Approved') {
           setStageData(prev => ({
              ...prev,
              stage1: { ...prev.stage1, go_no_go: 'Yes' }
           }));
        }
      } catch(err) {
        console.error("Failed to fetch approval status", err);
      }

    } catch (error) {
      console.error("Error fetching opportunity:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleHeaderChange = (e) => {
    const { name, value } = e.target;
    setHeader(prev => ({ ...prev, [name]: value }));
  };

  const handleAddNextAction = () => {
    setHeader(prev => ({
      ...prev,
      next_actions: [...(prev.next_actions || []), { next_item: '', dependency: '', due_date: '', remarks: '', completed: false }]
    }));
  };

  const handleRemoveNextAction = async (index) => {
    const currentActions = header.next_actions || [];
    const updatedActions = [...currentActions];
    updatedActions.splice(index, 1);
    setHeader(prev => ({ ...prev, next_actions: updatedActions }));

    if (!id) return; // Unsaved opportunity - nothing to persist yet

    try {
      const token = localStorage.getItem("token");
      const payload = {
        ...header,
        next_actions: updatedActions,
        stage_data: stageData,
        created_by: localStorage.getItem("userId")
      };
      const res = await fetch(`${API_URL}/api/sales/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success("Next action removed");
        fetchOpportunity();
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to remove next action");
        setHeader(prev => ({ ...prev, next_actions: currentActions }));
      }
    } catch (err) {
      console.error("Error removing next action:", err);
      toast.error("Error removing next action");
      setHeader(prev => ({ ...prev, next_actions: currentActions }));
    }
  };

  const handleNextActionChange = (index, field, value) => {
    setHeader(prev => {
      const actions = [...(prev.next_actions || [])];
      actions[index] = { ...actions[index], [field]: value };
      return { ...prev, next_actions: actions };
    });
  };

  const handleToggleActionComplete = async (index) => {
    const currentActions = header.next_actions || [];
    const target = currentActions[index];
    if (!target) return;

    const updatedActions = currentActions.map((act, i) => i === index ? { ...act, completed: !act.completed } : act);
    setHeader(prev => ({ ...prev, next_actions: updatedActions }));

    if (!id) return; // Unsaved opportunity - nothing to persist yet

    try {
      const token = localStorage.getItem("token");
      const payload = {
        ...header,
        next_actions: updatedActions,
        stage_data: stageData,
        created_by: localStorage.getItem("userId")
      };
      const res = await fetch(`${API_URL}/api/sales/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success(updatedActions[index].completed ? "Next action marked complete" : "Next action reopened");
        fetchOpportunity();
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to update next action");
        setHeader(prev => ({ ...prev, next_actions: currentActions }));
      }
    } catch (err) {
      console.error("Error toggling next action completion:", err);
      toast.error("Error updating next action");
      setHeader(prev => ({ ...prev, next_actions: currentActions }));
    }
  };

  const handleStageDataChange = (stage, field, value) => {
    setStageData(prev => ({
      ...prev,
      [`stage${stage}`]: {
        ...prev[`stage${stage}`],
        [field]: value
      }
    }));
  };

  const [uploadingFields, setUploadingFields] = useState({});
  const [recentUploads, setRecentUploads] = useState({});

  const handleFileUpload = async (e, stage, docType) => {
    const file = e.target.files[0];
    if (!file) return;

    // Set loading state for this specific field
    setUploadingFields(prev => ({ ...prev, [`stage${stage}_${docType}`]: true }));

    const formData = new FormData();
    formData.append('file', file);
    
    // Construct custom name rule: TTL-customername-product-date-SUFFIX
    const dateStr = new Date().toISOString().split('T')[0];
    const cleanCustomer = (header.customer_name || 'CUST').replace(/[^a-zA-Z0-9]/g, '');
    const cleanProduct = (header.product || 'PROD').replace(/[^a-zA-Z0-9]/g, '');
    const customName = `TTL-${cleanCustomer}-${cleanProduct}-${dateStr}-${docType}`;
    
    formData.append('docType', docType);
    formData.append('customName', customName);

    try {
      const url = isEditMode 
        ? `${API_URL}/api/sales/${id}/upload`
        : null; 
      
      if (!url) {
        toast.error("Please save the opportunity first before uploading files.");
        setUploadingFields(prev => {
          const newState = { ...prev };
          delete newState[`stage${stage}_${docType}`];
          return newState;
        });
        return;
      }

      const res = await fetch(url, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      
      if (data.fileName) {
        // Store the URL in the data (for DB), but show filename in UI
        handleStageDataChange(stage, docType, data.filePath); 
        setRecentUploads(prev => ({ ...prev, [`stage${stage}_${docType}`]: data.fileName }));
        toast.success(`File uploaded: ${data.fileName}`);
      }
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error("Upload failed");
    } finally {
      // Clear loading state
      setUploadingFields(prev => {
        const newState = { ...prev };
        delete newState[`stage${stage}_${docType}`];
        return newState;
      });
    }
  };

  const handleRequestApproval = async () => {
    if (!id) {
       toast.error("Please save the opportunity first.");
       return;
    }
    
    try {
       const res = await fetch(`${API_URL}/api/sales-approvals/request`, {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ 
           opportunityId: id,
           requesterId: localStorage.getItem("userId")
         })
       });
       const data = await res.json();
       
       if (res.ok) {
         toast.success("Approval requested!");
         setApprovalStatus('Pending');
       } else {
         toast.error(data.message);
       }
    } catch(err) {
       console.error("Request approval failed:", err);
       toast.error("Failed to request approval");
    }
  };

  const canAdvance = () => {
    return true; // No longer restricted by approval or mandatory fields
  };

  const saveOpportunity = async (payload, isNextStage = false) => {
    const url = isEditMode 
      ? `${API_URL}/api/sales/${id}` 
      : `${API_URL}/api/sales`;
    const method = isEditMode ? 'PUT' : 'POST';

    // Explicit status/hold/lost/won field protection: never override if already preserved in payload
    const safePayload = { ...payload };

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(safePayload)
      });
      const data = await res.json();
      
      if (res.ok) {
        if (isNextStage) {
          toast.success("Stage Completed! Moving to next...");
          const next = activeStage + 1;
          setActiveStage(next);
          setMaxStage(Math.max(maxStage, next));
          if (safePayload.stage_status === 'Won' || safePayload.stage_status === 'Lost') {
            setStageStatus(safePayload.stage_status);
          } else {
            setStageStatus(safePayload.stage_status || 'In Progress');
          }
        } else {
          toast.success("Progress saved! (Draft)");
          if (safePayload.stage_status) {
            setStageStatus(safePayload.stage_status);
          }
        }

        // For existing opportunities, refetch from DB to ensure all dates/statuses match server state
        if (isEditMode) {
          await fetchOpportunity();
        } else if (data.opportunityId) {
          navigate(`/sales/${data.opportunityId}`);
        }
      } else {
        toast.error("Error saving: " + data.message);
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Network error while saving");
    }
  };

  const handleDeleteOpportunity = async () => {
    if (!window.confirm("Are you sure you want to delete this opportunity? This action cannot be undone and will delete all stages data.")) {
      return;
    }
    
    try {
      const response = await fetch(`${API_URL}/api/sales/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        toast.success("Opportunity deleted successfully!");
        navigate('/sales/dashboard');
      } else {
        const data = await response.json();
        toast.error(data.message || "Failed to delete opportunity");
      }
    } catch (error) {
      console.error("Error deleting opportunity:", error);
      toast.error("Error deleting opportunity");
    }
  };

  const handleOpenHoldModal = () => {
    if (!id) {
      toast.error("Please save the opportunity first.");
      return;
    }
    setHoldForm({
      hold_due_date: header.hold_due_date || '',
      hold_remarks: header.hold_remarks || ''
    });
    setShowHoldModal(true);
  };

  const handleConfirmHold = async (e) => {
    e?.preventDefault();
    if (!holdForm.hold_due_date) {
      toast.error("Please select a Hold Due Date.");
      return;
    }
    setSavingStatusAction(true);
    try {
      const token = localStorage.getItem("token");
      const payload = {
        ...header,
        stage_status: 'Hold',
        hold_due_date: holdForm.hold_due_date,
        hold_remarks: holdForm.hold_remarks,
        stage_data: stageData,
        created_by: localStorage.getItem("userId")
      };
      const res = await fetch(`${API_URL}/api/sales/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success("Opportunity put on Hold!");
        setStageStatus('Hold');
        setHeader(prev => ({
          ...prev,
          hold_due_date: holdForm.hold_due_date,
          hold_remarks: holdForm.hold_remarks
        }));
        setShowHoldModal(false);
        fetchOpportunity();
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to update opportunity status");
      }
    } catch (err) {
      console.error("Hold error:", err);
      toast.error("Error updating status");
    } finally {
      setSavingStatusAction(false);
    }
  };

  const handleOpenLostModal = () => {
    if (!id) {
      toast.error("Please save the opportunity first.");
      return;
    }
    setLostForm({
      lost_remarks: header.lost_remarks || ''
    });
    setShowLostModal(true);
  };

  const handleConfirmLost = async (e) => {
    e?.preventDefault();
    if (!lostForm.lost_remarks || lostForm.lost_remarks.trim() === '') {
      toast.error("Please enter remarks for marking as Lost.");
      return;
    }
    setSavingStatusAction(true);
    try {
      const token = localStorage.getItem("token");
      const payload = {
        ...header,
        stage_status: 'Lost',
        lost_remarks: lostForm.lost_remarks,
        stage_data: stageData,
        created_by: localStorage.getItem("userId")
      };
      const res = await fetch(`${API_URL}/api/sales/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success("Opportunity marked as Lost!");
        setStageStatus('Lost');
        setHeader(prev => ({
          ...prev,
          lost_remarks: lostForm.lost_remarks
        }));
        setShowLostModal(false);
        fetchOpportunity();
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to update opportunity status");
      }
    } catch (err) {
      console.error("Lost error:", err);
      toast.error("Error updating status");
    } finally {
      setSavingStatusAction(false);
    }
  };

  const handleMarkWon = async () => {
    if (!id) {
      toast.error("Please save the opportunity first.");
      return;
    }
    if (!window.confirm("Are you sure you want to mark this opportunity as Won?")) {
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const payload = {
        ...header,
        stage_status: 'Won',
        stage_data: stageData,
        created_by: localStorage.getItem("userId")
      };
      const res = await fetch(`${API_URL}/api/sales/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        toast.success("Congratulations! Opportunity marked as Won!");
        setStageStatus('Won');
        fetchOpportunity();
      } else {
        const data = await res.json();
        toast.error(data.message || "Failed to update opportunity status");
      }
    } catch (err) {
      console.error("Won error:", err);
      toast.error("Error updating status");
    }
  };

  const isStatusFinal = () => {
    return stageStatus === 'Won' || stageStatus === 'Lost';
  };

  const handleSaveDraft = (e) => {
    e?.preventDefault();
    const payload = {
      ...header,
      stage_status: isEditMode ? stageStatus : (stageStatus || 'In Progress'),
      stage_data: stageData,
      created_by: localStorage.getItem("userId")
    };
    
    // Only update current_stage if we are creating a new opportunity
    if (!isEditMode) {
      payload.current_stage = activeStage;
      if (!payload.stage_status) {
        payload.stage_status = 'In Progress';
      }
    }

    saveOpportunity(payload, false);
  };

  const handleNextStage = (e) => {
    e?.preventDefault();
    
    // Validation removed as per user request
    const newErrors = {};
    
    if (activeStage >= 7) {
      toast.success("Opportunity already at final stage!");
      return;
    }

    // Don't allow next stage for final statuses
    if (isStatusFinal()) {
      toast.error(`Cannot advance stage - opportunity is marked as ${stageStatus}`);
      return;
    }

    let resolvedStatus = 'In Progress';
    if (isStatusFinal()) {
      resolvedStatus = stageStatus; // Keep Won / Lost
    } else if (stageStatus === 'Hold') {
      resolvedStatus = 'In Progress'; // Reset Hold to In Progress on stage advance
    }

    const payload = {
      ...header,
      current_stage: activeStage + 1, // Advance to next
      stage_status: resolvedStatus, // Keep preserved status or reset to In Progress
      stage_data: stageData,
      created_by: localStorage.getItem("userId")
    };
    saveOpportunity(payload, true);
  };

  const renderStageBar = () => {
    const stages = [
      "Qualification", "Tech Presentation", "POC / POV", 
      "Commercial", "Ordering", "Implementation", "Invoice"
    ];
    
    const nextStepsCount = (header.next_actions || []).filter(a => a.next_item && !a.completed).length;

    return (
      <div className="flex items-center justify-between mb-8 overflow-x-auto pb-4">
        {stages.map((name, idx) => {
          const step = idx + 1;
          const isActive = !showNextSteps && activeStage === step;
          const isCompleted = step < activeStage;
          const isLocked = step > maxStage;

          return (
            <div
              key={step}
              className={`flex flex-col items-center min-w-[120px] relative cursor-pointer ${isLocked ? 'opacity-50' : ''}`}
              onClick={() => {
                if (isLocked) return;
                setActiveStage(step);
                setShowNextSteps(false);
              }}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mb-2 transition-colors text-xs
                ${isActive ? 'bg-primary-600 text-white' :
                  isCompleted ? 'bg-green-500 text-white' : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'}`}
              >
                {getStagePercentage(step)}%
              </div>
              <span className={`text-xs font-medium text-center ${isActive ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400'}`}>
                {name}
              </span>
              {idx < stages.length - 1 && (
                <div className="hidden md:block absolute top-5 left-1/2 w-full h-1 bg-gray-200 dark:bg-slate-700 -z-10" />
              )}
            </div>
          );
        })}

        {/* Next Steps pill — beside the stages, mirrors their circle + label layout */}
        <div
          className="flex flex-col items-center min-w-[120px] relative cursor-pointer"
          onClick={() => setShowNextSteps(true)}
        >
          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mb-2 transition-colors text-xs
            ${showNextSteps ? 'bg-primary-600 text-white' : 'bg-gray-200 dark:bg-slate-700 text-gray-500 dark:text-gray-400'}`}
          >
            <ClipboardList className="w-4 h-4" />
          </div>
          <span className={`text-xs font-medium text-center ${showNextSteps ? 'text-primary-600 dark:text-primary-400' : 'text-gray-500 dark:text-gray-400'}`}>
            Next Steps{nextStepsCount > 0 ? ` (${nextStepsCount})` : ''}
          </span>
        </div>
      </div>
    );
  };

  // Helper for Upload Input
  const FileUpload = ({ label, stage, field, value }) => {
    const isUploading = uploadingFields[`stage${stage}_${field}`];
    const recentName = recentUploads[`stage${stage}_${field}`];
    
    // Helper to format display value
    const getDisplayValue = (val) => {
      if (recentName) return recentName;
      if (!val) return null;
      if (val.includes('drive.google.com') || val.startsWith('http')) {
         return "File Uploaded";
      }
      return val;
    };

    return (
      <div className="border border-gray-200 dark:border-slate-700 p-3 rounded-lg bg-gray-50 dark:bg-servicenow-dark/50">
        <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">{label}</label>
        <div className="flex items-center gap-2">
          <label className={`cursor-pointer bg-white dark:bg-servicenow-dark border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 px-3 py-1.5 rounded text-sm hover:bg-gray-50 dark:hover:bg-servicenow transition-colors flex items-center gap-2 ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
            {isUploading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-500 border-t-transparent"></div>
            ) : (
              <Upload className="w-4 h-4" /> 
            )}
            {isUploading ? 'Uploading...' : 'Choose File'}
            <input type="file" className="hidden" onChange={(e) => handleFileUpload(e, stage, field)} disabled={isUploading} />
          </label>
          
          {value && !isUploading ? (
            <span className="text-xs text-green-600 flex items-center gap-1">
              <CheckCircle className="w-4 h-4" /> {getDisplayValue(value)}
            </span>
          ) : !isUploading ? (
            <span className="text-xs text-gray-400">No file chosen</span>
          ) : null}
        </div>
      </div>
    );
  };


  const [errors, setErrors] = useState({});

  // Helper for Yes/No Dropdown
  const YesNoSelect = ({ label, stage, field, value }) => (
    <div>
      <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
        {label}
      </label>
      <select 
        className="w-full border p-2 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-servicenow-dark dark:border-slate-600 dark:text-white border-gray-300"
        value={value || 'No'}
        onChange={(e) => {
            handleStageDataChange(stage, field, e.target.value);
        }}
      >
        <option value="Yes">Yes</option>
        <option value="No">No</option>
      </select>
    </div>
  );

  const ApprovalStatus = ({ label, value }) => (
    <div>
      <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
        {label}
      </label>
      <div className="flex items-center gap-4">
        <select 
          className="border p-2 rounded-lg focus:ring-2 focus:ring-primary-500 dark:bg-servicenow-dark dark:border-slate-600 dark:text-white border-gray-300"
          value={value || 'No'}
          onChange={(e) => handleStageDataChange(1, 'go_no_go', e.target.value)}
        >
          <option value="Yes">Approved (Go)</option>
          <option value="No">No-Go / Pending</option>
        </select>
      </div>
    </div>
  );

  return (
    <EngineerLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => navigate('/sales/dashboard')}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-servicenow-dark text-gray-600 dark:text-gray-300 transition-colors"
              title="Back to Opportunities List"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
              {isEditMode ? `Opportunity: ${header.opportunity_name}` : "New Opportunity"}
            </h1>
          </div>
          <button onClick={handleSaveDraft} className="bg-white dark:bg-servicenow-dark border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-servicenow transition-colors text-sm">
            <Save className="w-4 h-4" /> Save Draft
          </button>
        </div>

        {/* MAIN TABS */}
        <div className="flex border-b border-gray-200 dark:border-slate-700 mb-6 gap-2">
          <button
            onClick={() => setActiveMainTab('details')}
            className={`px-4 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeMainTab === 'details'
                ? 'border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400 bg-primary-50/50 dark:bg-primary-950/20 rounded-t-lg'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <FileText className="w-4 h-4" /> Opportunity Details
          </button>
          
          <button
            onClick={() => setActiveMainTab('activity-log')}
            className={`px-4 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeMainTab === 'activity-log'
                ? 'border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400 bg-primary-50/50 dark:bg-primary-950/20 rounded-t-lg'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
          >
            <ClipboardList className="w-4 h-4" /> Activity Log
            {displayLogs.length > 0 && (
              <span className="ml-1 px-2 py-0.5 text-xs font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 rounded-full">
                {displayLogs.length}
              </span>
            )}
          </button>
        </div>

        {activeMainTab === 'details' ? (
          <>
            {/* 1. HEADER SECTIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* Section 1: Customer & Sales Details */}
          <div className="bg-white dark:bg-servicenow-light p-6 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark">
            <h2 className="text-lg font-semibold mb-4 border-b dark:border-slate-700 pb-2 flex items-center gap-2 text-gray-800 dark:text-white">
              <span className="bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-200 w-6 h-6 rounded-full flex items-center justify-center text-xs">1</span>
              Customer & Sales Details
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Opportunity Name</label>
                <input name="opportunity_name" placeholder="Enter opportunity name" value={header.opportunity_name} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Name</label>
                  <select
                    name="customer_name"
                    value={Array.from(new Set([
                      ...customers.map(c => c.name ? c.name.trim() : ''),
                      'Collabera', 'Flipkart', 'FreshWorks', 'Groww', 'Hexaware', 'Hexaware Projects', 'Movate', 'MPL', 'Quest Global', 'Swiggy', 'Vishwa Samudra'
                    ])).filter(Boolean).includes(header.customer_name?.trim()) ? header.customer_name?.trim() : (header.customer_name ? 'Others' : '')}
                    onChange={(e) => {
                      if (e.target.value === 'Others') {
                        handleHeaderChange({ target: { name: 'customer_name', value: 'Others' } });
                      } else {
                        handleHeaderChange(e);
                      }
                    }}
                    className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white mb-2"
                  >
                    <option value="">Select Customer</option>
                    {Array.from(new Set([
                      ...customers.map(c => c.name ? c.name.trim() : ''),
                      'Collabera', 'Flipkart', 'FreshWorks', 'Groww', 'Hexaware', 'Hexaware Projects', 'Movate', 'MPL', 'Quest Global', 'Swiggy', 'Vishwa Samudra'
                    ])).filter(Boolean).sort((a, b) => a.localeCompare(b)).map(name => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                    <option value="Others">Others</option>
                  </select>
                  
                  {(!Array.from(new Set([
                    ...customers.map(c => c.name ? c.name.trim() : ''),
                    'Collabera', 'Flipkart', 'FreshWorks', 'Groww', 'Hexaware', 'Hexaware Projects', 'Movate', 'MPL', 'Quest Global', 'Swiggy', 'Vishwa Samudra'
                  ])).filter(Boolean).includes(header.customer_name?.trim()) || header.customer_name === 'Others') && (
                    <input 
                      name="customer_name" 
                      placeholder="Enter customer name" 
                      value={header.customer_name === 'Others' ? '' : header.customer_name} 
                      onChange={handleHeaderChange} 
                      className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" 
                    />
                  )}
                </div>
                <div>
                   <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Contact Person</label>
                   <input name="customer_contact_person" placeholder="Contact person" value={header.customer_contact_person} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Address</label>
                <textarea name="customer_address" placeholder="Enter address" value={header.customer_address} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg h-20 resize-none placeholder:text-gray-400 dark:placeholder:text-gray-500" />
              </div>

              <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Customer Email</label>
                 <input type="email" name="customer_email" placeholder="email@customer.com" value={header.customer_email} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
              </div>

              <div className="border-t dark:border-slate-700 pt-4 mt-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3">TTL Sales Info</h3>
                <div className="space-y-3">
                  <select
                    name="ttl_sales_name"
                    value={header.ttl_sales_name}
                    onChange={handleHeaderChange}
                    className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white"
                  >
                    <option value="">Select TTL Sales Employee</option>
                    {users.map(u => (
                      <option key={u.id} value={u.name}>{u.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Technical & Distributor Details */}
          <div className="bg-white dark:bg-servicenow-light p-6 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark">
            <h2 className="text-lg font-semibold mb-4 border-b dark:border-slate-700 pb-2 flex items-center gap-2 text-gray-800 dark:text-white">
              <span className="bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-200 w-6 h-6 rounded-full flex items-center justify-center text-xs">2</span>
              Technical & Distributor Details
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Technical Owner / Presales</label>
                <select name="technical_owner" value={header.technical_owner} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white">
                  <option value="">Select Technical Owner</option>
                  <option value="Unassigned">Unassigned</option>
                  {users.map(u => (
                    <option key={u.id} value={u.name}>{u.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Product</label>
                  <select name="product" value={header.product} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white">
                    <option value="">Select Product</option>
                    <option value="NGFW">NGFW</option>
                    <option value="SASE">SASE</option>
                    <option value="Endpoint">Endpoint Security</option>
                    <option value="XDR">XDR</option>
                    <option value="SIEM">SIEM</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">OEM</label>
                  <select name="oem" value={header.oem} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white">
                    <option value="">Select OEM</option>
                    <option value="Palo Alto">Palo Alto</option>
                    <option value="Fortinet">Fortinet</option>
                    <option value="AWS">AWS</option>
                    <option value="Proofpoint">Proofpoint</option>
                    <option value="CrowdStrike">CrowdStrike</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <input name="oem_contact" placeholder="OEM Contact Person" value={header.oem_contact} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                 <input name="oem_details" placeholder="OEM Additional Details" value={header.oem_details} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
              </div>

              <div className="border-t dark:border-slate-700 pt-4 mt-4">
                <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3">Distributor Info</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Distributor Name</label>
                    <select 
                      name="distributor_name" 
                      value={['Ingram Micro', 'Redington', 'Westcon', 'Tech Data', 'Savex', ''].includes(header.distributor_name) ? header.distributor_name : 'Others'} 
                      onChange={(e) => {
                        if (e.target.value === 'Others') {
                          setHeader(prev => ({ ...prev, distributor_name: 'Others' }));
                        } else {
                          handleHeaderChange(e);
                        }
                      }} 
                      className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg bg-white"
                    >
                      <option value="">Select Distributor</option>
                      <option value="Ingram Micro">Ingram</option>
                      <option value="Redington">Redington</option>
                      <option value="Westcon">Westcon</option>
                      <option value="Tech Data">Tech Data</option>
                      <option value="Savex">Savex</option>
                      <option value="Others">Others</option>
                    </select>
                    {(!['Ingram Micro', 'Redington', 'Westcon', 'Tech Data', 'Savex', ''].includes(header.distributor_name)) && (
                      <input 
                        name="distributor_name" 
                        placeholder="Enter Distributor Name" 
                        value={header.distributor_name === 'Others' ? '' : header.distributor_name} 
                        onChange={handleHeaderChange} 
                        className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg mt-2 placeholder:text-gray-400 dark:placeholder:text-gray-500" 
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input name="distributor_contact_person" placeholder="Contact Name" value={header.distributor_contact_person} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                    <input name="distributor_contact" placeholder="Contact No." value={header.distributor_contact} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                    <input type="email" name="distributor_email" placeholder="Email" value={header.distributor_email} onChange={handleHeaderChange} className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg placeholder:text-gray-400 dark:placeholder:text-gray-500" />
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* 2. STAGE PROGRESS */}
        {renderStageBar()}

        {/* 3. STAGE DETAILS PANEL */}
        <div className="bg-white dark:bg-servicenow-light p-6 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark min-h-[400px]">
          {showNextSteps ? (
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">Next Steps</h2>
              <button
                type="button"
                onClick={handleAddNextAction}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-605 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 dark:text-indigo-400 rounded-lg text-xs font-semibold transition-colors"
              >
                <span>+ Add Next Action</span>
              </button>
            </div>
          ) : (
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                Stage {activeStage}: {
                  ["Qualification & Discovery", "Tech Presentation", "POC / POV", "Commercial", "Ordering", "Implementation", "Invoice"][activeStage-1]
                }
              </h2>
              <div className="flex gap-2">
                 {/* Advance Button */}
                 <button
                   onClick={handleNextStage}
                   disabled={activeStage === 7}
                   className="bg-green-600 text-white px-4 py-2 rounded flex items-center gap-2 disabled:opacity-50"
                 >
                   Next Stage <ChevronRight className="w-4 h-4" />
                 </button>
              </div>
            </div>
          )}

          {/* NEXT STEPS CONTENT */}
          {showNextSteps && (
            <div className="space-y-4">
              {(header.next_actions || []).map((act, index) => (
                <div key={index} className={`p-4 border rounded-xl space-y-3 relative ${act.completed ? 'border-green-200 dark:border-green-900/40 bg-green-50/40 dark:bg-green-950/10' : 'border-gray-100 dark:border-slate-700 bg-gray-50/50 dark:bg-servicenow-dark/20'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActionComplete(index)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${act.completed ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-white hover:bg-green-50 dark:hover:bg-green-900/20 border border-gray-300 dark:border-slate-600 text-gray-500 hover:text-green-600 dark:bg-servicenow-dark dark:text-gray-400 dark:hover:text-green-400'}`}
                      title={act.completed ? 'Mark as pending' : 'Mark as complete'}
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      {act.completed ? 'Completed' : 'Mark Complete'}
                    </button>
                    {header.next_actions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveNextAction(index)}
                        className="text-red-500 hover:text-red-705 dark:text-red-400 dark:hover:text-red-300 text-xs font-semibold transition-colors p-1"
                        title="Remove action"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className={act.completed ? 'opacity-60' : ''}>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Next Item</label>
                    <input
                      placeholder="Enter next action item"
                      value={act.next_item || ''}
                      onChange={(e) => handleNextActionChange(index, 'next_item', e.target.value)}
                      className={`w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500 text-sm ${act.completed ? 'line-through' : ''}`}
                    />
                  </div>
                  <div className={`grid grid-cols-1 md:grid-cols-2 gap-3 ${act.completed ? 'opacity-60' : ''}`}>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Dependency</label>
                      <select
                        value={act.dependency || ''}
                        onChange={(e) => handleNextActionChange(index, 'dependency', e.target.value)}
                        className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all text-sm bg-white"
                      >
                        <option value="">Select Employee Dependency</option>
                        {users.map(u => (
                          <option key={u.id} value={u.name}>{u.name}</option>
                        ))}
                        {act.dependency && !users.some(u => u.name === act.dependency) && (
                          <option value={act.dependency}>{act.dependency}</option>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-1">Due Date</label>
                      <input
                        type="date"
                        value={act.due_date || ''}
                        onChange={(e) => handleNextActionChange(index, 'due_date', e.target.value)}
                        className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setOpenRemarksIndex(prev => ({ ...prev, [index]: !prev[index] }))}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-100 dark:bg-servicenow-dark dark:hover:bg-servicenow border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-semibold transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {act.remarks ? 'View / Edit Remarks' : 'Add Remarks'}
                    </button>
                    {(openRemarksIndex[index] || act.remarks) && (
                      <textarea
                        placeholder="Enter remarks for this next step..."
                        value={act.remarks || ''}
                        onChange={(e) => handleNextActionChange(index, 'remarks', e.target.value)}
                        className="w-full border border-gray-300 dark:border-slate-600 dark:bg-servicenow-dark dark:text-white p-2 rounded-lg mt-2 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500 text-sm h-20 resize-none"
                      />
                    )}
                  </div>
                </div>
              ))}
              {(!header.next_actions || header.next_actions.length === 0) && (
                <div className="text-center py-4 text-xs text-gray-400 italic bg-gray-50 dark:bg-servicenow-dark/10 border border-dashed border-gray-200 dark:border-slate-700 rounded-lg">
                  No next action items added. Click "+ Add Next Action" to add one.
                </div>
              )}
            </div>
          )}

          {/* DYNAMIC FORM CONTENT BASED ON STAGE */}
          {!showNextSteps && (
          <>
          {/* STAGE 1 */}
          {activeStage === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-full">
                <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-3">Identify Decision Makers, Influencers</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input placeholder="Decision Maker Name" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.decision_maker_name} onChange={(e) => handleStageDataChange(1, 'decision_maker_name', e.target.value)} />
                  <input placeholder="Influencer Name" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.influencer_name} onChange={(e) => handleStageDataChange(1, 'influencer_name', e.target.value)} />
                  <input placeholder="Purchase / Procurement" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.purchase_procurement} onChange={(e) => handleStageDataChange(1, 'purchase_procurement', e.target.value)} />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Map applicable cybersecurity solutions</label>
                <select 
                  className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" 
                  value={['NGFW', 'Prisma', 'XDR', 'SIEM', ''].includes(stageData.stage1.mapped_product) ? stageData.stage1.mapped_product : 'Others'} 
                  onChange={(e) => {
                    if (e.target.value === 'Others') {
                      handleStageDataChange(1, 'mapped_product', 'Others');
                    } else {
                      handleStageDataChange(1, 'mapped_product', e.target.value);
                    }
                  }}
                >
                   <option value="">Select Product</option>
                   <option value="NGFW">NGFW</option>
                   <option value="Prisma">Prisma</option>
                   <option value="XDR">XDR</option>
                   <option value="SIEM">SIEM</option>
                   <option value="Others">Others</option>
                </select>
                {(!['NGFW', 'Prisma', 'XDR', 'SIEM', ''].includes(stageData.stage1.mapped_product)) && (
                  <input 
                    placeholder="Enter Product Name" 
                    className="w-full border p-2 rounded mt-2 dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" 
                    value={stageData.stage1.mapped_product === 'Others' ? '' : stageData.stage1.mapped_product} 
                    onChange={(e) => handleStageDataChange(1, 'mapped_product', e.target.value)} 
                  />
                )}
              </div>

              <div className="col-span-full">
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Identify Problem or Requirement Statement</label>
                 <textarea className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.problem_statement} onChange={(e) => handleStageDataChange(1, 'problem_statement', e.target.value)} />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Meet Decision Maker (Date)</label>
                <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.meeting_date_dm} onChange={(e) => handleStageDataChange(1, 'meeting_date_dm', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">Decision Maker Name (Meeting)</label>
                <input className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.dm_name_meeting} onChange={(e) => handleStageDataChange(1, 'dm_name_meeting', e.target.value)} />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-medium mb-1 dark:text-gray-300">
                  Prepare BANT (Date)
                  <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${getBantTag().className}`}>{getBantTag().label}</span>
                </label>
                <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.rant_date} onChange={(e) => handleStageDataChange(1, 'rant_date', e.target.value)} />
              </div>

              <div className="col-span-full">
                <label className="block text-sm font-medium mb-1 dark:text-gray-300">BANT</label>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <input placeholder="Budget" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.bant_budget} onChange={(e) => handleStageDataChange(1, 'bant_budget', e.target.value)} />
                  <input placeholder="Authority" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.bant_authority} onChange={(e) => handleStageDataChange(1, 'bant_authority', e.target.value)} />
                  <input placeholder="Need" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.bant_need} onChange={(e) => handleStageDataChange(1, 'bant_need', e.target.value)} />
                  <input placeholder="Timeline" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage1.bant_timeline} onChange={(e) => handleStageDataChange(1, 'bant_timeline', e.target.value)} />
                </div>
              </div>

              <FileUpload label="Get or Fill Qualification/Questionnaire (TTL-CUST-PROD-DATE)" stage={1} field="qual_doc_upload" value={stageData.stage1.qual_doc_upload} />

              <YesNoSelect label="Technical Qualification Document Ready?" stage={1} field="tech_qual_doc_ready" value={stageData.stage1.tech_qual_doc_ready} />
              
              <FileUpload label="Deal Map Prepared (Org Chart)" stage={1} field="deal_map_org_chart" value={stageData.stage1.deal_map_org_chart} />

              <ApprovalStatus 
                 label="Go or No Go (Admin/Manager Sign-off)" 
                 value={stageData.stage1.go_no_go}
                 onRequest={handleRequestApproval}
              />
            </div>
          )}

          {/* STAGE 2 */}
          {activeStage === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <YesNoSelect label="Tech Solution Mapping with Requirement" stage={2} field="tech_solution_mapping" value={stageData.stage2.tech_solution_mapping} />
              <YesNoSelect label="Collect detailed business and technical use cases" stage={2} field="collect_use_cases" value={stageData.stage2.collect_use_cases} />
              
              <div className="col-span-full grid grid-cols-1 md:grid-cols-3 gap-4 border border-gray-200 dark:border-slate-700 p-4 rounded bg-gray-50 dark:bg-servicenow-dark/50">
                 <h4 className="col-span-full font-medium dark:text-gray-300">Align Right OEM</h4>
                 <select className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage2.align_oem} onChange={(e) => handleStageDataChange(2, 'align_oem', e.target.value)}>
                    <option value="">Select OEM</option>
                    <option value="Palo Alto">Palo Alto</option>
                    <option value="F5">F5</option>
                    <option value="AWS">AWS</option>
                    <option value="Proofpoint">Proofpoint</option>
                 </select>
                 <input placeholder="Account Manager" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage2.oem_account_manager} onChange={(e) => handleStageDataChange(2, 'oem_account_manager', e.target.value)} />
                 <input placeholder="Contact Email" className="border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage2.oem_contact_email} onChange={(e) => handleStageDataChange(2, 'oem_contact_email', e.target.value)} />
              </div>

              <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
                 <YesNoSelect label="TQD Presentation" stage={2} field="tqd_presentation_yn" value={stageData.stage2.tqd_presentation_yn} />
                 {stageData.stage2.tqd_presentation_yn === 'Yes' && (
                    <FileUpload label="Upload TQD Presentation" stage={2} field="tqd_presentation_upload" value={stageData.stage2.tqd_presentation_upload} />
                 )}
              </div>

              <YesNoSelect label="Handoff to Presales Team" stage={2} field="handoff_presales" value={stageData.stage2.handoff_presales} required={true} />
              
              <div className={`col-span-full grid grid-cols-1 md:grid-cols-2 gap-6 ${stageData.stage2.handoff_presales !== 'Yes' ? 'opacity-50 pointer-events-none' : ''}`}>
                  <div className="col-span-full">
                     <label className="block text-sm font-medium mb-1 dark:text-gray-300">Customer Requirement Discovery Call (Notes)</label>
                     <textarea className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage2.cust_req_discovery} onChange={(e) => handleStageDataChange(2, 'cust_req_discovery', e.target.value)} />
                  </div>

                  <div>
                     <YesNoSelect label="First Level Presentation from TTL (FLP)" stage={2} field="flp_yn" value={stageData.stage2.flp_yn} />
                     {stageData.stage2.flp_yn === 'Yes' && (
                       <FileUpload label="Upload FLP" stage={2} field="flp_upload" value={stageData.stage2.flp_upload} />
                     )}
                  </div>

                  <div>
                     <YesNoSelect label="Second Level Presentation from OEM" stage={2} field="oem_presentation_yn" value={stageData.stage2.oem_presentation_yn} />
                     {stageData.stage2.oem_presentation_yn === 'Yes' && (
                       <FileUpload label="Upload OEM Presentation" stage={2} field="oem_presentation_upload" value={stageData.stage2.oem_presentation_upload} />
                     )}
                  </div>
                  
                  <YesNoSelect label="Documenting Tech Success with OEM and Customer" stage={2} field="tech_success_doc" value={stageData.stage2.tech_success_doc} />
                  <FileUpload label="Use Case / POC Document" stage={2} field="poc_use_case_doc" value={stageData.stage2.poc_use_case_doc} />
                  
                  <YesNoSelect label="Use Case Signoff from Customer" stage={2} field="use_case_signoff" value={stageData.stage2.use_case_signoff} />
                  <YesNoSelect label="Approval from OEM (Account Manager)" stage={2} field="oem_approval" value={stageData.stage2.oem_approval} required={true} />
              </div>
            </div>
          )}

          {/* STAGE 3 */}
          {activeStage === 3 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
                 <YesNoSelect label="POC Detailed Document Ready?" stage={3} field="poc_detailed_doc_yn" value={stageData.stage3.poc_detailed_doc_yn} />
                 {stageData.stage3.poc_detailed_doc_yn === 'Yes' && (
                    <FileUpload label="Upload POC Detailed Doc" stage={3} field="poc_detailed_doc_upload" value={stageData.stage3.poc_detailed_doc_upload} />
                 )}
              </div>

              <div>
                  <YesNoSelect label="Tech Solution Finalization" stage={3} field="tech_solution_final_yn" value={stageData.stage3.tech_solution_final_yn} />
                  {stageData.stage3.tech_solution_final_yn === 'Yes' && (
                     <FileUpload label="Upload Tech Solution Doc" stage={3} field="tech_solution_final_upload" value={stageData.stage3.tech_solution_final_upload} />
                  )}
              </div>

              <div>
                  <YesNoSelect label="BOQ Approval" stage={3} field="boq_approval_yn" value={stageData.stage3.boq_approval_yn} />
                  {stageData.stage3.boq_approval_yn === 'Yes' && (
                     <FileUpload label="Upload BOQ Approval" stage={3} field="boq_approval_upload" value={stageData.stage3.boq_approval_upload} />
                  )}
              </div>
              
              <YesNoSelect label="Handoff to Tech Team" stage={3} field="handoff_tech" value={stageData.stage3.handoff_tech} required={true} />
              
              <div>
                  <YesNoSelect label="Integration with Solution" stage={3} field="integration_solution_yn" value={stageData.stage3.integration_solution_yn} />
                  {stageData.stage3.integration_solution_yn === 'Yes' && (
                     <FileUpload label="Upload Integration Doc" stage={3} field="integrations_upload" value={stageData.stage3.integrations_upload} />
                  )}
              </div>
              
              <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">POC Kickoff Date</label>
                 <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage3.poc_kickoff_date} onChange={(e) => handleStageDataChange(3, 'poc_kickoff_date', e.target.value)} />
              </div>
              <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">POC Completion Date</label>
                 <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage3.poc_completion_date} onChange={(e) => handleStageDataChange(3, 'poc_completion_date', e.target.value)} />
              </div>

              <FileUpload label="POC / Use Case Document (POC-DOC)" stage={3} field="poc_use_case_doc_final" value={stageData.stage3.poc_use_case_doc_final} />
              <FileUpload label="Solution Document (SOL-DOC)" stage={3} field="solution_doc_upload" value={stageData.stage3.solution_doc_upload} />
              
              <div className="col-span-full border border-gray-200 dark:border-slate-700 p-4 rounded bg-gray-50 dark:bg-servicenow-dark/50">
                  <YesNoSelect label="BOQ Initial to Final Approved Versions" stage={3} field="boq_version_yn" value={stageData.stage3.boq_version_yn} />
                  {stageData.stage3.boq_version_yn === 'Yes' && (
                     <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1 dark:text-gray-300">Version</label>
                            <select className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage3.boq_version_number} onChange={(e) => handleStageDataChange(3, 'boq_version_number', e.target.value)}>
                                <option value="">Select Version</option>
                                {[...Array(10)].map((_, i) => <option key={i+1} value={i+1}>{i+1}</option>)}
                            </select>
                        </div>
                        <FileUpload label="Upload BOQ Version" stage={3} field="boq_version_upload" value={stageData.stage3.boq_version_upload} />
                     </div>
                  )}
              </div>
            </div>
          )}

          {/* STAGE 4 */}
          {activeStage === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <YesNoSelect label="Commercial Closure" stage={4} field="commercial_closure" value={stageData.stage4.commercial_closure} />
              <YesNoSelect label="Technical SOW Closure" stage={4} field="technical_sow_closure" value={stageData.stage4.technical_sow_closure} />
              
              <FileUpload label="Final PO" stage={4} field="final_po_upload" value={stageData.stage4.final_po_upload} />
              <FileUpload label="Customer Req Doc & POC Review (CRD)" stage={4} field="cust_req_doc_review_upload" value={stageData.stage4.cust_req_doc_review_upload} />
              
              <FileUpload label="Budgetary Quotes (BOQ)" stage={4} field="budgetary_quote_upload" value={stageData.stage4.budgetary_quote_upload} />
              <FileUpload label="Negotiated Quotes (NQ)" stage={4} field="negotiated_quote_upload" value={stageData.stage4.negotiated_quote_upload} />
              
              <div className="col-span-full grid grid-cols-1 md:grid-cols-2 gap-4">
                <YesNoSelect label="Distributor Discounts with Margin %" stage={4} field="distributor_discount_yn" value={stageData.stage4.distributor_discount_yn} />
                <input placeholder="Margin %" className="border p-2 rounded mt-6 dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage4.distributor_margin_percent} onChange={(e) => handleStageDataChange(4, 'distributor_margin_percent', e.target.value)} />
              </div>

              <YesNoSelect label="Final PO Received along with Payment Terms" stage={4} field="final_po_payment_terms_yn" value={stageData.stage4.final_po_payment_terms_yn} />
              
              <FileUpload label="Distributor Approved Quote in INR (Dist)" stage={4} field="distributor_approved_quote_upload" value={stageData.stage4.distributor_approved_quote_upload} />
              <div>
                 <YesNoSelect label="Customer PO (Cust-PO)" stage={4} field="customer_po_yn" value={stageData.stage4.customer_po_yn} />
                 {stageData.stage4.customer_po_yn === 'Yes' && (
                    <FileUpload label="Upload Customer PO" stage={4} field="customer_po_upload" value={stageData.stage4.customer_po_upload} />
                 )}
              </div>
              
              <YesNoSelect label="Internal Finance Approval" stage={4} field="internal_finance_approval" value={stageData.stage4.internal_finance_approval} />
            </div>
          )}

          {/* STAGE 5 */}
          {activeStage === 5 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <YesNoSelect label="B2B Ordering" stage={5} field="b2b_ordering" value={stageData.stage5.b2b_ordering} />
               
               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Product Delivery Type</label>
                 <select className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage5.product_delivery_type} onChange={(e) => handleStageDataChange(5, 'product_delivery_type', e.target.value)}>
                    <option value="">Select Type</option>
                    <option value="Door to Door">Door to Door</option>
                    <option value="Customer">Customer</option>
                 </select>
               </div>

               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">License Delivery</label>
                 <select className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage5.license_delivery_type} onChange={(e) => handleStageDataChange(5, 'license_delivery_type', e.target.value)}>
                    <option value="">Select Type</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Software">Software</option>
                 </select>
               </div>

               <YesNoSelect label="Verification of Margins in PO Against Dist Quote" stage={5} field="verify_margins_yn" value={stageData.stage5.verify_margins_yn} />
               <YesNoSelect label="Cross Verification of BOQ (Items vs Order)" stage={5} field="cross_verify_boq_yn" value={stageData.stage5.cross_verify_boq_yn} />
               <YesNoSelect label="Payment Terms Negotiation" stage={5} field="payment_terms_negotiation" value={stageData.stage5.payment_terms_negotiation} />
               
               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Order Placement and Confirmation from OEM (Date)</label>
                 <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage5.order_placement_date} onChange={(e) => handleStageDataChange(5, 'order_placement_date', e.target.value)} />
               </div>

               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Weekly Delivery Updates</label>
                 <select className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage5.weekly_delivery_updates} onChange={(e) => handleStageDataChange(5, 'weekly_delivery_updates', e.target.value)}>
                    <option value="">Select Update</option>
                    <option value="Week 1">Week 1</option>
                    <option value="Week 2">Week 2</option>
                    <option value="Week 3">Week 3</option>
                    <option value="Week 4">Week 4</option>
                    <option value="Week 5">Week 5</option>
                 </select>
               </div>

               <YesNoSelect label="Product / License Delivery" stage={5} field="product_license_delivery_yn" value={stageData.stage5.product_license_delivery_yn} />
               <YesNoSelect label="Delivery Confirmation" stage={5} field="delivery_confirmation_yn" value={stageData.stage5.delivery_confirmation_yn} />
            </div>
          )}

          {/* STAGE 6 */}
          {activeStage === 6 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                 <YesNoSelect label="Project Plan and Tracker" stage={6} field="project_plan_tracker_yn" value={stageData.stage6.project_plan_tracker_yn} />
                 {stageData.stage6.project_plan_tracker_yn === 'Yes' && (
                    <FileUpload label="Upload Project Plan Tracker" stage={6} field="project_plan_tracker_upload" value={stageData.stage6.project_plan_tracker_upload} />
                 )}
              </div>

              <div>
                 <YesNoSelect label="Project Completion (Cert)" stage={6} field="project_completion_cert_yn" value={stageData.stage6.project_completion_cert_yn} />
                 {stageData.stage6.project_completion_cert_yn === 'Yes' && (
                    <FileUpload label="Upload Completion Cert" stage={6} field="project_completion_cert_upload" value={stageData.stage6.project_completion_cert_upload} />
                 )}
              </div>
              
              <YesNoSelect label="UAT Sign-off" stage={6} field="uat_signoff" value={stageData.stage6.uat_signoff} />
              
              <div>
                 <YesNoSelect label="Project Plan and Technical Team Alignment" stage={6} field="project_plan_tech_align_yn" value={stageData.stage6.project_plan_tech_align_yn} />
                 {stageData.stage6.project_plan_tech_align_yn === 'Yes' && (
                    <input 
                      placeholder="Enter Engineer Name" 
                      className="w-full border p-2 rounded mt-2 dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" 
                      value={stageData.stage6.tech_align_engineer_name} 
                      onChange={(e) => handleStageDataChange(6, 'tech_align_engineer_name', e.target.value)} 
                    />
                 )}
              </div>
              
              <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Milestones Tracking</label>
                 <select 
                   className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" 
                   value={stageData.stage6.milestones_tracking_meet} 
                   onChange={(e) => handleStageDataChange(6, 'milestones_tracking_meet', e.target.value)}
                 >
                   <option value="">Select Milestone</option>
                   {[...Array(10)].map((_, i) => <option key={i+1} value={`meet${i+1}`}>{`meet${i+1}`}</option>)}
                 </select>
              </div>
              
              <div className="col-span-full">
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Milestones Timeline</label>
                 <textarea className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage6.milestones_timeline} onChange={(e) => handleStageDataChange(6, 'milestones_timeline', e.target.value)} />
              </div>

              <div>
                 <YesNoSelect label="Tech Implementation and UAT Testing (UAT)" stage={6} field="tech_implementation_uat_yn" value={stageData.stage6.tech_implementation_uat_yn} />
                 {stageData.stage6.tech_implementation_uat_yn === 'Yes' && (
                    <FileUpload label="Upload UAT Doc" stage={6} field="tech_implementation_uat_upload" value={stageData.stage6.tech_implementation_uat_upload} />
                 )}
              </div>
              
              <YesNoSelect label="Admin Training" stage={6} field="admin_training" value={stageData.stage6.admin_training} />
              
              <div>
                 <YesNoSelect label="Handover and Signoff (Project-Doc)" stage={6} field="handover_signoff_yn" value={stageData.stage6.handover_signoff_yn} />
                 {stageData.stage6.handover_signoff_yn === 'Yes' && (
                    <FileUpload label="Upload Handover Doc" stage={6} field="handover_signoff_doc" value={stageData.stage6.handover_signoff_doc} />
                 )}
              </div>
              
              <YesNoSelect label="UAT Completion Document" stage={6} field="uat_completion_doc_yn" value={stageData.stage6.uat_completion_doc_yn} required={true} />
              <YesNoSelect label="Project Signoff" stage={6} field="project_signoff" value={stageData.stage6.project_signoff} required={true} />
              <YesNoSelect label="Closure Update Mail to OEM" stage={6} field="closure_mail_yn" value={stageData.stage6.closure_mail_yn} required={true} />
            </div>
          )}

          {/* STAGE 7 */}
          {activeStage === 7 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div>
                  <YesNoSelect label="Invoice Submission (Invoice)" stage={7} field="invoice_submission_yn" value={stageData.stage7.invoice_submission_yn} />
                  {stageData.stage7.invoice_submission_yn === 'Yes' && (
                     <FileUpload label="Upload Invoice" stage={7} field="invoice_submission_upload" value={stageData.stage7.invoice_submission_upload} />
                  )}
               </div>
               
               <YesNoSelect label="Payment Success" stage={7} field="payment_success" value={stageData.stage7.payment_success} />
               <YesNoSelect label="Finance Confirmation" stage={7} field="finance_confirmation" value={stageData.stage7.finance_confirmation} />
               <YesNoSelect label="Submit Project Document to IT/Finance" stage={7} field="submit_project_doc_finance" value={stageData.stage7.submit_project_doc_finance} />
               <YesNoSelect label="Project Sign-Off Approval" stage={7} field="project_signoff_approval" value={stageData.stage7.project_signoff_approval} />
               
               <div>
                 <label className="block text-sm font-medium mb-1 dark:text-gray-300">Invoice Submission Follow-up (Date)</label>
                 <input type="date" className="w-full border p-2 rounded dark:bg-servicenow-dark dark:border-slate-600 dark:text-gray-200" value={stageData.stage7.invoice_submission_followup} onChange={(e) => handleStageDataChange(7, 'invoice_submission_followup', e.target.value)} />
               </div>

               <YesNoSelect label="Payment Confirmation from Finance" stage={7} field="payment_confirmation_finance" value={stageData.stage7.payment_confirmation_finance} />
               <YesNoSelect label="Thanks Mail Closure (From Customer / OEM)" stage={7} field="thanks_mail_closure" value={stageData.stage7.thanks_mail_closure} />
               <YesNoSelect label="Recognition Internal Mail" stage={7} field="recognition_internal_mail" value={stageData.stage7.recognition_internal_mail} />
            </div>
          )}
          </>
          )}

        </div>

        {/* Status Banner */}
        {stageStatus !== 'In Progress' && (
          <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 shadow-sm ${
            stageStatus === 'Won' ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' :
            stageStatus === 'Lost' ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' :
            stageStatus === 'Hold' ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800' :
            'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
          }`}>
            {stageStatus === 'Won' && <Trophy className="w-6 h-6 text-green-600 dark:text-green-400" />}
            {stageStatus === 'Lost' && <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />}
            {stageStatus === 'Hold' && <Pause className="w-6 h-6 text-amber-600 dark:text-amber-400" />}
            <div className="flex-1">
              <span className={`font-bold text-sm ${
                stageStatus === 'Won' ? 'text-green-800 dark:text-green-300' :
                stageStatus === 'Lost' ? 'text-red-800 dark:text-red-300' :
                stageStatus === 'Hold' ? 'text-amber-800 dark:text-amber-300' :
                'text-blue-800 dark:text-blue-300'
              }`}>
                Status: {stageStatus}
              </span>
              {stageStatus === 'Hold' && header.hold_due_date && (
                <span className="ml-2 text-xs text-amber-700 dark:text-amber-400">
                  (Until: {header.hold_due_date})
                </span>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between items-center mt-8 pb-8 border-t pt-6 flex-wrap gap-4">
          <div className="flex gap-3 flex-wrap">
            {!isStatusFinal() && isEditMode && (
              <>
                <button 
                  onClick={handleMarkWon}
                  className="px-6 py-2.5 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 shadow-sm transition-colors flex items-center gap-2"
                >
                  <Trophy className="w-4 h-4" /> Won
                </button>
                <button 
                  onClick={handleOpenLostModal}
                  className="px-6 py-2.5 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 shadow-sm transition-colors flex items-center gap-2"
                >
                  <XCircle className="w-4 h-4" /> Lost
                </button>
                <button 
                  onClick={handleOpenHoldModal}
                  className={`px-6 py-2.5 rounded-lg font-medium shadow-sm transition-colors flex items-center gap-2 ${
                    stageStatus === 'Hold' 
                      ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 border-2 border-amber-400 dark:border-amber-600' 
                      : 'bg-amber-500 text-white hover:bg-amber-600'
                  }`}
                >
                  <Pause className="w-4 h-4" /> {stageStatus === 'Hold' ? 'Hold (Active)' : 'Hold'}
                </button>
              </>
            )}
          </div>
          <div className="flex gap-4">
            <button 
              onClick={handleSaveDraft} 
              className="px-6 py-2.5 rounded-lg border border-gray-300 dark:border-slate-600 text-gray-700 dark:text-gray-200 font-medium hover:bg-gray-50 dark:hover:bg-servicenow flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" /> Save Draft
            </button>
            
            {!isStatusFinal() && (
              <button 
                onClick={handleNextStage} 
                className="px-6 py-2.5 rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700 shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50"
                disabled={stageStatus === 'Hold'}
              >
                Next Stage <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
        </>
        ) : (
          /* ACTIVITY LOG TAB CONTENT */
          <div>
            {!isEditMode ? (
              <div className="bg-white dark:bg-servicenow-light p-8 rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark text-center">
                <ClipboardList className="w-12 h-12 text-primary-500 mx-auto mb-3 opacity-60" />
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">Activity Log Unavailable</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-4">
                  Please save this opportunity draft first before recording and managing activity log entries.
                </p>
                <button onClick={handleSaveDraft} className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2 rounded-lg font-medium text-sm transition-colors">
                  Save Opportunity Draft
                </button>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-[#91C4A4]/15 to-[#94BBE9]/15 backdrop-blur-md dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-100 dark:border-servicenow-dark overflow-hidden">
                <div className="p-4 border-b border-gray-100 dark:border-servicenow-dark flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <ClipboardList className="w-5 h-5 text-primary-500" />
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Activity Log</h2>
                    
                    {/* Scope Filter Buttons */}
                    <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-lg text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setLogScope('this')}
                        className={`px-3 py-1 rounded-md transition-all ${
                          logScope === 'this'
                            ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white'
                        }`}
                      >
                        This Opportunity ({displayLogs.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setLogScope('all')}
                        className={`px-3 py-1 rounded-md transition-all ${
                          logScope === 'all'
                            ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white'
                        }`}
                      >
                        All Opportunities ({allOpportunities.length})
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={openAddLogModal}
                    className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors shadow-sm"
                  >
                    <Plus className="w-4 h-4" /> Add Activity Log
                  </button>
                </div>

                <div className="overflow-x-auto max-h-[550px]">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-50 dark:bg-servicenow-dark z-10 shadow-[0_1px_0_0_rgba(226,232,240,1)] dark:shadow-[0_1px_0_0_rgba(51,65,85,1)]">
                      <tr>
                        {['Date', 'Opportunity', 'Sales Engineer', 'Technical Engineer', 'Customer Person', 'Stage', 'Activity', 'Notes', 'Actions'].map((h, i) => (
                          <th key={i} className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap ${i === 8 ? 'text-right' : ''}`}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="dark:bg-servicenow-light divide-y divide-gray-100 dark:divide-slate-700">
                      {displayLogs.length === 0 ? (
                        <tr>
                          <td colSpan="9" className="px-6 py-12 text-center text-gray-400 dark:text-slate-400">
                            <ClipboardList className="w-10 h-10 mx-auto mb-2 text-gray-300 dark:text-slate-600" />
                            <p className="font-medium text-gray-600 dark:text-slate-300">No activity log entries found.</p>
                            <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">Click "+ Add Activity Log" above to record a new activity entry.</p>
                          </td>
                        </tr>
                      ) : (
                        displayLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-servicenow-dark transition-colors group">
                            <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-gray-600 dark:text-slate-300">
                              {log.activity_date ? new Date(log.activity_date).toLocaleDateString('en-GB') : '—'}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-xs font-semibold text-gray-800 dark:text-white max-w-[180px] truncate" title={`${log.customer_name || header.customer_name} — ${log.opportunity_name || header.opportunity_name}`}>
                              {log.customer_name || header.customer_name} — {log.opportunity_name || header.opportunity_name}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-xs text-gray-700 dark:text-slate-300">
                              {log.sales_engineer_name || '—'}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-xs text-gray-700 dark:text-slate-300">
                              {log.technical_engineer_name || '—'}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-xs text-gray-700 dark:text-slate-300">
                              {log.customer_person || '—'}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              {log.stage ? (
                                <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 rounded text-[10px] font-bold uppercase">
                                  Stage {log.stage}
                                </span>
                              ) : '—'}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-slate-300 max-w-[150px] truncate" title={log.activity}>
                              {log.activity || '—'}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-slate-400 max-w-[200px] truncate" title={log.notes}>
                              {log.notes || '—'}
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1">
                              <button
                                onClick={() => openEditLogModal(log)}
                                className="text-slate-450 hover:text-primary-600 dark:hover:text-primary-400 p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                                title="Edit entry"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              {!log.isPrimary && !log.isOpportunitySummary && (
                                <button
                                  onClick={() => handleDeleteActivityLog(log.id)}
                                  className="text-slate-450 hover:text-red-600 dark:hover:text-red-400 p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                                  title="Delete entry"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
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
          </div>
        )}
      </div>

      {/* Hold Modal */}
      {showHoldModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-amber-50 dark:bg-amber-900/20">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Pause className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                Put Opportunity on Hold
              </h3>
              <button onClick={() => setShowHoldModal(false)} className="p-1.5 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-800/30 text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmHold} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" /> Due Date (Hold Until)
                </label>
                <input
                  type="date"
                  required
                  value={holdForm.hold_due_date}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setHoldForm({ ...holdForm, hold_due_date: e.target.value })}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none"
                />
                <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> After this date, opportunity will automatically reactivate to "In Progress"
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                  <FileText className="w-4 h-4" /> Remarks
                </label>
                <textarea
                  rows={4}
                  placeholder="Enter reason for putting on hold, follow-up plan, next steps..."
                  value={holdForm.hold_remarks}
                  onChange={(e) => setHoldForm({ ...holdForm, hold_remarks: e.target.value })}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowHoldModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStatusAction}
                  className="flex items-center gap-2 px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-semibold disabled:opacity-60 transition-colors shadow-sm"
                >
                  <Pause className="w-4 h-4" />
                  {savingStatusAction ? "Saving..." : "Confirm Hold"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lost Modal */}
      {showLostModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-red-50 dark:bg-red-900/20">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                Mark Opportunity as Lost
              </h3>
              <button onClick={() => setShowLostModal(false)} className="p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-800/30 text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmLost} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                  <FileText className="w-4 h-4" /> Remarks / Reason for Loss
                </label>
                <textarea
                  rows={5}
                  required
                  placeholder="Enter reason for loss"
                  value={lostForm.lost_remarks}
                  onChange={(e) => setLostForm({ ...lostForm, lost_remarks: e.target.value })}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500 outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowLostModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStatusAction}
                  className="flex items-center gap-2 px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60 transition-colors shadow-sm"
                >
                  <XCircle className="w-4 h-4" />
                  {savingStatusAction ? "Saving..." : "Confirm Lost"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Activity Log Modal */}
      {showActivityModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/50">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-primary-500" />
                {editingLog ? "Edit Activity Log Entry" : "Add Activity Log Entry"}
              </h3>
              <button onClick={() => setShowActivityModal(false)} className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveActivityLog} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={logForm.activity_date}
                    onChange={(e) => setLogForm({ ...logForm, activity_date: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Stage</label>
                  <select
                    value={logForm.stage}
                    onChange={(e) => setLogForm({ ...logForm, stage: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  >
                    <option value="">— Select Stage —</option>
                    {[1, 2, 3, 4, 5, 6, 7].map((s) => (
                      <option key={s} value={s}>Stage {s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Sales Engineer</label>
                  <select
                    value={logForm.sales_engineer_id}
                    onChange={(e) => setLogForm({ ...logForm, sales_engineer_id: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  >
                    <option value="">— Select Sales Engineer —</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Technical Engineer</label>
                  <select
                    value={logForm.technical_engineer_id}
                    onChange={(e) => setLogForm({ ...logForm, technical_engineer_id: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  >
                    <option value="">— Select Technical Engineer —</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Customer Person</label>
                  <input
                    type="text"
                    placeholder="e.g. Girish, Sandeep, Sivaraman"
                    value={logForm.customer_person}
                    onChange={(e) => setLogForm({ ...logForm, customer_person: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                    list="customer-contacts-list"
                  />
                  {activityContacts.length > 0 && (
                    <datalist id="customer-contacts-list">
                      {activityContacts.map((c) => (
                        <option key={c.id} value={c.contact_name}>{c.designation ? `${c.contact_name} (${c.designation})` : c.contact_name}</option>
                      ))}
                    </datalist>
                  )}
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Activity</label>
                  <input
                    type="text"
                    placeholder="e.g. Technical, FLP Demo, Discovery Meeting, SOW Review"
                    value={logForm.activity}
                    onChange={(e) => setLogForm({ ...logForm, activity: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>

                <div className="col-span-full">
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">Notes</label>
                  <textarea
                    rows={3}
                    placeholder="Enter activity notes..."
                    value={logForm.notes}
                    onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowActivityModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLog}
                  className="flex items-center gap-2 px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60 transition-colors"
                >
                  <Save className="w-4 h-4" /> {savingLog ? "Saving..." : editingLog ? "Update Entry" : "Add Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </EngineerLayout>
  );
}
